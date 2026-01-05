import { HealthStatus } from '@/types';

export type AIProviderId = 'gemini' | 'huggingface' | 'groq';

export interface AIProvider {
    id: AIProviderId;
    name: string;
    generate(prompt: string, apiKey: string, model?: string): Promise<string>;
    healthCheck(apiKey: string, model?: string): Promise<{ status: HealthStatus; message?: string; latencyMs?: number }>;
}

// --- Gemini Provider (Google) ---
export const GeminiProvider: AIProvider = {
    id: 'gemini',
    name: 'Gemini',
    async generate(prompt: string, apiKey: string, model = 'models/gemini-1.5-flash') {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: prompt }] }]
            })
        });

        if (!response.ok) {
            if (response.status === 429) throw new Error("429 Too Many Requests");
            throw new Error(`Gemini Error ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error("Empty response from Gemini");
        return text;
    },
    async healthCheck(apiKey: string, model = 'models/gemini-1.5-flash') {
        const start = Date.now();
        try {
            await this.generate('Return JSON: {"ok":true}', apiKey, model);
            return { status: 'healthy', message: 'Operational', latencyMs: Date.now() - start };
        } catch (e: any) {
            const latency = Date.now() - start;
            if (e.message.includes('429')) return { status: 'degraded', message: 'Rate Limited', latencyMs: latency };
            if (e.message.includes('401')) return { status: 'misconfigured', message: 'Invalid Key', latencyMs: latency };
            return { status: 'offline', message: e.message, latencyMs: latency };
        }
    }
};

// --- Hugging Face Provider (Free Inference API) ---
// Model: meta-llama/Meta-Llama-3-8B-Instruct
export const HuggingFaceProvider: AIProvider = {
    id: 'huggingface',
    name: 'HuggingFace',
    async generate(prompt: string, apiKey: string, model = 'meta-llama/Meta-Llama-3-8B-Instruct') {
        const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                inputs: prompt,
                parameters: {
                    max_new_tokens: 1000,
                    return_full_text: false,
                    temperature: 0.7
                }
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            if (response.status === 503) throw new Error("Model loading (503)");
            throw new Error(`HF Error ${response.status}: ${errText}`);
        }

        const data = await response.json();
        // HF Text Generation return type is usually Array<{ generated_text: string }>
        const text = Array.isArray(data) ? data[0]?.generated_text : data?.generated_text;

        if (!text) throw new Error("Empty response from HuggingFace");
        return text;
    },
    async healthCheck(apiKey: string, model = 'meta-llama/Meta-Llama-3-8B-Instruct') {
        const start = Date.now();
        try {
            await this.generate('{"ok":true}', apiKey, model);
            return { status: 'healthy', message: 'Operational', latencyMs: Date.now() - start };
        } catch (e: any) {
            const latency = Date.now() - start;
            return { status: 'offline', message: e.message, latencyMs: latency };
        }
    }
};

// --- Groq Provider (Placeholder) ---
// Model: llama3-8b-8192
export const GroqProvider: AIProvider = {
    id: 'groq',
    name: 'Groq',
    async generate(prompt: string, apiKey: string, model = 'llama3-8b-8192') {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                messages: [{ role: 'user', content: prompt }],
                model: model
            })
        });

        if (!response.ok) throw new Error(`Groq Error ${response.status}`);

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content;
        if (!text) throw new Error("Empty response from Groq");
        return text;
    },
    async healthCheck(apiKey: string) {
        // Implementation similar to others
        const start = Date.now();
        try {
            await this.generate('{"ok":true}', apiKey);
            return { status: 'healthy', message: 'Operational', latencyMs: Date.now() - start };
        } catch (e: any) {
            return { status: 'offline', message: e.message, latencyMs: Date.now() - start };
        }
    }
};
ú("(ad63af13ed984d946cb7cd564079aa81f3d684872;file:///Users/sk/Documents/Goalkeeper/utils/ai_providers.ts:%file:///Users/sk/Documents/Goalkeeper