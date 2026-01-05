import { AnimatedBlockCard } from '@/components/ui/AnimatedBlockCard';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { DAY_THEMES } from '@/constants/SeedData';
import { useStorage } from '@/context/StorageContext';
import { getDay } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function TimelineScreen() {
    const { currentDay, updateBlock } = useStorage();
    const router = useRouter();

    if (!currentDay) {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <View style={styles.header}>
                    <ThemedText variant="largeTitle" weight="bold">Timeline</ThemedText>
                </View>
                <View style={{ flex: 1, justifyContent: 'center' }}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                </View>
            </SafeAreaView>
        );
    }

    const today = new Date();
    const dayOfWeek = getDay(today); // 0 (Sun) - 6 (Sat)
    // Adjust to 1-5 mapping if needed, our seed data uses 1-5. Sat/Sun default to something? 
    // Let's just key off ISO day if possible, or mapping.
    // Seed data keys are 1..5.
    const theme = (DAY_THEMES as any)[dayOfWeek] || 'Weekend Review';

    const handleLongPress = (blockId: string, currentStatus: string) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Cancel', 'Mark Complete', 'Skip Block'],
                    cancelButtonIndex: 0,
                    destructiveButtonIndex: 2,
                },
                async (buttonIndex) => {
                    if (buttonIndex === 1) { // Complete
                        await updateBlock(blockId, { status: 'completed' });
                    } else if (buttonIndex === 2) { // Skip
                        await updateBlock(blockId, { status: 'skipped', skipReason: 'Quick skip' });
                    }
                }
            );
        } else {
            Alert.alert("Quick Actions", undefined, [
                { text: "Cancel", style: "cancel" },
                { text: "Skip", style: "destructive", onPress: () => updateBlock(blockId, { status: 'skipped' }) },
                { text: "Mark Complete", onPress: () => updateBlock(blockId, { status: 'completed' }) }
            ]);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Sticky Header */}
            <View style={styles.header}>
                <ThemedText variant="largeTitle" weight="bold">Timeline</ThemedText>
                <View style={styles.themeBadge}>
                    <ThemedText variant="caption2" color={Colors.surface} weight="bold">{theme.toUpperCase()}</ThemedText>
                </View>
            </View>

            <View style={styles.subHeader}>
                <ThemedText variant="caption1" color={Colors.text.tertiary}>Breaks don't count. Consistency does.</ThemedText>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {currentDay.blocks.map((block, index) => {
                    const isOptional = block.title.includes('Optional') || block.category === 'Learning'; // Simple heuristic or data field
                    // We don't have isOptional explicit in seed data objects but 'Crypto Review' has (Optional).
                    // Block interface has isOptional.
                    // Seed data mapping: need to check if we set it in StorageContext load.
                    // In StorageContext we only mapped isBreak. Let's fix that in next step or assume generic.

                    return (
                        <ScalePressable
                            key={block.id}
                            onPress={() => router.push(`/modal/block-${block.id}`)}
                            // @ts-ignore
                            onLongPress={() => handleLongPress(block.id, block.status)}
                        >
                            <View style={styles.row}>
                                {/* Time Column */}
                                <View style={[styles.timeCol, block.status === 'completed' && { opacity: 0.5 }]}>
                                    <ThemedText variant="caption2" color={Colors.text.tertiary}>{block.startTime}</ThemedText>
                                </View>

                                {/* Card Column */}
                                <View style={{ flex: 1 }}>
                                    <AnimatedBlockCard block={block} />
                                </View>
                            </View>
                        </ScalePressable>
                    )
                })}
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    subHeader: {
        paddingHorizontal: Layout.spacing.lg,
        paddingBottom: Layout.spacing.md,
    },
    themeBadge: {
        backgroundColor: Colors.accent,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: Layout.radius.md,
    },
    content: {
        padding: Layout.spacing.lg,
        paddingTop: 0,
        paddingBottom: 100,
    },
    row: {
        flexDirection: 'row',
        marginBottom: Layout.spacing.sm,
    },
    timeCol: {
        width: 50,
        paddingTop: 12,
        alignItems: 'flex-end',
        paddingRight: 12,
    },
    blockCard: {
        padding: Layout.spacing.sm,
    },
    breakCard: {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        opacity: 0.5,
    },
    completedCard: {
        opacity: 0.6,
        backgroundColor: Colors.surfaceHighlight, // Dimmed
        borderColor: 'transparent',
    },
    skippedCard: {
        opacity: 0.5,
        borderColor: 'transparent',
    },
    optionalCard: {
        borderStyle: 'dashed',
        borderColor: Colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    optionalTag: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
    }
});
