import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useStorage } from '@/context/StorageContext';
import { generateInsights } from '@/utils/ai';
import { authenticate } from '@/utils/biometrics';
import { generateOfflineInsights } from '@/utils/offline';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToast } from '@/context/ToastContext';

export default function JournalScreen() {
    const { currentDay, journalEntries, saveJournalEntry, deleteJournalEntry, aiConfig, updateAiConfig } = useStorage();

    // ... (keep existing code)

    const handleDelete = (entry: any) => {
        Alert.alert(
            "Delete Entry",
            "Are you sure you want to delete this journal entry? This cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        await deleteJournalEntry(entry.date);
                        showToast("Entry deleted.");
                        setSelectedEntry(null);

                        // If deleting today's entry, reset form
                        if (entry.date === todayKey) {
                            setText('');
                            setMood(undefined);
                            setSavedAt(undefined);
                            setInsightsGeneratedAt(undefined);
                            setLastInsight(undefined);
                        }
                    }
                }
            ]
        );
    };
    const { showToast } = useToast();
    const todayKey = currentDay?.date || format(new Date(), 'yyyy-MM-dd');
    const existingEntry = journalEntries[todayKey];

    const [isLocked, setIsLocked] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useFocusEffect(
        useCallback(() => {
            // Optional: Re-lock on blur/focus or just check once
            checkSecurity();
        }, [])
    );

    const checkSecurity = async () => {
        const success = await authenticate();
        setIsLocked(!success);
        setIsAuthenticated(success);
    };

    const [text, setText] = useState(''); // Append-only mode
    const [mood, setMood] = useState<number | undefined>(existingEntry?.mood);
    const [isLoadingAI, setIsLoadingAI] = useState(false);
    const [insightModalVisible, setInsightModalVisible] = useState(false);
    const [lastInsight, setLastInsight] = useState(existingEntry?.aiInsight || existingEntry?.offlineInsight);

    const [savedAt, setSavedAt] = useState<string | undefined>(existingEntry?.savedAt);
    const [insightsGeneratedAt, setInsightsGeneratedAt] = useState<string | undefined>(existingEntry?.insightsGeneratedAt);

    // History & Filter State
    const [selectedEntry, setSelectedEntry] = useState<any | null>(null); // Type 'JournalEntry' if imported
    const currentMonth = format(new Date(), 'yyyy-MM');
    const [filterMonth, setFilterMonth] = useState(currentMonth);

    // Compute available months from entries
    const availableMonths = Array.from(new Set(
        Object.values(journalEntries).map(e => e.date.substring(0, 7))
    )).sort((a, b) => b.localeCompare(a));
    // Ensure current month is always visible even if no entries?
    if (!availableMonths.includes(currentMonth)) availableMonths.unshift(currentMonth);

    // Filtered List
    const filteredEntries = Object.values(journalEntries)
        .sort((a, b) => b.date.localeCompare(a.date))
        .filter(e => e.date.startsWith(filterMonth));

    // Computed dirty state
    const hasUnsavedInsights = !!(insightsGeneratedAt && (!savedAt || insightsGeneratedAt > savedAt));

    const handleSave = async () => {
        if (!currentDay) return;

        // Progress Snapshot
        const completedBlocks = currentDay.blocks.filter(b => b.status === 'completed').length;
        const totalBlocks = currentDay.blocks.length;
        const now = new Date().toISOString();

        // Append mode: combine existing text with new input
        const fullText = [(existingEntry?.text || ''), text].filter(Boolean).join('\n\n');

        const entry = {
            id: todayKey,
            date: todayKey,
            text: fullText,
            mood,
            createdAt: existingEntry?.createdAt || Date.now(),
            updatedAt: Date.now(),
            savedAt: now,
            insightsGeneratedAt,
            progressSnapshot: {
                total: currentDay.progress.total,
                core: currentDay.progress.core,
                completedBlocks,
                totalBlocks,
                coreWins: currentDay.coreWins,
            },
            // Persist existing/current insights
            offlineInsight: existingEntry?.offlineInsight || (aiConfig.enabled ? undefined : lastInsight),
            aiInsight: existingEntry?.aiInsight || (aiConfig.enabled ? lastInsight : undefined),
            tomorrowPlan: existingEntry?.tomorrowPlan,
        };

        // If we generated new insights, ensure they are saved to the correct field based on current mode
        if (lastInsight && insightsGeneratedAt && (!savedAt || insightsGeneratedAt > savedAt)) {
            // We have new unsaved insights.
            const useAI = aiConfig.enabled && aiConfig.apiKey;
            if (useAI) {
                entry.aiInsight = lastInsight;
            } else {
                entry.offlineInsight = lastInsight;
            }
        }

        await saveJournalEntry(entry);
        setSavedAt(now);
        setText(''); // Clear input after save
        Keyboard.dismiss();

        const msg = (entry.aiInsight || entry.offlineInsight) ? "Saved • Insights included" : "Saved";
        showToast(msg);
    };

    const handleGetInsights = async () => {
        if (!currentDay) return;
        setIsLoadingAI(true);

        const fullText = [(existingEntry?.text || ''), text].filter(Boolean).join('\n\n');

        // Calculate real-time stats for the prompt
        const completedBlocks = currentDay.blocks.filter(b => b.status === 'completed').length;
        const totalBlocks = currentDay.blocks.length;

        const tempEntry = {
            id: todayKey,
            date: todayKey,
            text: fullText,
            mood,
            progressSnapshot: {
                total: currentDay.progress.total,
                core: currentDay.progress.core,
                completedBlocks,
                totalBlocks,
                coreWins: currentDay.coreWins,
            }
        } as any; // Cast for temp usage

        // Decide AI or Offline
        const useAI = aiConfig.enabled && aiConfig.apiKey;
        let resultInsight;

        if (useAI) {
            const result = await generateInsights(currentDay, tempEntry, aiConfig, updateAiConfig, showToast);
            resultInsight = result.insight;

            if (result.isFallback) {
                // If we fell back, tell the user WHY (or at least that we did)
                // We should probably check the logs or return a reason in the future, 
                // but for now, just let them know it's not the real deal.
                console.log("Fallback triggered");
                // Don't toast here to avoid spam, but maybe append to the insight?
                // Actually, let's fix the root cause.
                // But if they get the generic message, they know.
            }
        } else {
            resultInsight = generateOfflineInsights(currentDay, tempEntry);
        }

        setLastInsight(resultInsight);
        setInsightsGeneratedAt(new Date().toISOString());
        setIsLoadingAI(false);
        setInsightModalVisible(true);
        // Do NOT save automatically
    };

    const suggestedPrompts = [
        "What moved money today?",
        "What distraction killed my flow?",
        "One fix for tomorrow:"
    ];

    const insertPrompt = (p: string) => {
        setText(prev => prev + (prev ? '\n\n' : '') + p + '\n');
    };

    if (isLocked) {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Ionicons name="lock-closed" size={64} color={Colors.text.tertiary} style={{ marginBottom: 24 }} />
                <ThemedText variant="title2" weight="bold" style={{ marginBottom: 8 }}>Journal Locked</ThemedText>
                <ThemedText variant="body" color={Colors.text.tertiary} style={{ marginBottom: 32 }}>
                    Authentication required to view entries.
                </ThemedText>
                <Button title="Unlock Journal" onPress={checkSecurity} variant="primary" style={{ minWidth: 200 }} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <View>
                        <ThemedText variant="largeTitle" weight="bold">Journal</ThemedText>
                        <ThemedText variant="body" color={Colors.text.tertiary}>Reflect. Reset. Execute.</ThemedText>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        {lastInsight && (
                            <ScalePressable onPress={() => setInsightModalVisible(true)} style={styles.iconBtn}>
                                <Ionicons name="bulb" size={24} color={Colors.accent} />
                            </ScalePressable>
                        )}
                    </View>
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    {/* Mood Selector */}
                    <Card style={{ marginBottom: 20 }}>
                        <ThemedText variant="headline" style={{ marginBottom: 12, color: Colors.text.tertiary, fontSize: 12 }}>MOOD & ENERGY</ThemedText>
                        <View style={styles.moodRow}>
                            {[1, 2, 3, 4, 5].map((m) => (
                                <ScalePressable
                                    key={m}
                                    onPress={() => setMood(m)}
                                    style={[styles.moodBtn, mood === m && styles.moodBtnSelected]}
                                >
                                    <ThemedText style={{ fontSize: 24, lineHeight: 30, textAlign: 'center' }}>
                                        {m === 1 ? '😫' : m === 2 ? '😕' : m === 3 ? '😐' : m === 4 ? '🙂' : '🤩'}
                                    </ThemedText>
                                </ScalePressable>
                            ))}
                        </View>
                    </Card>

                    {/* Prompts */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                        {suggestedPrompts.map((p, i) => (
                            <ScalePressable key={i} onPress={() => insertPrompt(p)} style={styles.chip}>
                                <ThemedText variant="caption1">{p}</ThemedText>
                            </ScalePressable>
                        ))}
                    </ScrollView>

                    {/* Text Input */}
                    <TextInput
                        style={styles.input}
                        placeholder="Write your session debrief..."
                        placeholderTextColor={Colors.text.tertiary}
                        multiline
                        value={text}
                        onChangeText={setText}
                        textAlignVertical="top"
                    />

                    <View style={styles.actions}>
                        <View style={{ flex: 1 }}>
                            <Button
                                title="Save Entry"
                                onPress={handleSave}
                                variant="secondary"
                                style={{ width: '100%' }}
                            />
                            {hasUnsavedInsights && (
                                <View style={{ position: 'absolute', bottom: -24, width: '100%', alignItems: 'center' }}>
                                    <View style={{ backgroundColor: Colors.warning, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 }}>
                                        <ThemedText style={{ fontSize: 10, color: '#000', fontWeight: 'bold' }}>Unsaved Insights</ThemedText>
                                    </View>
                                </View>
                            )}
                        </View>
                        <Button
                            title={isLoadingAI ? "Thinking..." : "Get Insights"}
                            onPress={handleGetInsights}
                            variant="primary"
                            style={{ flex: 1 }}
                            disabled={isLoadingAI}
                        />
                    </View>

                    {/* Recent Entries Section */}
                    <View style={{ marginTop: 24, paddingBottom: 40 }}>
                        <ThemedText variant="headline" style={{ marginBottom: 16, paddingLeft: 4 }}>HISTORY</ThemedText>

                        {/* Month Filter */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                            {availableMonths.map((m) => (
                                <ScalePressable
                                    key={m}
                                    onPress={() => setFilterMonth(m)}
                                    style={[styles.chip, filterMonth === m && { backgroundColor: Colors.accent }]}
                                >
                                    <ThemedText variant="caption1" color={filterMonth === m ? '#FFF' : Colors.text.primary}>
                                        {format(new Date(m + '-01'), 'MMMM yyyy')}
                                    </ThemedText>
                                </ScalePressable>
                            ))}
                        </ScrollView>

                        {filteredEntries.length === 0 ? (
                            <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ textAlign: 'center', marginTop: 8 }}>
                                No entries for this month.
                            </ThemedText>
                        ) : (
                            filteredEntries.map((entry) => {
                                const summary = entry.aiInsight?.summary || entry.offlineInsight?.summary || entry.text.slice(0, 80) + (entry.text.length > 80 ? '...' : '');
                                const progress = Math.round((entry.progressSnapshot.completedBlocks / (entry.progressSnapshot.totalBlocks || 1)) * 100);
                                const core = Math.round(entry.progressSnapshot.core * 100);

                                return (
                                    <ScalePressable key={entry.id} onPress={() => setSelectedEntry(entry)} style={{ marginBottom: 12 }}>
                                        <Card>
                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                                <ThemedText variant="caption1" color={Colors.text.secondary}>{entry.date}</ThemedText>
                                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                                    <View style={{ backgroundColor: Colors.surfaceHighlight, borderRadius: 4, paddingHorizontal: 4 }}>
                                                        <ThemedText variant="caption2" style={{ fontSize: 10 }}>{progress}% Total</ThemedText>
                                                    </View>
                                                    <View style={{ backgroundColor: Colors.surfaceHighlight, borderRadius: 4, paddingHorizontal: 4 }}>
                                                        <ThemedText variant="caption2" style={{ fontSize: 10 }}>{core}% Core</ThemedText>
                                                    </View>
                                                </View>
                                            </View>
                                            <ThemedText variant="body" numberOfLines={2} style={{ color: Colors.text.secondary }}>
                                                {summary || "No content."}
                                            </ThemedText>
                                        </Card>
                                    </ScalePressable>
                                );
                            })
                        )}
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>

            {/* Detail Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={!!selectedEntry}
                onRequestClose={() => setSelectedEntry(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <ThemedText variant="title3" weight="bold">
                                {selectedEntry?.date}
                            </ThemedText>
                            <ScalePressable onPress={() => setSelectedEntry(null)}>
                                <Ionicons name="close-circle" size={28} color={Colors.text.tertiary} />
                            </ScalePressable>
                        </View>

                        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                            <View style={{ marginBottom: 24 }}>
                                <ThemedText variant="body" style={{ lineHeight: 24, fontSize: 16 }}>
                                    {selectedEntry?.text || "No text content."}
                                </ThemedText>
                            </View>

                            {(selectedEntry?.aiInsight || selectedEntry?.offlineInsight) && (() => {
                                const insight = selectedEntry.aiInsight || selectedEntry.offlineInsight;
                                return (
                                    <>
                                        <View style={styles.insightSection}>
                                            <ThemedText variant="body" weight="bold" style={{ marginBottom: 8 }}>SUMMARY</ThemedText>
                                            <ThemedText variant="body" style={{ lineHeight: 22 }}>{insight.summary}</ThemedText>
                                        </View>

                                        <View style={styles.insightRow}>
                                            <View style={styles.halfCard}>
                                                <ThemedText variant="caption1" color={Colors.success} weight="bold">WINS</ThemedText>
                                                {insight.wins?.map((w: string, i: number) => <ThemedText key={i} variant="caption1" style={{ marginTop: 4 }}>• {w}</ThemedText>)}
                                            </View>
                                            <View style={styles.halfCard}>
                                                <ThemedText variant="caption1" color={Colors.danger} weight="bold">MISSES</ThemedText>
                                                {insight.misses?.map((m: string, i: number) => <ThemedText key={i} variant="caption1" style={{ marginTop: 4 }}>• {m}</ThemedText>)}
                                            </View>
                                        </View>

                                        {insight.tomorrowFocus && (
                                            <View style={styles.insightSection}>
                                                <ThemedText variant="body" weight="bold" style={{ marginBottom: 8 }}>TOMORROW'S FOCUS</ThemedText>
                                                {insight.tomorrowFocus.map((f: string, i: number) => (
                                                    <View key={i} style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                                                        <Ionicons name="arrow-forward" size={16} color={Colors.accent} />
                                                        <ThemedText variant="body">{f}</ThemedText>
                                                    </View>
                                                ))}
                                            </View>
                                        )}

                                        {insight.rootCause && (
                                            <View style={styles.insightSection}>
                                                <ThemedText variant="caption1" weight="bold" color={Colors.text.tertiary}>ROOT CAUSE</ThemedText>
                                                <ThemedText variant="body" style={{ marginTop: 4, fontStyle: 'italic' }}>"{insight.rootCause}"</ThemedText>
                                            </View>
                                        )}
                                    </>
                                );
                            })()}

                            <View style={{ marginTop: 20 }}>
                                <Button
                                    title="Delete Entry"
                                    variant="danger"
                                    onPress={() => handleDelete(selectedEntry)}
                                    style={{ backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.danger }}
                                    textStyle={{ color: Colors.danger }}
                                />
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Insight Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={insightModalVisible}
                onRequestClose={() => setInsightModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <ThemedText variant="title3" weight="bold">
                                {existingEntry?.aiInsight ? 'AI Analysis' : 'Daily Insights'}
                            </ThemedText>
                            <ScalePressable onPress={() => setInsightModalVisible(false)}>
                                <Ionicons name="close-circle" size={28} color={Colors.text.tertiary} />
                            </ScalePressable>
                        </View>

                        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                            {lastInsight ? (
                                <>
                                    <View style={styles.insightSection}>
                                        <ThemedText variant="body" weight="bold" style={{ marginBottom: 8 }}>SUMMARY</ThemedText>
                                        <ThemedText variant="body" style={{ lineHeight: 22 }}>{lastInsight.summary}</ThemedText>
                                    </View>

                                    <View style={styles.insightRow}>
                                        <View style={styles.halfCard}>
                                            <ThemedText variant="caption1" color={Colors.success} weight="bold">WINS</ThemedText>
                                            {lastInsight.wins?.map((w: any, i: number) => <ThemedText key={i} variant="caption1" style={{ marginTop: 4 }}>• {w}</ThemedText>)}
                                        </View>
                                        <View style={styles.halfCard}>
                                            <ThemedText variant="caption1" color={Colors.danger} weight="bold">MISSES</ThemedText>
                                            {lastInsight.misses?.map((m: any, i: number) => <ThemedText key={i} variant="caption1" style={{ marginTop: 4 }}>• {m}</ThemedText>)}
                                        </View>
                                    </View>

                                    {lastInsight.goalAlignmentScore && (
                                        <View style={styles.insightSection}>
                                            <ThemedText variant="caption1" weight="bold" color={Colors.text.tertiary} style={{ marginBottom: 8 }}>GOAL ALIGNMENT</ThemedText>
                                            <View style={{ gap: 8 }}>
                                                {Object.entries(lastInsight.goalAlignmentScore).map(([key, score]) => (
                                                    <View key={key} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                        <ThemedText variant="caption2" style={{ width: 70, textTransform: 'capitalize' }}>{key}</ThemedText>
                                                        <View style={{ flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' }}>
                                                            <View style={{ width: `${(score as number) * 10}%`, height: '100%', backgroundColor: (score as number) >= 7 ? Colors.success : (score as number) >= 4 ? Colors.warning : Colors.danger }} />
                                                        </View>
                                                        <ThemedText variant="caption2" style={{ width: 24, textAlign: 'right' }}>{score}</ThemedText>
                                                    </View>
                                                ))}
                                            </View>
                                        </View>
                                    )}

                                    {lastInsight.focusRule && (
                                        <View style={[styles.insightSection, { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.accent }]}>
                                            <ThemedText variant="caption1" weight="bold" color={Colors.accent} style={{ textAlign: 'center', marginBottom: 4 }}>FOCUS RULE</ThemedText>
                                            <ThemedText variant="headline" style={{ textAlign: 'center', fontSize: 18 }}>"{lastInsight.focusRule}"</ThemedText>
                                        </View>
                                    )}

                                    {lastInsight.tomorrowPlan && (
                                        <View style={styles.insightSection}>
                                            <ThemedText variant="body" weight="bold" style={{ marginBottom: 8 }}>TOMORROW'S PLAN</ThemedText>
                                            {lastInsight.tomorrowPlan.map((p: any, i: number) => (
                                                <View key={i} style={{ flexDirection: 'row', gap: 12, marginBottom: 6 }}>
                                                    <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ width: 40 }}>{p.time}</ThemedText>
                                                    <ThemedText variant="body" style={{ flex: 1 }}>{p.action}</ThemedText>
                                                </View>
                                            ))}
                                        </View>
                                    )}

                                    {/* Fallback for legacy tomorrowFocus if tomorrowPlan is missing */}
                                    {!lastInsight.tomorrowPlan && lastInsight.tomorrowFocus && (
                                        <View style={styles.insightSection}>
                                            <ThemedText variant="body" weight="bold" style={{ marginBottom: 8 }}>TOMORROW'S FOCUS</ThemedText>
                                            {lastInsight.tomorrowFocus.map((f: string, i: number) => (
                                                <View key={i} style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                                                    <Ionicons name="arrow-forward" size={16} color={Colors.accent} />
                                                    <ThemedText variant="body">{f}</ThemedText>
                                                </View>
                                            ))}
                                        </View>
                                    )}
                                </>
                            ) : (
                                <ActivityIndicator color={Colors.accent} />
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingHorizontal: Layout.spacing.lg,
        paddingTop: Layout.spacing.md,
        paddingBottom: Layout.spacing.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    iconBtn: {
        width: 40, height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surfaceHighlight,
        alignItems: 'center', justifyContent: 'center',
    },
    content: {
        padding: Layout.spacing.lg,
    },
    moodRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    moodBtn: {
        width: 50, height: 50,
        borderRadius: 25,
        backgroundColor: Colors.surfaceHighlight,
        alignItems: 'center', justifyContent: 'center',
    },
    moodBtnSelected: {
        backgroundColor: Colors.accent,
    },
    chip: {
        backgroundColor: Colors.surfaceHighlight,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 8,
    },
    input: {
        backgroundColor: Colors.surface,
        color: Colors.text.primary,
        padding: Layout.spacing.md,
        borderRadius: Layout.radius.md,
        minHeight: 200,
        fontSize: 16,
        lineHeight: 24,
        marginBottom: 20,
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 40,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: Layout.spacing.xl,
        height: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    insightSection: {
        backgroundColor: Colors.surfaceHighlight,
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
    },
    insightRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 16,
    },
    halfCard: {
        flex: 1,
        backgroundColor: Colors.surfaceHighlight,
        padding: 12,
        borderRadius: 12,
    }
});
