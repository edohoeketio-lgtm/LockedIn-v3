import { INITIAL_GOALS, SCHEDULE_TEMPLATE } from '@/constants/SeedData';
import { AiConfig, Block, DayRecord, Goal, JournalEntry } from '@/types';
import { calculateProgress } from '@/utils/progress';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useToast } from './ToastContext';

type StorageContextType = {
    isLoading: boolean;
    currentDay: DayRecord | null;
    goals: Goal[];
    loadDay: (date: string) => Promise<void>;
    updateBlock: (blockId: string, updates: Partial<Block>) => Promise<void>;
    toggleGoal: (goalId: string, progress: number) => Promise<void>;
    resetDay: (date: string) => Promise<void>;
    reduceMotion: boolean;
    setReduceMotion: (enabled: boolean) => Promise<void>;
    notificationPreferences: Record<string, boolean>;
    toggleNotificationPreference: (category: string) => Promise<void>;
    notificationTimes: Record<string, string>;
    updateNotificationTime: (category: string, newTime: string) => Promise<void>;
    // Journal & AI
    journalEntries: Record<string, JournalEntry>;
    saveJournalEntry: (entry: JournalEntry) => Promise<void>;
    deleteJournalEntry: (date: string) => Promise<void>;
    aiConfig: AiConfig;
    updateAiConfig: (updates: Partial<AiConfig>) => Promise<void>;
    devMode: boolean;
    setDevMode: (enabled: boolean) => Promise<void>;
    clearStorage: () => Promise<void>;
    resetAllData: (keepApiKey: boolean) => Promise<void>;
};

const StorageContext = createContext<StorageContextType>({} as StorageContextType);

export const useStorage = () => useContext(StorageContext);

export const StorageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [currentDay, setCurrentDay] = useState<DayRecord | null>(null);
    const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
    const [reduceMotion, setReduceMotionState] = useState(false);

    const [notificationPreferences, setNotificationPreferences] = useState<Record<string, boolean>>(() => {
        const prefs: Record<string, boolean> = {};
        SCHEDULE_TEMPLATE.forEach(block => {
            prefs[block.title] = true;
        });
        return prefs;
    });

    // Default times from template
    const [notificationTimes, setNotificationTimes] = useState<Record<string, string>>(() => {
        const times: Record<string, string> = {};
        SCHEDULE_TEMPLATE.forEach(block => {
            times[block.title] = block.startTime;
        });
        return times;
    });

    const [journalEntries, setJournalEntries] = useState<Record<string, JournalEntry>>({});
    const [aiConfig, setAiConfig] = useState<AiConfig>({
        enabled: false,
        mode: 'auto',
        model: 'models/gemini-1.5-flash',
        resolvedModel: null,
        includeFullText: true,
        includeBlockNotes: true,
        dailyCalls: {},
        availableModels: [],
        lastModelRefresh: null,
        lastResolvedAt: null,
        cooldownUntil: null,
        failedModels: {},
        activeProvider: 'gemini',
        providerFallbacks: ['huggingface', 'groq'],
    });
    const [devMode, setDevModeState] = useState(false);

    const { showToast } = useToast();

    // Undo buffer
    const undoBuffer = useRef<DayRecord | null>(null);

    // ... loadDay ... (omitted) ...

    const loadDay = async (date: string) => {
        // Avoid double loading if already loaded
        if (currentDay && currentDay.date === date) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const key = `day_${date}`;
            const stored = await AsyncStorage.getItem(key);

            if (stored) {
                try {
                    const day = JSON.parse(stored);
                    // Validate essential fields exist
                    if (day && day.date && Array.isArray(day.blocks)) {
                        setCurrentDay(day);
                    } else {
                        throw new Error('Invalid day record structure');
                    }
                } catch (parseError) {
                    console.warn('Corrupted day record, recreating:', parseError);
                    // Fall through to create new day
                    await AsyncStorage.removeItem(key);
                    await createNewDay(date);
                }
            } else {
                await createNewDay(date);
            }
        } catch (e) {
            console.error('Failed to load day', e);
        } finally {
            setIsLoading(false);
        }
    };

    const createNewDay = async (date: string) => {
        const newBlocks: Block[] = SCHEDULE_TEMPLATE.map((t, idx) => ({
            ...t,
            id: `${date}_${idx}`,
            status: 'pending',
            isBreak: t.isBreak ?? false,
        }));

        const newDay: DayRecord = {
            date,
            blocks: newBlocks,
            coreWins: { money: false, delivery: false, relocation: false, workout: false },
            progress: { total: 0, core: 0 },
        };

        await AsyncStorage.setItem(`day_${date}`, JSON.stringify(newDay));
        setCurrentDay(newDay);
        }
    };

    const updateBlock = async (blockId: string, updates: Partial<Block>) => {
        if (!currentDay) return;

        // Save state for undo
        undoBuffer.current = JSON.parse(JSON.stringify(currentDay));

        const updatedBlocks = currentDay.blocks.map(b =>
            b.id === blockId ? { ...b, ...updates } : b
        );

        const { total, core, coreWins } = calculateProgress(updatedBlocks);

        const updatedDay: DayRecord = {
            ...currentDay,
            blocks: updatedBlocks,
            coreWins,
            progress: { total, core },
        };

        // Optimistic Update
        setCurrentDay(updatedDay);

        // Persist
        await AsyncStorage.setItem(`day_${currentDay.date}`, JSON.stringify(updatedDay));

        // Show Toast with Undo
        if (updates.status === 'completed' || updates.status === 'skipped') {
            showToast('Updated.', async () => {
                // Undo Logic
                if (undoBuffer.current) {
                    const previousDay = undoBuffer.current;
                    setCurrentDay(previousDay);
                    await AsyncStorage.setItem(`day_${previousDay.date}`, JSON.stringify(previousDay));
                    undoBuffer.current = null;
                }
            });
        }
    };

    const resetDay = async (date: string) => {
        setIsLoading(true);
        try {
            const key = `day_${date}`;
            // Create new day from template
            const newBlocks: Block[] = SCHEDULE_TEMPLATE.map((t, idx) => ({
                ...t,
                id: `${date}_${idx}`,
                status: 'pending',
                isBreak: t.isBreak ?? false,
            }));

            const newDay: DayRecord = {
                date,
                blocks: newBlocks,
                coreWins: { money: false, delivery: false, relocation: false, workout: false },
                progress: { total: 0, core: 0 },
            };

            await AsyncStorage.setItem(key, JSON.stringify(newDay));
            setCurrentDay(newDay);
        } catch (e) {
            console.error('Failed to reset day', e);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleGoal = async (goalId: string, progress: number) => {
        const updatedGoals = goals.map(g => g.id === goalId ? { ...g, progress } : g);
        setGoals(updatedGoals);
    };

    const setReduceMotion = async (enabled: boolean) => {
        setReduceMotionState(enabled);
        await AsyncStorage.setItem('reduceMotion', JSON.stringify(enabled));
    };

    const toggleNotificationPreference = async (category: string) => {
        const newPrefs = { ...notificationPreferences, [category]: !notificationPreferences[category] };
        setNotificationPreferences(newPrefs);
        await AsyncStorage.setItem('notificationPreferences', JSON.stringify(newPrefs));
        if (currentDay) {
            const { scheduleDailyNotifications } = require('@/utils/notifications');
            await scheduleDailyNotifications(currentDay, newPrefs, notificationTimes);
        }
    };

    const updateNotificationTime = async (category: string, newTime: string) => {
        const newTimes = { ...notificationTimes, [category]: newTime };
        setNotificationTimes(newTimes);
        await AsyncStorage.setItem('notificationTimes', JSON.stringify(newTimes));
        if (currentDay) {
            const { scheduleDailyNotifications } = require('@/utils/notifications');
            await scheduleDailyNotifications(currentDay, notificationPreferences, newTimes);
        }
    };

    const saveJournalEntry = async (entry: JournalEntry) => {
        const updatedEntries = { ...journalEntries, [entry.date]: entry };
        setJournalEntries(updatedEntries);
        await AsyncStorage.setItem('journal_entries', JSON.stringify(updatedEntries));
    };

    const deleteJournalEntry = async (date: string) => {
        const updatedEntries = { ...journalEntries };
        delete updatedEntries[date];
        setJournalEntries(updatedEntries);
        await AsyncStorage.setItem('journal_entries', JSON.stringify(updatedEntries));
    };

    const updateAiConfig = async (updates: Partial<AiConfig>) => {
        const newConfig = { ...aiConfig, ...updates };
        setAiConfig(newConfig);

        const { apiKey, ...configToStore } = newConfig;
        await AsyncStorage.setItem('ai_config', JSON.stringify(configToStore));

        if (updates.apiKey !== undefined) {
            if (updates.apiKey) {
                await SecureStore.setItemAsync('gemini_api_key', updates.apiKey);
            } else {
                await SecureStore.deleteItemAsync('gemini_api_key');
            }
        }
    };

    const setDevMode = async (enabled: boolean) => {
        setDevModeState(enabled);
        await AsyncStorage.setItem('devMode', JSON.stringify(enabled));
    };

    const clearStorage = async () => {
        // Legacy: kept for debug panel. Use resetAllData for user-facing reset.
        await resetAllData(true);
    };

    /**
     * Full reset: clears all user data and re-initializes to fresh state.
     * @param keepApiKey - if true, preserves the Gemini API key in SecureStore.
     */
    const resetAllData = async (keepApiKey: boolean) => {
        setIsLoading(true);
        try {
            // 1. Clear all AsyncStorage
            await AsyncStorage.clear();

            // 2. Optionally clear SecureStore API key
            if (!keepApiKey) {
                await SecureStore.deleteItemAsync('gemini_api_key');
            }

            // 3. Reset in-memory state to defaults
            setJournalEntries({});
            setGoals(INITIAL_GOALS);
            setReduceMotionState(false);
            setDevModeState(false);

            // Reset notification prefs to default (all OFF for fresh start)
            const defaultPrefs: Record<string, boolean> = {};
            SCHEDULE_TEMPLATE.forEach(block => {
                defaultPrefs[block.title] = false; // OFF by default
            });
            setNotificationPreferences(defaultPrefs);

            const defaultTimes: Record<string, string> = {};
            SCHEDULE_TEMPLATE.forEach(block => {
                defaultTimes[block.title] = block.startTime;
            });
            setNotificationTimes(defaultTimes);

            // Reset AI config (keep API key if requested)
            const apiKey = keepApiKey ? await SecureStore.getItemAsync('gemini_api_key') : undefined;
            setAiConfig({
                enabled: false,
                mode: 'auto',
                model: 'models/gemini-1.5-flash',
                resolvedModel: null,
                includeFullText: false, // Default OFF for privacy
                includeBlockNotes: false, // Default OFF for privacy
                dailyCalls: {},
                availableModels: [],
                lastModelRefresh: null,
                lastResolvedAt: null,
                cooldownUntil: null,
                failedModels: {},
                activeProvider: 'gemini',
                providerFallbacks: ['huggingface', 'groq'],
                apiKey: apiKey || undefined,
                geminiApiKey: apiKey || undefined,
            });

            // 4. Re-create today's schedule
            const today = new Date().toISOString().split('T')[0];
            setCurrentDay(null); // Force loadDay to create fresh
            await loadDay(today);

            // 5. Mark first-run complete (optional, for future use)
            await AsyncStorage.setItem('storage_version', '1');

            console.log('[Reset] All data cleared. Fresh state initialized.');
        } catch (e) {
            console.error('[Reset] Failed:', e);
        } finally {
            setIsLoading(false);
        }
    };

    // Load reduceMotion & preferences on mount
    useEffect(() => {
        // Helper to safely parse JSON with fallback
        const safeJsonParse = <T,>(val: string | null, fallback: T): T => {
            if (!val) return fallback;
            try {
                return JSON.parse(val);
            } catch (e) {
                console.warn('Failed to parse stored JSON, using fallback:', e);
                return fallback;
            }
        };

        AsyncStorage.getItem('reduceMotion').then(val => {
            setReduceMotionState(safeJsonParse(val, false));
        });
        AsyncStorage.getItem('devMode').then(val => {
            setDevModeState(safeJsonParse(val, false));
        });
        AsyncStorage.getItem('notificationPreferences').then(val => {
            const defaultPrefs: Record<string, boolean> = {};
            SCHEDULE_TEMPLATE.forEach(block => { defaultPrefs[block.title] = true; });
            setNotificationPreferences(safeJsonParse(val, defaultPrefs));
        });
        AsyncStorage.getItem('notificationTimes').then(val => {
            const defaultTimes: Record<string, string> = {};
            SCHEDULE_TEMPLATE.forEach(block => { defaultTimes[block.title] = block.startTime; });
            setNotificationTimes(safeJsonParse(val, defaultTimes));
        });
        AsyncStorage.getItem('journal_entries').then(val => {
            setJournalEntries(safeJsonParse(val, {}));
        });

        // Load AI Config + Secure Key
        const loadAi = async () => {
            const storedConfig = await AsyncStorage.getItem('ai_config');
            const storedKey = await SecureStore.getItemAsync('gemini_api_key');
            let config: AiConfig = {
                enabled: false,
                mode: 'auto',
                model: 'models/gemini-1.5-flash', // Fallback target
                resolvedModel: null,
                includeFullText: true,
                includeBlockNotes: true,
                dailyCalls: {},
                availableModels: [],
                lastModelRefresh: null,
                lastResolvedAt: null,
                cooldownUntil: null,
                failedModels: {},
                activeProvider: 'gemini',
                providerFallbacks: ['huggingface', 'groq'],
            };
            if (storedConfig) {
                config = { ...config, ...JSON.parse(storedConfig) };
            }
            if (storedKey) {
                config.apiKey = storedKey;
            }
            setAiConfig(config);
        };

        const runMigrations = async () => {
            const CURRENT_VERSION = 1;
            const storedVersion = await AsyncStorage.getItem('storage_version');
            const version = storedVersion ? parseInt(storedVersion || '0', 10) : 0;

            if (version < CURRENT_VERSION) {
                console.log(`Migrating from v${version} to v${CURRENT_VERSION}...`);
                await AsyncStorage.setItem('storage_version', CURRENT_VERSION.toString());
            }
        };

        runMigrations();
        loadAi();

        // Initialize Day
        const today = new Date().toISOString().split('T')[0];
        loadDay(today);
    }, []);

    return (
        <StorageContext.Provider value={{
            isLoading, currentDay, goals, loadDay, updateBlock, toggleGoal, resetDay,
            reduceMotion, setReduceMotion,
            notificationPreferences, toggleNotificationPreference, notificationTimes, updateNotificationTime,
            journalEntries, saveJournalEntry, deleteJournalEntry,
            aiConfig, updateAiConfig,
            devMode, setDevMode, clearStorage, resetAllData
        }}>
            {children}
        </StorageContext.Provider>
    );
};
Âg Âgˇg*cascade08
ˇgÇh Çhäh*cascade08
ähãh ãhçh*cascade08
çhéh éhíh*cascade08
íhìh ìhïh*cascade08
ïhñh ñhóh*cascade08
óhòh òh©h*cascade08
©h™h ™hΩh*cascade08
Ωhæh æh¿h*cascade08
¿h¡h ¡h’h*cascade08
’h÷h ÷h◊h*cascade08
◊hÿh ÿh›h*cascade08
›hﬁh ﬁhÚh*cascade08
ÚhÛh Ûhçi*cascade08
çiêi êiïi*cascade08
ïiñi ñi¬i*cascade08
¬i√i √i≈i*cascade08
≈i∆i ∆i—i*cascade08
—i“i “iÍi*cascade08
ÍiÎi ÎiÓi*cascade08
ÓiÔi ÔiÇj*cascade08
ÇjÉj ÉjÑj*cascade08
ÑjÜj Üjáj*cascade08
ájàj àjéj*cascade08
éjèj èjòj*cascade08
òjôj ôjöj*cascade08
öjõj õj†j*cascade08
†j°j °jßj*cascade08
ßj®j ®j≠j*cascade08
≠j∞j ∞j¥j*cascade08
¥jµj µj¿j*cascade08
¿j¡j ¡j·j*cascade08
·j‚j ‚j˘j*cascade08
˘j˚j ˚j˛j*cascade08
˛j€k €kﬂk*cascade08
ﬂk‡k ‡k‰k*cascade08
‰kÏk ÏkÛk*cascade08
Ûk’l ’lŸl*cascade08
Ÿl⁄l ⁄lﬁl*cascade08
ﬁlÊl ÊlÌl*cascade08
Ìlœm œm◊m*cascade08
◊mÿm ÿm‚m*cascade08
‚m„m „m¶n*cascade08
¶nßn ßnµn*cascade08
µn∂n ∂n∑n*cascade08
∑n∏n ∏n’n*cascade08
’n÷n ÷n„n*cascade08
„nˇn ˇnÉo*cascade08
ÉoÑo Ñoào*cascade08
àoêo êoûo*cascade08
ûo˙o ˙oÇp*cascade08
ÇpÉp Ép´p*cascade08
´p¨p ¨p–p*cascade08
–p—p —pﬂp*cascade08
ﬂp‡p ‡p·p*cascade08
·p‚p ‚päq*cascade08
äqãq ãqòq*cascade08
òqÆq Æq≤q*cascade08
≤q≥q ≥q∑q*cascade08
∑qøq øqÕq*cascade08
Õqπr πrΩr*cascade08
Ωrær ær¬r*cascade08
¬r r  rŒr*cascade08Œr⁄Ñ "(ad63af13ed984d946cb7cd564079aa81f3d684872@file:///Users/sk/Documents/Goalkeeper/context/StorageContext.tsx:%file:///Users/sk/Documents/Goalkeeper