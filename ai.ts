import { GOALS_CONTEXT_2026 } from '@/constants/Manifesto';
import { AiConfig, DayRecord, GeminiModelInfo, HealthStatus, Insight, JournalEntry, TomorrowPlan } from "@/types";
import { AIProvider, GeminiProvider, GroqProvider, HuggingFaceProvider } from './ai_providers';
import { generateOfflineInsights } from "./offline";

const PROVIDERS: Record<string, AIProvider> = {
    'gemini': GeminiProvider,
    'huggingface': HuggingFaceProvider,
    'groq': GroqProvider
};

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
export const DAILY_GEN_CAP = 5;

// --- Model Management ---

export async function listGeminiModels(apiKey: string): Promise<GeminiModelInfo[]> {
    try {
        const response = await fetch(`${BASE_URL}/models?key=${apiKey}`);
        if (!response.ok) return [];
        const data = await response.json();
        const models = (data.models || []) as GeminiModelInfo[];

        // Filter for generateContent support
        return models.filter(m =>
            m.supportedGenerationMethods?.includes('generateContent') &&
            !m.name.includes('vision') // Prefer text-focused if specific
        );
    } catch (e) {
        console.warn("Failed to list models", e);
        return [];
    }
}

// --- Goal Context (derived from 2026 Manifesto) ---
const GOALS_CONTEXT = GOALS_CONTEXT_2026;

function buildPrompt(day: DayRecord, entry: JournalEntry, config: AiConfig): string {
    const stats = {
        completion: `${Math.round((entry.progressSnapshot.completedBlocks / (entry.progressSnapshot.totalBlocks || 1)) * 100)}%`,
        mood: entry.mood,
        coreWins: entry.progressSnapshot.coreWins
    };

    const blocks = day.blocks.map(b => {
        let info = `- ${b.startTime}: ${b.title} [${b.status}]`;
        if (b.status === 'skipped' && b.skipReason) info += ` Reason: ${b.skipReason}`;
        if (config.includeBlockNotes && b.notes) info += ` Note: ${b.notes}`;
        return info;
    }).join('\n');

    const journalText = config.includeFullText ? `User Journal:\n"${entry.text}"` : "User Journal: (Private/Redacted)";

    // DEBUG: Check what we are sending
    console.log(`[AI Debug] includeFullText: ${config.includeFullText}`);
    console.log(`[AI Debug] Journal Text Length: ${entry.text?.length || 0}`);
    if (config.includeFullText) {
        console.log(`[AI Debug] Snapshot of text: ${entry.text?.substring(0, 50)}...`);
    }

    return `
You are a calm, execution-focused coach (LockedIn App). 
Analyze today's performance using the provided GOALS CONTEXT as the strict scoring rubric.

GOALS CONTEXT:
${JSON.stringify(GOALS_CONTEXT, null, 2)}

DATA:
Date: ${day.date}

*** USER'S JOURNAL (PRIMARY SOURCE - READ THIS FIRST) ***
${journalText}
*** END JOURNAL ***

Stats: ${JSON.stringify(stats)}
Blocks:
${blocks}

RULES:
1. Use goalsContext as the scoring rubric.
2. Prioritize advice that increases money pipeline, relocation progress, and health.
3. **CRITICAL**: The user's journal is the MOST IMPORTANT input. You MUST specifically reference what they wrote (e.g., "You mentioned X...", "Since you felt Y..."). Do not ignore their text.
4. Give max 3 improvements and max 3 action steps.
5. Return one "Focus Rule" for tomorrow (max 120 chars).
6. Return STRICT JSON. No markdown.

REQUIRED JSON STRUCTURE:
{
  "summary": "string <= 240 chars. Brutally honest but kind.",
  "wins": ["Win 1", "Win 2 (related to Core Wins)"],
  "misses": ["Miss 1", "Miss 2"],
  "goalAlignmentScore": {
    "money": 0-10,
    "relocation": 0-10,
    "health": 0-10,
    "discipline": 0-10
  },
  "topImprovements": ["Imp 1", "Imp 2", "Imp 3"],
  "tomorrowPlan": [{"time":"HH:MM","action":"..."}],
  "tomorrowFocus": ["Summary of focus (legacy list)"],
  "focusRule": "string <= 120 chars"
}
`;
}

// --- Auto-Resolve Logic ---

export function isCooldownActive(config: AiConfig): boolean {
    return !!config.cooldownUntil && Date.now() < config.cooldownUntil;
}

/**
 * Automatically finds the best working model.
 * Strategy:
 * 1. List valid models.
 * 2. Sort by preference (Flash Lite > Flash > Pro).
 * 3. Test each until one returns 200 OK.
 */
export async function resolveBestModel(
    apiKey: string,
    existingModels: GeminiModelInfo[] = []
): Promise<{ model: string; models: GeminiModelInfo[] } | null> {
    console.log("[Auto-Resolve] Starting model resolution...");

    let candidates = existingModels;

    // 1. Fetch fresh list if needed
    if (candidates.length === 0) {
        candidates = await listGeminiModels(apiKey);
    }

    if (candidates.length === 0) {
        console.warn("[Auto-Resolve] No models found.");
        return null; // Network fail or bad key
    }

    // 2. Sort/Filter Candidates
    // Preference: flash-lite > flash > pro > others
    // Exclude: vision (unless multi-modal needed), experimental (optional)
    const sorted = candidates
        .filter(m => !m.name.includes('vision')) // We focus on text json
        .sort((a, b) => {
            const score = (name: string) => {
                if (name.includes('flash-lite')) return 4;
                if (name.includes('flash')) return 3;
                if (name.includes('pro')) return 2;
                return 1;
            };
            return score(b.name) - score(a.name);
        });

    console.log(`[Auto-Resolve] Candidates: ${sorted.map(m => m.name).join(', ')}`);

    // 3. Test Candidates
    for (const cand of sorted) {
        console.log(`[Auto-Resolve] Testing ${cand.name}...`);
        const result = await geminiHealthCheck(apiKey, cand.name);
        if (result.status === 'healthy') {
            console.log(`[Auto-Resolve] SUCCESS. Selected ${cand.name}`);
            return { model: cand.name, models: candidates };
        }
    }

    console.warn("[Auto-Resolve] All candidates failed health check.");
    return null;
}

// --- Generation ---

export async function generateInsights(
    day: DayRecord,
    entry: JournalEntry,
    config: AiConfig,
    saveConfig: (updates: Partial<AiConfig>) => Promise<void>
): Promise<{ insight: Insight; plan?: TomorrowPlan; isFallback: boolean; modelChanged?: string }> {

    // 1. Rate Limit / Cooldown Check
    if (isCooldownActive(config)) {
        console.log(`[AI] Cooldown active until ${new Date(config.cooldownUntil!).toLocaleTimeString()}. Using Offline.`);
        return { insight: generateOfflineInsights(day, entry), isFallback: true };
    }

    // 2. Cap Check
    const todayKey = day.date;
    const callsToday = config.dailyCalls[todayKey] || 0;
    if (callsToday >= DAILY_GEN_CAP) {
        console.log("Rate limit reached (daily cap).");
        return { insight: generateOfflineInsights(day, entry), isFallback: true };
    }

    if (!config.apiKey || !config.enabled) {
        return { insight: generateOfflineInsights(day, entry), isFallback: true };
    }

    // 3. Define the Chain of Providers
    const providerChain = [config.activeProvider, ...(config.providerFallbacks || [])];

    // Resolve Keys (Helper)
    const getApiKey = (pId: string) => {
        if (pId === 'gemini') return config.geminiApiKey || config.apiKey;
        if (pId === 'huggingface') return config.hfApiKey;
        if (pId === 'groq') return config.groqApiKey;
        return null;
    };

    // 4. Waterfall Execution
    for (const providerId of providerChain) {
        const provider = PROVIDERS[providerId];
        const key = getApiKey(providerId);

        if (!provider || !key) {
            console.log(`[AI] Skipping ${providerId} (No Key/Provider)`);
            continue;
        }

        console.log(`[AI] Attempting generation with ${provider.name}...`);

        try {
            // Special handling for Gemini Auto-Resolve (Only applies if Gemini is current step)
            let modelToUse = undefined;
            if (providerId === 'gemini' && config.mode === 'auto') {
                // ... (Keep existing auto-resolve logic just for Gemini) ...
                // Simplified: If resolvedModel exists, use it.
                if (config.resolvedModel) modelToUse = config.resolvedModel;
            }

            const prompt = buildPrompt(day, entry, config);
            const textResponse = await provider.generate(prompt, key, modelToUse);

            // Clean JSON
            const jsonStr = textResponse.replace(/^```json/, '').replace(/```$/, '').trim();
            const parsed = JSON.parse(jsonStr);

            // Update Usage
            await saveConfig({
                dailyCalls: { ...config.dailyCalls, [todayKey]: callsToday + 1 }
            });

            const insight: Insight = {
                summary: parsed.summary,
                wins: parsed.wins,
                misses: parsed.misses,
                goalAlignmentScore: parsed.goalAlignmentScore,
                topImprovements: parsed.topImprovements,
                tomorrowPlan: parsed.tomorrowPlan,
                focusRule: parsed.focusRule,
                tomorrowFocus: parsed.tomorrowFocus || [],
                rootCause: parsed.rootCause
            };

            return {
                insight,
                plan: undefined,
                isFallback: false,
                modelChanged: providerId !== config.activeProvider ? providerId : undefined
            };

        } catch (e: any) {
            console.warn(`[AI] ${provider.name} Failed:`, e.message);
            // If 429, set cooldown ONLY if it's the primary provider? 
            // Or just move to next.
            // If it's 429 on Gemini, we might want to set the global flag, but continuing to failover is better.

            // Continue to next provider...
        }
    }

    // 5. All Providers Failed -> Offline Fallback
    console.warn("[AI] All providers failed. Using Offline.");
    return { insight: generateOfflineInsights(day, entry), isFallback: true };
}

export async function geminiHealthCheck(apiKey: string, model: string): Promise<{ status: HealthStatus; message?: string; latencyMs?: number }> {
    const start = Date.now();
    try {
        const response = await fetch(`${BASE_URL}/${model}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: 'Return STRICT JSON only: {"ok":true}' }] }],
                generationConfig: { maxOutputTokens: 20 }
            })
        });

        const latency = Date.now() - start;

        if (response.status === 401 || response.status === 403) return { status: 'misconfigured', message: 'Invalid API Key or permissions.', latencyMs: latency };
        if (response.status === 404) return { status: 'misconfigured', message: `Model ${model} not found. Try refreshing models.`, latencyMs: latency };
        if (response.status === 429) return { status: 'degraded', message: 'Rate limited by Google.', latencyMs: latency };
        if (!response.ok) return { status: 'offline', message: `API Error: ${response.status}`, latencyMs: latency };

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) return { status: 'degraded', message: 'Empty response.', latencyMs: latency };

        try {
            const clean = text.replace(/^```json/, '').replace(/```$/, '').trim();
            JSON.parse(clean);
            return { status: 'healthy', message: 'Operational', latencyMs: latency };
        } catch {
            return { status: 'degraded', message: 'Invalid JSON response.', latencyMs: latency };
        }

    } catch (e) {
        return { status: 'offline', message: 'Network request failed.', latencyMs: Date.now() - start };
    }
}
÷["(ad63af13ed984d946cb7cd564079aa81f3d6848721file:///Users/sk/Documents/Goalkeeper/utils/ai.ts:%file:///Users/sk/Documents/Goalkeeper