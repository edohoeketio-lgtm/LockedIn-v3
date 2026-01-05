import { INITIAL_GOALS, SCHEDULE_TEMPLATE } from '@/constants/SeedData';
import { LEGACY_MAURICE_TEMPLATE, NEUTRAL_VISION_TEMPLATE } from '@/context/VisionTemplates';
import { AiConfig, Block, DayRecord, Goal, JournalEntry, VisionDoc, Profile, PillarData, BookProgress, Client } from '@/types';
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
    // Vision & Profile
    profile: Profile | null;
    updateProfile: (updates: Partial<Profile>) => Promise<void>;
    visionDoc: VisionDoc | null;
    updateVisionDoc: (updates: Partial<VisionDoc>) => Promise<void>;
    bookProgress: BookProgress[];
    updateBookProgress: (books: BookProgress[]) => Promise<void>;
    clients: Client[];
    addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Promise<void>;
    updateClient: (id: string, updates: Partial<Client>) => Promise<void>;
    deleteClient: (id: string) => Promise<void>;
};

const StorageContext = createContext<StorageContextType>({} as StorageContextType);

const safeJsonParse = <T>(json: string | null, fallback: T): T => {
    if (!json) return fallback;
    try {
        return JSON.parse(json) as T;
    } catch {
        return fallback;
    }
};


// Helper to merge template pillar defaults into loaded vision
const mergePillarDefaults = (loaded: any, template: any): any => {
    if (!template?.pillars) return loaded;
    const merged = {...loaded};
    if (!merged.pillars) merged.pillars = { };

    Object.keys(template.pillars).forEach(key => {
        if (!merged.pillars[key]) {
        merged.pillars[key] = template.pillars[key];
        } else {
            // Aggressive merge: if key data fields are missing, overwrite from template
            const currentData = merged.pillars[key].data || { };

    // For skills, strict check on top3
    if (key === 'skills' && !currentData.top3) {
        merged.pillars[key] = template.pillars[key];
            }
    // For network, strict check on access
    else if (key === 'network' && !currentData.needAccessTo) {
        merged.pillars[key] = template.pillars[key];
            }
    else {
        merged.pillars[key] = { ...template.pillars[key], ...merged.pillars[key] };
            }
        }
    });
    return merged;
};

export const useStorage = () => useContext(StorageContext);

    export const StorageProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const [isLoading, setIsLoading] = useState(true);
    const [currentDay, setCurrentDay] = useState<DayRecord | null>(null);
    const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
    const [reduceMotion, setReduceMotionState] = useState(false);
    const [visionDoc, setVisionDoc] = useState<VisionDoc | null>(null);
    const [bookProgress, setBookProgress] = useState<BookProgress[]>([]);
    const [clients, setClients] = useState<Client[]>([]);
    const [profile, setProfile] = useState<Profile | null>(null);

    const [notificationPreferences, setNotificationPreferences] = useState<Record<string, boolean>>(() => {
        const prefs: Record<string, boolean> = { };
        SCHEDULE_TEMPLATE.forEach(block => {
            prefs[block.title] = true;
        });
        return prefs;
    });

        // Default times from template
        const [notificationTimes, setNotificationTimes] = useState<Record<string, string>>(() => {
        const times: Record<string, string> = { };
        SCHEDULE_TEMPLATE.forEach(block => {
                times[block.title] = block.startTime;
        });
            return times;
    });

            const [journalEntries, setJournalEntries] = useState<Record<string, JournalEntry>>({ });
                const [aiConfig, setAiConfig] = useState<AiConfig>({
                    enabled: false,
                    mode: 'auto',
                    model: 'gemini-2.0-flash',
                    resolvedModel: null,
                    includeFullText: true,
                    includeBlockNotes: true,
                    dailyCalls: { },
                    availableModels: [],
                    lastModelRefresh: null,
                    lastResolvedAt: null,
                    cooldownUntil: null,
                    failedModels: { },
                    aiPersonaId: 'old_man_rocket',
                    personaIntensity: 60,
                    activeProvider: 'gemini',
                    providerFallbacks: ['huggingface', 'groq'],
    });
                    const [devMode, setDevModeState] = useState(false);

                    const {showToast} = useToast();

                    // Undo buffer
                    const undoBuffer = useRef<DayRecord | null>(null);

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
                    coreWins: {money: false, delivery: false, relocation: false, workout: false },
                    progress: {total: 0, core: 0 },
        };

                    await AsyncStorage.setItem(`day_${date}`, JSON.stringify(newDay));
                    setCurrentDay(newDay);
    };

                    const updateVisionDoc = async (updates: Partial<VisionDoc>) => {
        if (!visionDoc) return;
                        const updated = {...visionDoc, ...updates, updatedAt: new Date().toISOString() };
                        setVisionDoc(updated);
                        await AsyncStorage.setItem('visionDoc', JSON.stringify(updated));
    };
    const updateBookProgress = async (books: BookProgress[]) => {
                            setBookProgress(books);
                        try {
                            await AsyncStorage.setItem('@bookProgress', JSON.stringify(books));
        } catch (e) {
                            console.error('Failed to save book progress:', e);
        }
    };
                        const addClient = async (clientData: Omit<Client, 'id' | 'createdAt'>) => {
        const newClient: Client = {
                            ...clientData,
                            id: Date.now().toString(),
                        createdAt: Date.now()
        };
                        const updated = [...clients, newClient];
                        setClients(updated);
                        await AsyncStorage.setItem('@clients', JSON.stringify(updated));
    };

                        const updateClient = async (id: string, updates: Partial<Client>) => {
        const updated = clients.map(c => c.id === id ? {...c, ...updates } : c);
                            setClients(updated);
                            await AsyncStorage.setItem('@clients', JSON.stringify(updated));
    };

    const deleteClient = async (id: string) => {
        const updated = clients.filter(c => c.id !== id);
                            setClients(updated);
                            await AsyncStorage.setItem('@clients', JSON.stringify(updated));
    };



                            const updateProfile = async (updates: Partial<Profile>) => {
        const updated = profile ? {...profile, ...updates } : {...updates} as Profile;
                                // Ensure ID and dates exist if creating fresh
                                if (!updated.id) updated.id = crypto.randomUUID();
                                if (!updated.createdAt) updated.createdAt = new Date().toISOString();
                                updated.updatedAt = new Date().toISOString();

                                setProfile(updated);
                                await AsyncStorage.setItem('profile', JSON.stringify(updated));
    };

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
                    const parsed = JSON.parse(stored);
                                if (parsed.blocks && Array.isArray(parsed.blocks)) {
                                    setCurrentDay(parsed);
                    } else {
                                    await createNewDay(date);
                    }
                } catch (parseError) {
                                    console.warn('Corrupted day record, recreating:', parseError);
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

                                const updateBlock = async (blockId: string, updates: Partial<Block>) => {
        if (!currentDay) return;

                                    // Save state for undo
                                    undoBuffer.current = JSON.parse(JSON.stringify(currentDay));

        const updatedBlocks = currentDay.blocks.map(b =>
                                    b.id === blockId ? {...b, ...updates } : b
                                    );

                                    const {total, core, coreWins} = calculateProgress(updatedBlocks);

                                    const updatedDay: DayRecord = {
                                        ...currentDay,
                                        blocks: updatedBlocks,
                                    coreWins,
                                    progress: {total, core},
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
                                    coreWins: {money: false, delivery: false, relocation: false, workout: false },
                                    progress: {total: 0, core: 0 },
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
        const updatedGoals = goals.map(g => g.id === goalId ? {...g, progress} : g);
                                    setGoals(updatedGoals);
    };

    const setReduceMotion = async (enabled: boolean) => {
                                        setReduceMotionState(enabled);
                                    await AsyncStorage.setItem('reduceMotion', JSON.stringify(enabled));
    };

    const toggleNotificationPreference = async (category: string) => {
        const newPrefs = {...notificationPreferences, [category]: !notificationPreferences[category] };
                                    setNotificationPreferences(newPrefs);
                                    await AsyncStorage.setItem('notificationPreferences', JSON.stringify(newPrefs));
                                    if (currentDay) {
            const {scheduleDailyNotifications} = require('@/utils/notifications');
                                    await scheduleDailyNotifications(currentDay, newPrefs, notificationTimes);
        }
    };

    const updateNotificationTime = async (category: string, newTime: string) => {
        const newTimes = {...notificationTimes, [category]: newTime };
                                    setNotificationTimes(newTimes);
                                    await AsyncStorage.setItem('notificationTimes', JSON.stringify(newTimes));
                                    if (currentDay) {
            const {scheduleDailyNotifications} = require('@/utils/notifications');
                                    await scheduleDailyNotifications(currentDay, notificationPreferences, newTimes);
        }
    };

    const saveJournalEntry = async (entry: JournalEntry) => {
        const updatedEntries = {...journalEntries, [entry.date]: entry };
                                    setJournalEntries(updatedEntries);
                                    await AsyncStorage.setItem('journal_entries', JSON.stringify(updatedEntries));
    };

    const deleteJournalEntry = async (date: string) => {
        const updatedEntries = {...journalEntries};
                                    delete updatedEntries[date];
                                    setJournalEntries(updatedEntries);
                                    await AsyncStorage.setItem('journal_entries', JSON.stringify(updatedEntries));
    };

                                    const updateAiConfig = async (updates: Partial<AiConfig>) => {
        const newConfig = {...aiConfig, ...updates };
                                        setAiConfig(newConfig);

                                        const {apiKey, ...configToStore } = newConfig;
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
                                        setJournalEntries({ });
                                        setGoals(INITIAL_GOALS);
                                        setReduceMotionState(false);
                                        setDevModeState(false);

                                        // Reset notification prefs to default (all OFF for fresh start)
                                        const defaultPrefs: Record<string, boolean> = { };
            SCHEDULE_TEMPLATE.forEach(block => {
                                            defaultPrefs[block.title] = false; // OFF by default
            });
                                        setNotificationPreferences(defaultPrefs);

                                        const defaultTimes: Record<string, string> = { };
            SCHEDULE_TEMPLATE.forEach(block => {
                                            defaultTimes[block.title] = block.startTime;
            });
                                        setNotificationTimes(defaultTimes);

                                        // Reset AI config (keep API key if requested)
                                        const apiKey = keepApiKey ? await SecureStore.getItemAsync('gemini_api_key') : undefined;
                                        setAiConfig({
                                            enabled: false,
                                        mode: 'auto',
                                        model: 'gemini-2.0-flash',
                                        resolvedModel: null,
                                        includeFullText: false, // Default OFF for privacy
                                        includeBlockNotes: false, // Default OFF for privacy
                                        dailyCalls: { },
                                        availableModels: [],
                                        lastModelRefresh: null,
                                        lastResolvedAt: null,
                                        cooldownUntil: null,
                                        failedModels: { },
                                        aiPersonaId: 'old_man_rocket',
                                        personaIntensity: 60,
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
                                            Promise.all([
                                                AsyncStorage.getItem('notificationPreferences'),
                                                AsyncStorage.getItem('notificationTimes'),
                                                AsyncStorage.getItem('journal_entries'),
                                                AsyncStorage.getItem('visionDoc'),
                                                AsyncStorage.getItem('profile'),
                                                AsyncStorage.getItem('storage_version'),
                                                AsyncStorage.getItem('goals'),
                                                AsyncStorage.getItem('ai_config'),
                                                SecureStore.getItemAsync('gemini_api_key')
                                            ]).then(([prefsVal, timesVal, journalVal, visionVal, profileVal, versionVal, goalsVal, aiConfigVal, apiKeyVal]) => {

                                                // Notifications
                                                const defaultPrefs: Record<string, boolean> = {};
                                                SCHEDULE_TEMPLATE.forEach(block => { defaultPrefs[block.title] = true; });
                                                setNotificationPreferences(safeJsonParse(prefsVal, defaultPrefs));

                                                const defaultTimes: Record<string, string> = {};
                                                SCHEDULE_TEMPLATE.forEach(block => { defaultTimes[block.title] = block.startTime; });
                                                setNotificationTimes(safeJsonParse(timesVal, defaultTimes));

                                                // Journal
                                                const jEntries = safeJsonParse(journalVal, {});
                                                setJournalEntries(jEntries);
                                                const userGoals = safeJsonParse(goalsVal, []);
                                                if (userGoals.length > 0) setGoals(userGoals);


                                                // AI Config
                                                const storedAiConfig = safeJsonParse(aiConfigVal, {});

                                                // MIGRATION: Auto-upgrade legacy model (1.5-flash -> 2.0-flash)
                                                if (storedAiConfig.model === 'gemini-1.5-flash') {
                                                    console.log("[Migration] Upgrading legacy model: 1.5-flash => 2.0-flash");
                                                    storedAiConfig.model = 'gemini-2.0-flash';
                                                }

                                                if (apiKeyVal) {
                                                    storedAiConfig.apiKey = apiKeyVal;
                                                    storedAiConfig.geminiApiKey = apiKeyVal;
                                                }
                                                // Ensure defaults are preserved if missing in storage
                                                setAiConfig(prev => ({ ...prev, ...storedAiConfig }));

                                                // Migration Logic
                                                const hasLegacyVersion = versionVal !== null;
                                                const hasLegacyData = hasLegacyVersion || userGoals.length > 0 || Object.keys(jEntries).length > 0;

                                                let loadedProfile = safeJsonParse<Profile | null>(profileVal, null);
                                                let loadedVision = safeJsonParse<VisionDoc | null>(visionVal, null);

                                                if (!loadedVision || loadedVision.title === "2026 Vision") {
                                                    console.log('[Storage] Seeding MASTER VISION (Maurice/Canada)...');
                                                    loadedVision = { ...LEGACY_MAURICE_TEMPLATE };

                                                    if (!loadedProfile) {
                                                        loadedProfile = {
                                                            id: 'owner',
                                                            displayName: 'Maurice',
                                                            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                                                            isOnboarded: true,
                                                            createdAt: new Date().toISOString(),
                                                            updatedAt: new Date().toISOString()
                                                        };
                                                    }

                                                    AsyncStorage.setItem('visionDoc', JSON.stringify(loadedVision));
                                                    if (loadedProfile) AsyncStorage.setItem('profile', JSON.stringify(loadedProfile));
                                                }

                                                setVisionDoc(mergePillarDefaults(loadedVision, NEUTRAL_VISION_TEMPLATE));
                                                setProfile(loadedProfile);

                                                // Initialize book progress (using .then to avoid await in non-async)
                                                AsyncStorage.getItem('@bookProgress').then(storedBooks => {
                                                    if (storedBooks) {
                                                        setBookProgress(JSON.parse(storedBooks));
                                                    } else if (loadedVision?.books && loadedVision.books.length > 0) {
                                                        const initialBooks = loadedVision.books.map((b: any) => ({
                                                            title: b.title,
                                                            author: b.author,
                                                            why: b.why,
                                                            status: 'not_started' as const,
                                                        }));
                                                        setBookProgress(initialBooks);
                                                        AsyncStorage.setItem('@bookProgress', JSON.stringify(initialBooks));
                                                    }
                                                }).catch(e => console.error('Failed to load book progress:', e));

                                                // Clean up loading state
                                                setIsLoading(false);
                                                if (!currentDay) {
                                                    const today = new Date().toISOString().split('T')[0];
                                                    const _ = loadDay(today);
                                                }
                                            }).catch(e => {
                                                console.error('[Storage] Init Failed:', e);
                                                setIsLoading(false);
                                            });
    }, []);

                                        return (
                                        <StorageContext.Provider value={{
                                            isLoading, currentDay, goals, loadDay, updateBlock, toggleGoal, resetDay,
                                            reduceMotion, setReduceMotion,
                                            notificationPreferences, toggleNotificationPreference, notificationTimes, updateNotificationTime,
                                            journalEntries, saveJournalEntry, deleteJournalEntry,
                                            aiConfig, updateAiConfig,
                                            devMode, setDevMode, clearStorage, resetAllData,
                                            visionDoc, updateVisionDoc,
                                            profile, updateProfile,
                                            bookProgress, updateBookProgress,
                                            clients, addClient, updateClient, deleteClient
                                        }}>
                                            {children}
                                        </StorageContext.Provider>
                                        );
};
