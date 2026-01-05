import { ProgressRing } from '@/components/core/ProgressRing';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Pill } from '@/components/ui/Pill';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { DURATION, EASING } from '@/constants/Motion';
import { useStorage } from '@/context/StorageContext';
import { scheduleDailyNotifications } from '@/utils/notifications';
import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, interpolateColor, Layout as LayoutAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
    const { currentDay, loadDay, reduceMotion, notificationPreferences } = useStorage();
    const [refreshing, setRefreshing] = useState(false);
    const router = useRouter();
    const borderOpacity = useSharedValue(0.25);

    // Force update layout every minute to keep "Now" accurate
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        console.log('[DEBUG-LOOP] Home MOUNT');
        const interval = setInterval(() => setNow(new Date()), 60000);

        // Schedule notifications if we have a valid day
        if (currentDay) {
            scheduleDailyNotifications(currentDay, notificationPreferences); // Pass preferences
        }

        return () => clearInterval(interval);
    }, [currentDay]);

    // Breathing animation
    useEffect(() => {
        if (reduceMotion) {
            borderOpacity.value = 1;
            return;
        }

        borderOpacity.value = withRepeat(
            withSequence(
                withTiming(0.65, { duration: DURATION.breathe, easing: EASING.standard }), // Increased visibility slightly
                withTiming(0.25, { duration: DURATION.breathe, easing: EASING.standard })
            ),
            -1,
            true
        );
    }, [reduceMotion]);

    const breathingStyle = useAnimatedStyle(() => {
        return {
            borderColor: interpolateColor(
                borderOpacity.value,
                [0, 1],
                ['rgba(125, 211, 252, 0)', 'rgba(125, 211, 252, 1)']
            ),
            borderWidth: 1,
            borderRadius: Layout.radius.lg,
        };
    });

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        if (currentDay) await loadDay(currentDay.date);
        setRefreshing(false);
    }, [currentDay, loadDay]);

    const currentTimeStr = format(now, 'HH:mm');
    const isBeforeStart = currentTimeStr < '09:00';
    const isAfterEnd = currentTimeStr >= '22:00';

    const getCurrentBlock = () => {
        if (!currentDay) return null;
        return currentDay.blocks.find(
            b => currentTimeStr >= b.startTime && currentTimeStr < b.endTime
        );
    };

    const getNextBlock = () => {
        if (!currentDay) return null;
        if (isBeforeStart) return currentDay.blocks[0]; // First block preview
        return currentDay.blocks.find(b => b.startTime > currentTimeStr);
    }

    const currentBlock = getCurrentBlock();
    const nextBlock = getNextBlock();

    if (!currentDay) {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={Colors.accent} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <ThemedText variant="title3" color={Colors.text.secondary}>{format(now, 'EEEE, MMM d')}</ThemedText>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <ThemedText variant="largeTitle" weight="bold" style={{ letterSpacing: -1 }}>LockedIn</ThemedText>
                            <View style={{ backgroundColor: Colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                                <ThemedText weight="bold" style={{ fontSize: 13, color: '#fff' }}>BETA</ThemedText>
                            </View>
                        </View>
                        <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ marginTop: 4 }}>
                            Core wins first. Everything else follows.
                        </ThemedText>
                    </View>
                </View>

                {/* Progress Ring */}
                <View style={styles.ringContainer}>
                    <ProgressRing progress={currentDay.progress.core} size={220} strokeWidth={20} />

                    {/* Stats Row Below */}
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <ThemedText variant="title3" weight="bold" color={Colors.text.primary}>
                                {Math.round(currentDay.progress.total * 100)}%
                            </ThemedText>
                            <ThemedText variant="caption2" color={Colors.text.tertiary} style={{ letterSpacing: 0.5 }}>TOTAL</ThemedText>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.statItem}>
                            <ThemedText variant="title3" weight="bold" color={Colors.accent}>
                                {Math.round(currentDay.progress.core * 100)}%
                            </ThemedText>
                            <ThemedText variant="caption2" color={Colors.accent} style={{ letterSpacing: 0.5 }}>CORE</ThemedText>
                        </View>
                    </View>
                </View>

                {/* Core Wins */}
                <Animated.View entering={FadeInDown.delay(300)} style={styles.section}>
                    <ThemedText variant="headline" style={styles.sectionTitle}>CORE WINS</ThemedText>
                    <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ marginBottom: 8 }}>
                        Hit these four and the day counts.
                    </ThemedText>
                    <Card>
                        <Checkbox
                            label="Money move"
                            checked={currentDay.coreWins.money}
                            onPress={() => { }}
                            disabled={true}
                        />
                        <Checkbox
                            label="Delivery shipped"
                            checked={currentDay.coreWins.delivery}
                            onPress={() => { }}
                            disabled={true}
                        />
                        <Checkbox
                            label="Relocation step"
                            checked={currentDay.coreWins.relocation}
                            onPress={() => { }}
                            disabled={true}
                        />
                        <Checkbox
                            label="Workout done"
                            checked={currentDay.coreWins.workout}
                            onPress={() => { }}
                            disabled={true}
                        />
                    </Card>
                </Animated.View>

                {/* Current Context */}
                {/* Current Context */}
                <Animated.View entering={FadeInDown.delay(400)} layout={LayoutAnimation.springify()} style={styles.section}>
                    <ThemedText variant="headline" style={styles.sectionTitle}>CURRENT FOCUS</ThemedText>

                    {isBeforeStart ? (
                        <Card>
                            <ThemedText variant="title3" weight="semibold">Day starts at 9:00</ThemedText>
                            <ThemedText variant="body" color={Colors.text.secondary} style={{ marginTop: 4 }}>
                                Get set.
                            </ThemedText>
                        </Card>
                    ) : isAfterEnd ? (
                        <Card>
                            <ThemedText variant="title3" weight="semibold">Day complete</ThemedText>
                            <ThemedText variant="body" color={Colors.text.secondary} style={{ marginTop: 4 }}>
                                Close the day. Protect tomorrow.
                            </ThemedText>
                        </Card>
                    ) : currentBlock ? (
                        <Animated.View style={[breathingStyle, { backgroundColor: Colors.surface }]}>
                            <View style={styles.cardInternal}>
                                <View style={styles.blockHeader}>
                                    <Pill category={currentBlock.category} />
                                    <ThemedText variant="caption1" color={Colors.text.secondary}>
                                        {currentBlock.startTime} - {currentBlock.endTime}
                                    </ThemedText>
                                </View>
                                <ThemedText variant="title2" style={{ marginTop: 8 }}>{currentBlock.title}</ThemedText>

                                {currentBlock.status === 'completed' ? (
                                    <Button
                                        title="Continue"
                                        variant="secondary"
                                        style={{ marginTop: 16 }}
                                        onPress={() => router.push(`/modal/block-${currentBlock.id}`)}
                                    />
                                ) : (
                                    <Button
                                        title="Focus"
                                        style={{ marginTop: 16 }}
                                        onPress={() => router.push(`/modal/block-${currentBlock.id}`)}
                                    />
                                )}
                                <ThemedText variant="caption2" color={Colors.text.tertiary} style={{ textAlign: 'center', marginTop: 12 }}>
                                    Clock in to this block to track your energy & focus.
                                </ThemedText>
                            </View>
                        </Animated.View>
                    ) : (
                        <Card style={{ padding: Layout.spacing.md }}>
                            <ThemedText variant="body" color={Colors.text.secondary}>No active block right now.</ThemedText>
                        </Card>
                    )}
                </Animated.View>

                {/* Next Block */}
                {nextBlock && (
                    <Animated.View entering={FadeInDown.delay(500)} style={styles.section}>
                        <ThemedText variant="headline" style={styles.sectionTitle}>NEXT</ThemedText>
                        <Card style={{ opacity: 0.8 }}>
                            <View style={styles.blockHeader}>
                                <Pill category={nextBlock.category} />
                                <ThemedText variant="caption1" color={Colors.text.secondary}>
                                    {nextBlock.startTime} - {nextBlock.endTime}
                                </ThemedText>
                            </View>
                            <ThemedText variant="body" weight="medium" style={{ marginTop: 4 }}>{nextBlock.title}</ThemedText>
                        </Card>
                    </Animated.View>
                )}

                {/* North Star */}
                <Animated.View entering={FadeInDown.delay(600)} style={styles.section}>
                    <ThemedText variant="headline" style={styles.sectionTitle}>2026 NORTH STAR</ThemedText>
                    <Card style={{ borderColor: Colors.accent }}>
                        <ThemedText variant="caption1" color={Colors.accent} style={{ marginBottom: 4 }}>OBJECTIVE</ThemedText>
                        <ThemedText variant="body" style={{ fontStyle: 'italic' }}>
                            "Relocate to BC, Canada and earn $5k/mo."
                        </ThemedText>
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
    content: {
        padding: Layout.spacing.lg,
        paddingBottom: 100,
    },
    header: {
        marginBottom: Layout.spacing.xl,
    },
    ringContainer: {
        alignItems: 'center',
        marginBottom: Layout.spacing.xl,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 24,
        gap: 32,
    },
    statItem: {
        alignItems: 'center',
    },
    divider: {
        width: 1,
        height: 24,
        backgroundColor: Colors.border,
    },
    section: {
        marginBottom: Layout.spacing.lg,
    },
    sectionTitle: {
        marginBottom: Layout.spacing.sm,
        color: Colors.text.tertiary,
        fontSize: 13,
        letterSpacing: 1,
    },
    cardInternal: {
        padding: Layout.spacing.md,
    },
    blockHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
});
