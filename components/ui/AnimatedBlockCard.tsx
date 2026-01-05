import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { DURATION, EASING } from '@/constants/Motion';
import { Block } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

interface AnimatedBlockCardProps {
    block: Block;
}

export function AnimatedBlockCard({ block }: AnimatedBlockCardProps) {
    // 0 = pending, 1 = completed, 2 = skipped
    const stateValue = useSharedValue(0);

    useEffect(() => {
        let target = 0;
        if (block.status === 'completed') target = 1;
        if (block.status === 'skipped') target = 2;

        stateValue.value = withTiming(target, { duration: DURATION.medium, easing: EASING.standard });
    }, [block.status]);

    const animatedCardStyle = useAnimatedStyle(() => {
        const backgroundColor = interpolateColor(
            stateValue.value,
            [0, 1, 2],
            [Colors.surface, Colors.surfaceHighlight, Colors.surface] // Pending, Completed, Skipped
        );

        const opacity = withTiming(block.status === 'pending' ? 1 : 0.6, { duration: DURATION.medium });

        return {
            backgroundColor,
            opacity,
        };
    });

    const checkIconStyle = useAnimatedStyle(() => {
        return {
            opacity: stateValue.value === 1 ? withTiming(1) : withTiming(0),
            transform: [{ scale: stateValue.value === 1 ? withTiming(1) : withTiming(0.8) }]
        };
    });

    return (
        <Animated.View style={animatedCardStyle}>
            <Card style={[
                styles.cardInternal,
                block.isBreak && styles.breakCard,
                // Skipped static style usually just opacity, but handled by animated opacity above
                block.title.includes('Optional') && styles.optionalCard
            ]}>
                <View style={styles.cardHeader}>
                    <ThemedText
                        variant="body"
                        weight="medium"
                        color={block.isBreak ? Colors.text.secondary : Colors.text.primary}
                        style={[
                            block.status === 'completed' && { textDecorationLine: 'line-through', color: Colors.text.tertiary },
                            block.status === 'skipped' && { color: Colors.text.tertiary }
                        ]}
                    >
                        {block.title}
                    </ThemedText>

                    {/* Stacked Icons for transition? Or just render the one active */}
                    <View style={styles.iconContainer}>
                        {block.status === 'completed' && (
                            <Animated.View entering={undefined} style={checkIconStyle}>
                                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                            </Animated.View>
                        )}
                        {block.status === 'skipped' && (
                            <Ionicons name="close-circle" size={20} color={Colors.text.tertiary} />
                        )}
                    </View>
                </View>
                <View style={styles.cardFooter}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Pill category={block.category} />
                        {block.title.includes('Optional') && (
                            <View style={styles.optionalTag}>
                                <ThemedText variant="caption2" color={Colors.text.secondary}>Optional</ThemedText>
                            </View>
                        )}
                    </View>
                    <ThemedText variant="caption2" color={Colors.text.tertiary}>
                        {block.endTime}
                    </ThemedText>
                </View>
            </Card>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    cardInternal: {
        padding: 12,
        borderRadius: 16, // Match Card radius
        // We need to override Card's default bg if we want to animate it on the wrapper or here.
        // Card component has 'backgroundColor: Colors.surface' by default.
        // We'll set Card bg to transparent so wrapper handles it?
        // Or just let wrapper simulate the tint.
        backgroundColor: 'transparent',
        borderWidth: 0,
    },
    breakCard: {
        borderColor: 'transparent',
        opacity: 0.5,
    },
    optionalCard: {
        // borderStyle: 'dashed', // Dashed borders behave weirdly on Animated Views sometimes
        // borderColor: Colors.border,
        // borderWidth: 1,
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
    },
    iconContainer: {
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
