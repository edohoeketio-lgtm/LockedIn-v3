import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStorage } from '@/context/StorageContext';
import { HealthStatus } from '@/types';
import {DAILY_GEN_CAP, listGeminiModels} from '@/utils/ai';

import { ModelPickerSheet } from '@/components/ui/ModelPickerSheet';
import {
    AccountHeroCard,
    SettingsFooter,
    SettingsGroup,
    SettingsRow,
    SettingsSection,
    SettingsToggleRow
} from '@/components/ui/SettingsUI';
import { PersonaPicker } from '@/components/ui/PersonaPicker';
import { ThemedText } from '@/components/ui/ThemedText';

export default function SettingsScreen() {
    const router = useRouter();
    const {
        resetDay, currentDay,
        reduceMotion, setReduceMotion,
        aiConfig, updateAiConfig, devMode, setDevMode, resetAllData,
    } = useStorage();

    // Local State
    const [modelPickerVisible, setModelPickerVisible] = useState(false);
    const [apiKeyInput, setApiKeyInput] = useState(aiConfig.apiKey || '');
        const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
    const [healthMessage, setHealthMessage] = useState<string | null>(null);
    const [isCheckingHealth, setIsCheckingHealth] = useState(false);

    // Derived
    const callsUsed = currentDay ? (aiConfig.dailyCalls[currentDay.date] || 0) : 0;
    const modelName = aiConfig.model.replace('models/', '');

    // ----------------------------------------------------------------------
    // Handlers
    // ----------------------------------------------------------------------
    const handleSaveApiKey = async () => {
        if (!apiKeyInput.trim()) {
            Alert.alert("Invalid Key", "Please enter a valid API Key.");
            return;
        }
        await updateAiConfig({ apiKey: apiKeyInput.trim(), enabled: true });
        Alert.alert("Saved", "API Key updated.");
        handleHealthCheck(apiKeyInput.trim());
    };

    const handleHealthCheck = async (key: string = aiConfig.apiKey || '') => {
        if (!key) return;
        setIsCheckingHealth(true);
        // Import dynamically to avoid circular deps if any, or just use imported util
        // We need to import geminiHealthCheck from utils/ai
        const result = await import('@/utils/ai').then(m => m.geminiHealthCheck(key, aiConfig.model));
        setHealthStatus(result.status);
        setHealthMessage(result.message || null);
        setIsCheckingHealth(false);

        if (result.status !== 'healthy') {
            Alert.alert("Connection Issue", result.message || "Unknown error");
        }
    };

    const handleResetToday = () => {
        Alert.alert(
            "Reset today?",
            "This clears today’s completed blocks and progress. Journal entries stay.",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Reset", style: "destructive", onPress: () => resetDay(currentDay?.date || '') }
            ]
        );
    };

    // ----------------------------------------------------------------------
    // Components
    // ----------------------------------------------------------------------
    const Header = () => (
        <View style={styles.header}>
            <View style={styles.headerRow}>
                <ThemedText variant="largeTitle" weight="bold">Account</ThemedText>
            </View>
        </View>
    );

    // ----------------------------------------------------------------------
    // Render
    // ----------------------------------------------------------------------
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Header />

            <ScrollView contentContainerStyle={styles.content}>

                {/* HERO CARD */}
                <AccountHeroCard
                    title="LockedIn"
                    chipText="PERSONAL"
                    email="User"
                    avatarUrl="https://github.com/shadcn.png" 
                />

                {/* GROUP 1: AI Settings */}
                <SettingsSection title="AI Configuration" />
                <SettingsGroup>
                    <SettingsToggleRow
                        label="Enable AI Insights"
                        icon="sparkles"
                        value={aiConfig.enabled}
                        onValueChange={(v) => updateAiConfig({ enabled: v })}
                    />
                    
                    {aiConfig.enabled && (
                        <>
                           <SettingsRow
                                label="API Key"
                                icon="key"
                                value={aiConfig.apiKey ? "••••••••" : "Not Set"}
                                onPress={() => {
                                    Alert.prompt(
                                        "Enter Gemini API Key",
                                        "Get one from aistudio.google.com",
                                        [
                                            { text: "Cancel", style: "cancel" },
                                            { text: "Save", onPress: (text) => {
                                                setApiKeyInput(text || ''); 
                                                // Ideally would call handler directly but prompt is weird.
                                                // Just mimicking state logic here:
                                                if(text) {
                                                    updateAiConfig({ apiKey: text, enabled: true });
                                                    import('@/utils/ai').then(m => m.geminiHealthCheck(text, aiConfig.model)).then(r => setHealthStatus(r.status));
                                                }
                                            }}
                                        ],
                                        "plain-text",
                                        aiConfig.apiKey
                                    );
                                }}
                            />
                            
                            <SettingsRow
                                label="AI Model"
                                icon="cube"
                                value={modelName}
                                onPress={() => setModelPickerVisible(true)}
                            />

                            <SettingsRow
                                label="Connection Status"
                                icon="pulse"
                                value={isCheckingHealth ? "Checking..." : (healthStatus === "healthy" ? "Healthy" : (healthMessage || healthStatus || "Unknown"))}
                                onPress={() => handleHealthCheck()}
                                showChevron={false}
                            />
                        </>
                    )}

                    <SettingsToggleRow
                        label="Read Full Context"
                        icon="document-text"
                        value={aiConfig.includeFullText}
                        onValueChange={(v) => updateAiConfig({ includeFullText: v })}
                        subtitle="Allow AI to read full journal text"
                    />
                    <SettingsToggleRow
                        label="Read Block Notes"
                        icon="list"
                        value={aiConfig.includeBlockNotes}
                        onValueChange={(v) => updateAiConfig({ includeBlockNotes: v })}
                        subtitle="Allow AI to read block descriptions"
                    />
                </SettingsGroup>

                {/* GROUP 2: AI Personality (NEW) */}
                <SettingsSection title="AI Personality" />
                <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
                    <PersonaPicker
                        selectedPersona={aiConfig.aiPersonaId}
                        intensity={aiConfig.personaIntensity}
                        onSelectPersona={(id) => updateAiConfig({ aiPersonaId: id })}
                        onIntensityChange={(val) => updateAiConfig({ personaIntensity: val })}
                    />
                </View>

                {/* GROUP 3: App Preferences */}
                <SettingsSection title="Preferences" />
                <SettingsGroup>
                    <SettingsToggleRow
                        label="Reduce Motion"
                        icon="eye-off"
                        value={reduceMotion}
                        onValueChange={setReduceMotion}
                    />
                    <SettingsRow
                        label="Notifications"
                        icon="notifications"
                        onPress={() => router.push('/notifications')}
                    />
                    <SettingsRow
                        label="Version"
                        icon="information"
                        value="v1.2.1"
                        onPress={() => { }}
                        showChevron={false}
                    />
                    <SettingsRow
                        label="Daily AI Usage"
                        icon="stats-chart"
                        value={`${callsUsed} / ${DAILY_GEN_CAP}`}
                        onPress={() => { }}
                        showChevron={false}
                    />
                </SettingsGroup>

                {/* GROUP 4: Data Management */}
                <SettingsSection title="Data" />
                <SettingsGroup>
                    <SettingsRow
                        label="Reset Today's Progress"
                        icon="refresh"
                        onPress={handleResetToday}
                        showChevron={false}
                    />
                    <SettingsRow
                        label="Reset All Data"
                        icon="trash"
                        isDestructive
                        onPress={() => {
                            Alert.alert(
                                "Reset all data?",
                                "This removes your schedule history, journal entries, and stats from this device.",
                                [
                                    { text: "Cancel", style: "cancel" },
                                    {
                                        text: "Reset (Keep API Key)",
                                        style: "destructive",
                                        onPress: async () => {
                                            await resetAllData(true);
                                            Alert.alert("Done", "All data has been reset.");
                                        }
                                    },
                                    {
                                        text: "Reset + Remove API Key",
                                        style: "destructive",
                                        onPress: async () => {
                                            await resetAllData(false);
                                            Alert.alert("Done", "All data and API key have been removed.");
                                        }
                                    },
                                ]
                            );
                        }}
                        showChevron={false}
                    />
                </SettingsGroup>

                {/* DEV SECTION - Only visible in development builds */}
                {__DEV__ && (
                    <>
                        <SettingsSection title="Development" />
                        <SettingsGroup>
                            <SettingsToggleRow
                                label="QA Mode"
                                icon="bug"
                                value={devMode}
                                onValueChange={setDevMode}
                                subtitle="Enable debug tools & overlays"
                            />
                        </SettingsGroup>
                    </>
                )}

                <SettingsFooter text="Your data is stored locally on this device. AI runs only when you request insights." />
                <SettingsToggleRow
                    label="Developer Mode"
                    icon="code"
                    value={devMode}
                    onValueChange={setDevMode}
                />

                {devMode && (
                    <>
                        <SettingsSection title="QA / Debug Tools (Phase 0)" />
                        <SettingsGroup>
                            <SettingsRow
                                label="Test Crash (ErrorBoundary)"
                                icon="alert-circle"
                                value="Throw Error"
                                onPress={() => {
                                    throw new Error("QA Manual Crash Test");
                                }}
                            />
                            <SettingsRow
                                label="Simulate Offline"
                                icon="wifi-off"
                                value="Toggle"
                                onPress={() => {
                                    Alert.alert("QA", "Offline simulation not fully wired yet.");
                                }}
                            />
                            <SettingsRow
                                label="Clear All Storage"
                                icon="trash-2"
                                value="Reset"
                                onPress={() => {
                                    Alert.alert("DANGER", "Wipe all data?", [
                                        { text: "Cancel" },
                                        {
                                            text: "WIPE",
                                            style: 'destructive',
                                            onPress: async () => {
                                                await updateAiConfig({ apiKey: undefined, hfApiKey: undefined });
                                                Alert.alert("Wiped", "Keys cleared. Restart app for full effect.");
                                            }
                                        }
                                    ]);
                                }}
                            />
                        </SettingsGroup>
                    </>
                )}

                <View style={{ height: 40 }} />

            </ScrollView>

            <ModelPickerSheet
                visible={modelPickerVisible}
                onClose={() => setModelPickerVisible(false)}
                models={aiConfig.availableModels}
                selectedModel={aiConfig.model}
                onSelect={async (m) => await updateAiConfig({ model: m })}
                onRefresh={async () => {
                    if (!aiConfig.geminiApiKey && !aiConfig.apiKey) {
                        Alert.alert("No API Key", "Enter your Gemini API key first.");
                        return;
                    }
                    const key = aiConfig.geminiApiKey || aiConfig.apiKey || '';
                    const models = await listGeminiModels(key);
                    await updateAiConfig({ availableModels: models, lastModelRefresh: Date.now() });
                }}
                isRefreshing={false}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0B0B0F',
    },
    header: {
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    content: {
        paddingBottom: 40,
        paddingTop: 10,
    },
});
