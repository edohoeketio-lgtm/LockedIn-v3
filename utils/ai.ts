import { DayRecord, JournalEntry, AiConfig, GeminiModelInfo, HealthStatus, Insight, TomorrowPlan, PROVIDERS, AiProviderId } from '../types';
import { generateOfflineInsights } from './offline';
import { buildPersonaPrompt } from './personas';

export const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
export const DAILY_GEN_CAP = 10;
const SAFETY_SETTINGS = [
    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
];


export async function listGeminiModels(apiKey: string): Promise<GeminiModelInfo[]> {
    try {
        const response = await fetch(`${BASE_URL}?key=${apiKey}`);
        if (!response.ok) return [];
        const data = await response.json();
        console.log('[AI Health] RAW RESPONSE:', JSON.stringify(data, null, 2)); // DEBUG LOG

        return (data.models || [])
            .filter((m: any) => m.name.includes('gemini'))
            .map((m: any) => ({
                name: m.name.replace('models/', ''),
                displayName: m.displayName,
                supportedGenerationMethods: m.supportedGenerationMethods
            }));
    } catch {
        return [];
    }
}

export function buildPrompt(day: DayRecord, entry: JournalEntry, config: AiConfig): string {
    const personaInstruction = buildPersonaPrompt(config);

    const context = `
CONTEXT:
Date: ${day.date}
Total Blocks: ${day.blocks.length}
Completed: ${day.blocks.filter(b => b.status === "completed").length}
Skipped: ${day.blocks.filter(b => b.status === "skipped").length}
Goals: ${config.includeFullText ? "Full Goal Context" : "Goals Summary"}
Journal Entry: "${entry?.text || 'No entry'}"
Mood: ${entry?.mood || 'Neutral'}
    `;

    return `
${personaInstruction}

${context}

OUTPUT FORMAT (Strict JSON):
{
  "summary": "One-liner in persona voice.",
  "rootCause": "Why they succeeded or failed (1 sentence).",
  "wins": ["Win 1", "Win 2"],
  "misses": ["Miss 1", "Miss 2"],
  "goalAlignmentScore": 0-100,
  "topImprovements": ["Actionable improvement 1", "Actionable improvement 2", "Actionable improvement 3"],
  "tomorrowPlan": [{"time":"HH:MM","action":"Specific action"}],
  "tomorrowFocus": ["Focus item 1", "Focus item 2"],
  "focusRule": "A rule for tomorrow (max 120 chars)."
}
    `;
}

// --- Auto-Resolve Logic ---

export function isCooldownActive(config: AiConfig): boolean {
    return !!config.cooldownUntil && Date.now() < config.cooldownUntil;
}

export async function resolveBestModel(
    apiKey: string,
    existingModels: GeminiModelInfo[] = []
): Promise<{ model: string; models: GeminiModelInfo[] } | null> {
    console.log("[Auto-Resolve] Starting model resolution...");

    let candidates = existingModels;

    if (candidates.length === 0) {
        candidates = await listGeminiModels(apiKey);
    }

    if (candidates.length === 0) {
        console.warn("[Auto-Resolve] No models found.");
        return null;
    }

    const sorted = candidates
        .filter(m => !m.name.includes('vision'))
        .sort((a, b) => {
            const score = (name: string) => {
                if (name.includes('flash-lite')) return 4;
                if (name.includes('flash')) return 3;
                if (name.includes('pro')) return 2;
                return 1;
            };
            return score(b.name) - score(a.name);
        });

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
    saveConfig: (updates: Partial<AiConfig>) => Promise<void>,
    showToast?: (msg: string) => void
): Promise<{ insight: Insight; plan?: TomorrowPlan; isFallback: boolean; modelChanged?: string }> {

    if (isCooldownActive(config)) {
        console.log(`[AI] Cooldown active until ${new Date(config.cooldownUntil!).toLocaleTimeString()}. Using Offline.`);
        if (showToast) showToast("AI cooling down. Using offline insights.");
        return { insight: generateOfflineInsights(day, entry), isFallback: true };
    }

    const todayKey = day.date;
    const callsToday = config.dailyCalls[todayKey] || 0;
    if (callsToday >= DAILY_GEN_CAP) {
        console.log("Rate limit reached (daily cap).");
        if (showToast) showToast("Daily AI limit reached.");
        return { insight: generateOfflineInsights(day, entry), isFallback: true };
    }

    if (!config.apiKey || !config.enabled) {
        if (showToast && !config.apiKey) showToast("AI Error: API Key missing. Check Settings.");
        return { insight: generateOfflineInsights(day, entry), isFallback: true };
    }

    const providerChain = [config.activeProvider, ...(config.providerFallbacks || [])];

    const getApiKey = (pId: string) => {
        if (pId === 'gemini') return config.geminiApiKey || config.apiKey;
        if (pId === 'huggingface') return config.hfApiKey;
        if (pId === 'groq') return config.groqApiKey;
        return null;
    };

    for (const providerId of providerChain) {
        // BYPASS: Handle Gemini explicitly to ensure safety settings are applied
        if (providerId === 'gemini') {
            const key = getApiKey('gemini');
            if (key) {
                console.log('[AI] Attempting generation with Gemini (Bypass)...');
                try {
                    let modelToUse = 'gemini-2.0-flash';
                    if (config.mode === 'auto' && config.resolvedModel) modelToUse = config.resolvedModel;

                    const prompt = buildPrompt(day, entry, config);

                    const response = await fetch(`${BASE_URL}/${modelToUse}:generateContent?key=${key}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ role: "user", parts: [{ text: prompt }] }],
                            safetySettings: SAFETY_SETTINGS,
                            generationConfig: { responseMimeType: "application/json" }
                        })
                    });

                    const data = await response.json();

                    // Detailed Error Handling for "Empty" responses
                    if (data.error) {
                        throw new Error(`Gemini API Error: ${data.error.message}`);
                    }

                    const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

                    if (!textResponse) {
                        const finishReason = data.candidates?.[0]?.finishReason;
                        const blockReason = data.promptFeedback?.blockReason;
                        console.log('[AI Debug] Empty Response Data:', JSON.stringify(data, null, 2));

                        if (finishReason === 'SAFETY' || blockReason) {
                            throw new Error(`Content Blocked by Safety Filter (${blockReason || finishReason})`);
                        }
                        throw new Error(`Gemini Empty Response. Reason: ${finishReason || 'Unknown'}`);
                    }

                    let jsonStr = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
                    const start = jsonStr.indexOf('{');
                    const end = jsonStr.lastIndexOf('}');
                    if (start >= 0 && end >= 0) jsonStr = jsonStr.substring(start, end + 1);
                    const parsed = JSON.parse(jsonStr);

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
                        modelChanged: undefined
                    };
                } catch (e: any) {
                    console.warn(`[AI] Gemini Bypass Failed:`, e.message);
                    if (showToast) showToast(`Gemini Error: ${e.message}`);
                    continue; // Skip the generic provider fallback for this specific providerId
                }
            }
        }

        const provider = PROVIDERS[providerId];
        const key = getApiKey(providerId);

        if (!provider || !key) {
            console.log(`[AI] Skipping ${providerId} (No Key/Provider)`);
            continue;
        }

        console.log(`[AI] Attempting generation with ${provider.name}...`);

        try {
            let modelToUse = undefined;
            if (providerId === 'gemini' && config.mode === 'auto') {
                if (config.resolvedModel) modelToUse = config.resolvedModel;
            }

            const prompt = buildPrompt(day, entry, config);
            const textResponse = await provider.generate(prompt, key, modelToUse);

            let jsonStr = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
            const start = jsonStr.indexOf('{');
            const end = jsonStr.lastIndexOf('}');
            if (start >= 0 && end >= 0) jsonStr = jsonStr.substring(start, end + 1);
            const parsed = JSON.parse(jsonStr);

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
            if (showToast) showToast(`${provider.name} Error: ${e.message}`);
        }
    }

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
                contents: [{ role: "user", parts: [{ text: 'Return {"ok":true}' }] }],
                safetySettings: SAFETY_SETTINGS, // Disable filters
                generationConfig: {
                    maxOutputTokens: 20,
                    responseMimeType: "application/json"
                }
            })
        });

        const latency = Date.now() - start;

        if (response.status === 401 || response.status === 403) return { status: 'misconfigured', message: 'Invalid API Key or permissions.', latencyMs: latency };
        if (response.status === 404) return { status: 'misconfigured', message: `Model ${model} not found. Try refreshing models.`, latencyMs: latency };
        if (response.status === 429) return { status: 'degraded', message: 'Rate limited by Google.', latencyMs: latency };
        if (!response.ok) return { status: 'offline', message: `API Error: ${response.status}`, latencyMs: latency };

        const data = await response.json();
        console.log('[AI Health] RAW RESPONSE:', JSON.stringify(data, null, 2)); // DEBUG LOG

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) return { status: 'degraded', message: 'Empty response.', latencyMs: latency };

        try {
            let clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
            // Extract JSON object if stuck in text
            const firstBrace = clean.indexOf('{');
            const lastBrace = clean.lastIndexOf('}');
            if (firstBrace >= 0 && lastBrace >= 0) {
                clean = clean.substring(firstBrace, lastBrace + 1);
            }
            JSON.parse(clean);
            return { status: 'healthy', message: 'Operational', latencyMs: latency };
        } catch (parseError) {
            console.log('[AI Health] JSON Parse Error:', parseError);
            console.log('[AI Health] Failed Text:', text);
            return { status: 'degraded', message: 'Invalid JSON response.', latencyMs: latency };
        }

    } catch (e) {
        return { status: 'offline', message: 'Network request failed.', latencyMs: Date.now() - start };
    }
}
