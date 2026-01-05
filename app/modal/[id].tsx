import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { DURATION, EASING, MOTION_DISTANCE, MOTION_OPACITY, SPRING } from '@/constants/Motion';
import { useStorage } from '@/context/StorageContext';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

export default function BlockDetailModal() {
    const { id } = useLocalSearchParams();
    const blockId = (id as string).replace('block-', '');

    const { currentDay, updateBlock } = useStorage();
    const router = useRouter();
    const [notes, setNotes] = useState('');
    const [energy, setEnergy] = useState<number | null>(null);

    // Sheet Transition Values
    const translateY = useSharedValue(MOTION_DISTANCE.sheet);
    const opacity = useSharedValue(MOTION_OPACITY.hidden);

    useEffect(() => {
        // Entry Animation
        translateY.value = withSpring(0, SPRING.sheet);
        opacity.value = withTiming(MOTION_OPACITY.visible, { duration: DURATION.base, easing: EASING.out });
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
        opacity: opacity.value
    }));

    const dismiss = () => {
        translateY.value = withTiming(16, { duration: DURATION.sheetClose, easing: EASING.in });
        opacity.value = withTiming(MOTION_OPACITY.hidden, { duration: DURATION.sheetClose, easing: EASING.in }, () => {
            runOnJS(router.back)();
        });
    };

    const block = currentDay?.blocks.find(b => b.id === blockId);

    if (!block) return <View style={styles.container}><ThemedText>Block not found</ThemedText></View>;

    const handleComplete = async () => {
        await updateBlock(blockId, { status: 'completed', notes, mood: energy as any });
        dismiss();
    };

    const handleSkip = () => {
        // Show Reason Picker
        const reasons = ["Client emergency", "No energy", "Scheduling conflict", "Sick / health", "Did later", "Other", "Cancel"];
        const cancelIndex = 6;

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions({
                options: reasons,
                cancelButtonIndex: cancelIndex,
                title: 'Reason for skipping?'
            }, async (buttonIndex) => {
                if (buttonIndex !== cancelIndex) {
                    await updateBlock(blockId, { status: 'skipped', skipReason: reasons[buttonIndex], notes });
                    dismiss();
                }
            });
        } else {
            // Simple Android fallback
            Alert.alert("Skip Block", "Why?", [
                { text: "No Energy", onPress: async () => { await updateBlock(blockId, { status: 'skipped', skipReason: 'No Energy', notes }); dismiss(); } },
                { text: "Other", onPress: async () => { await updateBlock(blockId, { status: 'skipped', skipReason: 'Other', notes }); dismiss(); } },
                { text: "Cancel", style: 'cancel' }
            ])
        }
    };

    const handleReset = async () => {
        await updateBlock(blockId, { status: 'pending', notes: '' });
        dismiss();
    }

    const renderEnergySelector = () => {
        const moods = [
            { level: 1, icon: '😫' },
            { level: 2, icon: '😕' },
            { level: 3, icon: '😐' },
            { level: 4, icon: '🙂' },
            { level: 5, icon: '🤩' },
        ];

        return (
            <View style={styles.energyRow}>
                {moods.map((m) => (
                    <ScalePressable
                        key={m.level}
                        onPress={() => setEnergy(m.level)}
                        style={[
                            styles.energyBtn,
                            energy === m.level && styles.energyBtnSelected
                        ]}
                    >
                        <ThemedText style={{ fontSize: 26, lineHeight: 30, textAlign: 'center', paddingTop: Platform.OS === 'android' ? 0 : 2 }}>{m.icon}</ThemedText>
                    </ScalePressable>
                ))}
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <StatusBar style="light" />
            <Animated.ScrollView contentContainerStyle={styles.content} style={animatedStyle}>
                <View style={styles.header}>
                    <View style={styles.topRow}>
                        <View style={styles.pillRow}>
                            <Pill category={block.category} />
                            <ThemedText color={Colors.text.tertiary}>{block.startTime} - {block.endTime}</ThemedText>
                        </View>
                        <ScalePressable onPress={dismiss} style={styles.closeBtn}>
                            <Ionicons name="close-circle-sharp" size={28} color={Colors.surfaceHighlight} />
                        </ScalePressable>
                    </View>
                    <ThemedText variant="largeTitle" weight="bold" style={styles.title}>{block.title}</ThemedText>

                    {block.isBreak && (
                        <ThemedText variant="caption1" color={Colors.text.secondary}>
                            This block restores focus. It won't affect progress.
                        </ThemedText>
                    )}
                    {block.title.includes('Optional') && (
                        <ThemedText variant="caption1" color={Colors.text.secondary}>
                            Optional block. Skip without guilt.
                        </ThemedText>
                    )}
                </View>

                <View style={styles.form}>
                    <ThemedText variant="headline" style={styles.label}>ENERGY</ThemedText>
                    {renderEnergySelector()}

                    <ThemedText variant="headline" style={[styles.label, { marginTop: 20 }]}>NOTES</ThemedText>
                    <TextInput
                        style={styles.input}
                        placeholder="Quick note (optional)"
                        placeholderTextColor={Colors.text.tertiary}
                        multiline
                        value={notes || block.notes}
                        onChangeText={setNotes}
                    />
                </View>

                <View style={styles.actions}>
                    {block.status === 'pending' && (
                        <>
                            <Button title="Mark complete" onPress={handleComplete} style={{ marginBottom: 12 }} />
                            <Button title="Skip" variant="ghost" onPress={handleSkip} />
                        </>
                    )}

                    {block.status !== 'pending' && (
                        <>
                            <ThemedText color={Colors.text.tertiary} style={{ textAlign: 'center', marginBottom: 20 }}>
                                Block {block.status === 'completed' ? 'Completed' : 'Skipped'}
                            </ThemedText>
                            <Button title="Undo / Reset" variant="secondary" onPress={handleReset} />
                        </>
                    )}
                </View>
            </Animated.ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surface,
    },
    content: {
        padding: Layout.spacing.lg,
        paddingTop: Layout.spacing.xl * 2,
    },
    header: {
        marginBottom: Layout.spacing.xl,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Layout.spacing.sm,
    },
    pillRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
    },
    closeBtn: {
        marginLeft: 16,
    },
    title: {
        marginBottom: Layout.spacing.sm,
    },
    form: {
        marginBottom: Layout.spacing.xl,
    },
    label: {
        color: Colors.text.secondary,
        marginBottom: Layout.spacing.sm,
        fontSize: 13,
        letterSpacing: 1,
    },
    input: {
        backgroundColor: Colors.background,
        color: Colors.text.primary,
        padding: Layout.spacing.md,
        borderRadius: Layout.radius.md,
        minHeight: 100,
        textAlignVertical: 'top',
        fontSize: 17,
    },
    energyRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    energyBtn: {
        width: 50, // Slightly larger touch target
        height: 50,
        borderRadius: 25, // Perfectly circular
        backgroundColor: Colors.surfaceHighlight, // Softer background than 'background'
        alignItems: 'center',
        justifyContent: 'center',
        // Slight shadow for depth (Apple style)
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    energyBtnSelected: {
        backgroundColor: Colors.accent,
    },
    actions: {
        marginBottom: 40,
    }
});
