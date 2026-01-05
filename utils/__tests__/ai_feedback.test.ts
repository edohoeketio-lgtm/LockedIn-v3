
import { generateInsights, DAILY_GEN_CAP } from '../ai';

// Mock dependencies
jest.mock('../ai_providers', () => ({
    PROVIDERS: {
        gemini: { name: 'Gemini', generate: jest.fn(), healthCheck: jest.fn() },
        huggingface: { name: 'HuggingFace', generate: jest.fn(), healthCheck: jest.fn() },
        groq: { name: 'Groq', generate: jest.fn(), healthCheck: jest.fn() },
    },
}));

jest.mock('../offline', () => ({
    generateOfflineInsights: jest.fn(() => ({ summary: 'Offline Mock' })),
}));

// Mock fetch global
global.fetch = jest.fn() as jest.Mock;

describe('generateInsights Error Feedback', () => {
    const mockSaveConfig = jest.fn();
    const mockShowToast = jest.fn();

    const mockDay = { date: '2026-01-05', blocks: [], progress: { total: 0, core: 0 }, coreWins: {} };
    const mockEntry = { text: 'test', date: '2026-01-05' };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('should show toast when API key is missing', async () => {
        const config = {
            enabled: true,
            dailyCalls: {},
            apiKey: '', // Missing key
            activeProvider: 'gemini',
            mode: 'auto',
        };

        // @ts-ignore
        await generateInsights(mockDay, mockEntry, config, mockSaveConfig, mockShowToast);

        expect(mockShowToast).toHaveBeenCalledWith(expect.stringContaining('API Key missing'));
    });

    test('should show toast when daily limit is reached', async () => {
        const config = {
            enabled: true,
            dailyCalls: { '2026-01-05': DAILY_GEN_CAP }, // At limit
            apiKey: 'valid-key',
            activeProvider: 'gemini',
            mode: 'auto',
        };

        // @ts-ignore
        await generateInsights(mockDay, mockEntry, config, mockSaveConfig, mockShowToast);

        expect(mockShowToast).toHaveBeenCalledWith(expect.stringContaining('Daily AI limit reached'));
    });

    test('should show toast when Gemini Bypass fetch fails (Network/API Error)', async () => {
        const config = {
            enabled: true,
            dailyCalls: {},
            apiKey: 'valid-key',
            geminiApiKey: 'valid-key',
            activeProvider: 'gemini',
            mode: 'auto',
        };

        // Mock fetch failure
        (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network Failure'));

        // @ts-ignore
        await generateInsights(mockDay, mockEntry, config, mockSaveConfig, mockShowToast);

        expect(mockShowToast).toHaveBeenCalledWith(expect.stringContaining('Gemini Error: Network Failure'));
    });

    test('should show toast when Gemini Bypass returns error status', async () => {
        const config = {
            enabled: true,
            dailyCalls: {},
            apiKey: 'valid-key',
            geminiApiKey: 'valid-key',
            activeProvider: 'gemini',
            mode: 'auto',
        };

        // Mock fetch error response
        (global.fetch as jest.Mock).mockResolvedValueOnce({
            ok: false,
            status: 500,
            json: async () => ({ error: { message: 'Internal Server Error' } })
        });

        // NOTE: The current implementation throws in the try/catch block if fetch fails?
        // Let's verify the implementation. 
        // Re-reading code: fetch throws? No, it returns response. 
        // We need to see if we throw on !response.ok inside generateInsights logic?
        // Actually looking at code snippet I added: 
        // It uses `fetch` inside `try...catch`. If `fetch` rejects -> catch.
        // But `fetch` doesn't reject on 4xx/5xx usually. 
        // IMPORTANT: The code logic inside `generateInsights` bypass: 
        // `const response = await fetch(...)`
        // `const data = await response.json()`
        // `const textResponse = data.candidates...`
        // `if (!textResponse) throw new Error("Empty response...")`

        // So if 500 happens, data might not have candidates, throw error, catch -> showToast.

        (global.fetch as jest.Mock).mockResolvedValueOnce({
            ok: false,
            status: 500,
            json: async () => ({}) // Empty body
        });

        // @ts-ignore
        await generateInsights(mockDay, mockEntry, config, mockSaveConfig, mockShowToast);

        expect(mockShowToast).toHaveBeenCalledWith(expect.stringContaining('Gemini Error'));
    });
});
