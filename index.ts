export type BlockCategory =
    | 'Admin'
    | 'Delivery'
    | 'Money'
    | 'Relocation'
    | 'Health'
    | 'Learning'
    | 'Break'
    | 'Bio';

export interface Block {
    id: string;
    title: string;
    startTime: string; // HH:mm
    endTime: string; // HH:mm
    category: BlockCategory;
    isBreak: boolean;
    status: 'pending' | 'completed' | 'skipped';
    skipReason?: string;
    notes?: string;
    mood?: 1 | 2 | 3 | 4 | 5;
}

export interface DayRecord {
    date: string; // ISO YYYY-MM-DD
    blocks: Block[];
    coreWins: {
        money: boolean; // Pipeline
        delivery: boolean; // Deep Work
        relocation: boolean; // Relocation Step
        workout: boolean; // Workout
    };
    progress: {
        total: number; // 0-1
        core: number; // 0-1
    };
}

export interface Goal {
    id: string;
    title: string;
    description: string;
    category: 'Income' | 'Relocation' | 'Health' | 'Discipline' | 'Learning';
    progress?: number; // 0-100 or count
    target?: number;
}

export interface JournalEntry {
    id: string; // dateKey (YYYY-MM-DD)
    date: string;
    text: string;
    mood?: number; // 1-5
    createdAt: number;
    updatedAt: number;
    // Snapshot of progress at time of journaling
    progressSnapshot: {
        total: number;
        core: number;
        completedBlocks: number;
        totalBlocks: number;
        coreWins: DayRecord['coreWins'];
    };
    todayPlan?: DayRecord; // Optional reference
    offlineInsight?: Insight;
    aiInsight?: Insight;
    tomorrowPlan?: TomorrowPlan;
    // Track if synced/analyzed
    isAnalyzed?: boolean;

    // Metadata
    insightsGeneratedAt?: string; // ISO string
    savedAt?: string; // ISO string
}

export interface Insight {
    summary: string;
    wins: string[];
    misses: string[];
    rootCause?: string;
    // Goal-Aware Fields
    goalAlignmentScore?: {
        money: number;
        relocation: number;
        health: number;
        discipline: number;
    };
    topImprovements?: string[];
    focusRule?: string;
    tomorrowPlan?: { time: string; action: string }[];
    // Deprecating tomorrowFocus in favor of tomorrowPlan, but keeping for compatibility if needed
    tomorrowFocus: string[];
}

export interface TomorrowPlan {
    plan: { time: string; action: string }[];
    risk: string;
    mitigation: string;
}

export interface GeminiModelInfo {
    name: string; // models/gemini-1.5-flash
    displayName?: string;
    description?: string;
    supportedGenerationMethods?: string[];
}

export interface AiConfig {
    enabled: boolean;
    apiKey?: string;
    mode: 'auto' | 'manual'; // Default 'auto'

    // Multi-Provider Support
    activeProvider: 'gemini' | 'huggingface' | 'groq';
    providerFallbacks: ('gemini' | 'huggingface' | 'groq')[]; // e.g. ['huggingface']

    // API Keys (SecureStore backed, but state tracked here for UI)
    // apiKey?: string; // Legacy (Gemini) - merged below
    geminiApiKey?: string;
    hfApiKey?: string;
    groqApiKey?: string;

    model: string; // The "target" model (or manual selection)
    resolvedModel: string | null; // The actual working model found by auto-resolve
    includeFullText: boolean;
    includeBlockNotes: boolean;
    dailyCalls: Record<string, number>;
    availableModels: GeminiModelInfo[];
    lastModelRefresh: number | null;

    // Auto-Resolve State
    lastResolvedAt: number | null;
    cooldownUntil: number | null; // If set, AI is rate-limited/paused until this timestamp
    failedModels: Record<string, number>; // modelName -> timestamp of failure (to avoid retrying broken models too soon)
}

export type HealthStatus = 'healthy' | 'degraded' | 'offline' | 'misconfigured';

export interface HealthCheckResult {
    status: HealthStatus;
    latencyMs?: number;
    message?: string;
    modelEcho?: string;
    checkedAt: string;
}

export interface AIUsageState {
    dateKey: string;
    callsUsedToday: number;
    lastCheckAt: string | null;
    lastResult: HealthCheckResult | null;
}
Ù"(ad63af13ed984d946cb7cd564079aa81f3d6848724file:///Users/sk/Documents/Goalkeeper/types/index.ts:%file:///Users/sk/Documents/Goalkeeper