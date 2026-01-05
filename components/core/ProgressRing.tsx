import { Colors } from '@/constants/Colors';
import { DURATION, EASING, HAPTICS } from '@/constants/Motion';
import { useStorage } from '@/context/StorageContext';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { runOnJS, useAnimatedProps, useAnimatedReaction, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ThemedText } from '../ui/ThemedText';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
    progress: number; // 0 to 1
    size?: number;
    strokeWidth?: number;
    showPercentage?: boolean;
}

export function ProgressRing({
    progress,
    size = 200,
    strokeWidth = 20,
    showPercentage = true
}: ProgressRingProps) {
    const { reduceMotion } = useStorage();
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;

    const animatedProgress = useSharedValue(0);
    const [displayPercentage, setDisplayPercentage] = useState("0%");

    useEffect(() => {
        // Check direction for Haptics
        if (progress > animatedProgress.value && !reduceMotion) {
            HAPTICS.complete();
        } else if (progress < animatedProgress.value && !reduceMotion) {
            HAPTICS.undo();
        }

        animatedProgress.value = withTiming(progress, {
            duration: DURATION.ring,
            easing: EASING.standard,
        });
    }, [progress, reduceMotion]);

    useAnimatedReaction(
        () => Math.round(animatedProgress.value * 100),
        (current, prev) => {
            if (current !== prev) {
                runOnJS(setDisplayPercentage)(`${current}%`);
            }
        },
        [reduceMotion]
    );

    const animatedProps = useAnimatedProps(() => {
        const strokeDashoffset = circumference - animatedProgress.value * circumference;
        return {
            strokeDashoffset,
        };
    });

    return (
        <View style={[styles.container, { width: size, height: size }]}>
            <Svg width={size} height={size}>
                <Defs>
                    <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={Colors.accent} stopOpacity="1" />
                        <Stop offset="1" stopColor={Colors.accent} stopOpacity="0.8" />
                    </LinearGradient>
                    {/* Shadow definition could go here */}
                </Defs>
                {/* Background Circle - Track */}
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={Colors.accent}
                    strokeWidth={strokeWidth}
                    strokeOpacity={0.15}
                    fill="none"
                    strokeLinecap="round"
                />
                {/* Progress Circle */}
                <AnimatedCircle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={Colors.accent}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${circumference} ${circumference}`}
                    animatedProps={animatedProps}
                    strokeLinecap="round"
                    fill="none"
                    rotation="-90"
                    origin={`${size / 2}, ${size / 2}`}
                    pointerEvents="none"
                />
            </Svg>
            {showPercentage && (
                <View style={[StyleSheet.absoluteFillObject, { justifyContent: 'center', alignItems: 'center' }]}>
                    <ThemedText style={styles.percentageText}>
                        {displayPercentage}
                    </ThemedText>
                    <ThemedText variant="caption2" color={Colors.text.tertiary} style={{ letterSpacing: 2, fontSize: 10, marginTop: 4 }}>
                        LOCKED IN
                    </ThemedText>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    percentageText: {
        fontSize: 48,
        lineHeight: 56,
        color: Colors.text.primary,
        fontWeight: '800',
        textAlign: 'center',
        fontFamily: 'System', // iOS System Font
        letterSpacing: -1,
    }
});
