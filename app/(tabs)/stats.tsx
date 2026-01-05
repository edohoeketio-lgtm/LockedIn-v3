import { Card } from '@/components/ui/Card';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, Layout as LayoutAnimation } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStorage } from '@/context/StorageContext';
import { calculateHistoryStats } from '@/utils/progress';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function StatsScreen() {
    const router = useRouter();
    const [viewMode, setViewMode] = useState<'weekly' | 'monthly'>('weekly');

    // Mock Data for "Task Consistency"
    const { journalEntries } = useStorage();
    const { chartData, chartLabels, consistency } = calculateHistoryStats(journalEntries, viewMode);

    const consistencyData = [
        { label: 'Deep Work', value: consistency.find(c => c.label === 'Deep Work')?.value || 0, color: Colors.accent },
        { label: 'Workout', value: consistency.find(c => c.label === 'Workout')?.value || 0, color: Colors.success },
        { label: 'Pipeline', value: consistency.find(c => c.label === 'Money')?.value || 0, color: Colors.warning }, // Mapping Money -> Pipeline
        { label: 'Relocation', value: consistency.find(c => c.label === 'Relocation')?.value || 0, color: Colors.danger },
    ];

    const currentData = chartData;
    const currentLabels = chartLabels;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View>
                    <ThemedText variant="largeTitle" weight="bold">Stats</ThemedText>
                    <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ marginTop: 4 }}>
                        Consistency beats intensity.
                    </ThemedText>
                </View>
                <ScalePressable onPress={() => router.push('/settings')} style={styles.settingsBtn}>
                    <Ionicons name="settings-sharp" size={24} color={Colors.text.primary} />
                </ScalePressable>
            </View>
            <ScrollView contentContainerStyle={styles.content}>
                {/* Streaks Row */}
                <View style={styles.row}>
                    <Card style={styles.statCard}>
                        <ThemedText variant="headline" style={{ fontSize: 32 }}>12</ThemedText>
                        <ThemedText variant="caption2" color={Colors.text.secondary}>No Zero Days</ThemedText>
                    </Card>
                    <Card style={styles.statCard}>
                        <ThemedText variant="headline" style={{ fontSize: 32 }} color={Colors.accent}>5</ThemedText>
                        <ThemedText variant="caption2" color={Colors.text.secondary}>Core Wins Streak</ThemedText>
                        <ThemedText variant="caption2" color={Colors.text.tertiary} style={{ fontSize: 10, marginTop: 4 }}>Consecutive perfect days</ThemedText>
                    </Card>
                </View>

                {/* Weekly / Monthly Toggles */}
                <View style={styles.section}>
                    <View style={styles.toggleRow}>
                        <ScalePressable onPress={() => setViewMode('weekly')} style={[styles.toggleBtn, viewMode === 'weekly' && styles.toggleBtnActive]}>
                            <ThemedText weight={viewMode === 'weekly' ? 'semibold' : 'medium'} style={{ color: viewMode === 'weekly' ? '#fff' : Colors.text.secondary }}>Weekly</ThemedText>
                        </ScalePressable>
                        <ScalePressable onPress={() => setViewMode('monthly')} style={[styles.toggleBtn, viewMode === 'monthly' && styles.toggleBtnActive]}>
                            <ThemedText weight={viewMode === 'monthly' ? 'semibold' : 'medium'} style={{ color: viewMode === 'monthly' ? '#fff' : Colors.text.secondary }}>Monthly</ThemedText>
                        </ScalePressable>
                    </View>
                </View>

                {/* Main Progress Chart */}
                <Card style={styles.chartCard}>
                    <ThemedText variant="headline" style={{ marginBottom: 16 }}>{viewMode === 'weekly' ? 'Total Output' : 'Year Overview'}</ThemedText>
                    <View style={styles.chartPlaceholder}>
                        {currentData.map((h, i) => (
                            <View key={`${viewMode}-${i}`} style={styles.barContainer}>
                                <View
                                    style={[styles.bar, { height: `${h}%`, width: viewMode === 'weekly' ? 8 : 4, opacity: (i === currentData.length - 1) ? 1 : 0.5 }]}
                                />
                                <ThemedText variant="caption2" color={Colors.text.tertiary} style={{ marginTop: 8, fontSize: 10 }}>
                                    {currentLabels[i]}
                                </ThemedText>
                            </View>
                        ))}
                    </View>
                </Card>

                {/* Consistency Breakdown */}
                <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
                    <ThemedText variant="headline" style={styles.sectionTitle}>CONSISTENCY BREAKDOWN</ThemedText>
                    <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ marginBottom: 12 }}>
                        Which habits are sticking?
                    </ThemedText>
                    <Card>
                        {consistencyData.map((item, index) => (
                            <View key={item.label} style={[styles.consistencyRow, index !== consistencyData.length - 1 && styles.consistencyDivider]}>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                                        <ThemedText variant="body" weight="medium">{item.label}</ThemedText>
                                        <ThemedText variant="caption1" color={Colors.text.secondary}>{Math.round(item.value * 100)}%</ThemedText>
                                    </View>
                                    <View style={styles.progressTrack}>
                                        <Animated.View
                                            entering={FadeInDown.delay(300 + (index * 100))}
                                            style={[styles.progressFill, { width: `${item.value * 100}%`, backgroundColor: item.color }]}
                                        />
                                    </View>
                                </View>
                            </View>
                        ))}
                    </Card>
                </Animated.View>

            </ScrollView>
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
    content: {
        padding: Layout.spacing.lg,
    },
    row: {
        flexDirection: 'row',
        gap: Layout.spacing.md,
        marginBottom: Layout.spacing.lg,
    },
    statCard: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
    },
    settingsBtn: {
        width: 44, height: 44,
        alignItems: 'center', justifyContent: 'center',
        borderRadius: 22,
        backgroundColor: Colors.surface,
    },
    section: {
        marginBottom: Layout.spacing.xl,
    },
    sectionTitle: {
        marginBottom: Layout.spacing.xs,
        color: Colors.text.tertiary,
        fontSize: 13,
        letterSpacing: 1,
    },
    toggleRow: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: Layout.radius.md,
        padding: 4,
        alignSelf: 'center',
    },
    toggleBtn: {
        paddingVertical: 6,
        paddingHorizontal: 24,
        borderRadius: Layout.radius.sm,
    },
    toggleBtnActive: {
        backgroundColor: Colors.surfaceHighlight, // Subtle active state
    },
    chartCard: {
        minHeight: 200,
        marginBottom: Layout.spacing.xl,
    },
    chartPlaceholder: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        height: 150,
        paddingHorizontal: 8,
    },
    barContainer: {
        alignItems: 'center',
        height: '100%',
        justifyContent: 'flex-end',
        flex: 1,
    },
    bar: {
        backgroundColor: Colors.accent,
        borderRadius: 4,
    },
    consistencyRow: {
        paddingVertical: 12,
    },
    consistencyDivider: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    progressTrack: {
        height: 8,
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    }
});
