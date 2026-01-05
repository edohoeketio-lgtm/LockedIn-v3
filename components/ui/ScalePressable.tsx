import { DURATION, EASING, HAPTICS, MOTION_SCALE } from '@/constants/Motion';
import React from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

interface ScalePressableProps {
    children: React.ReactNode;
    onPress?: () => void;
    style?: StyleProp<ViewStyle>;
    scaleTo?: number;
    disabled?: boolean;
}

export function ScalePressable({
    children,
    onPress,
    style,
    scaleTo = 0.98,
    disabled = false
}: ScalePressableProps) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }],
        };
    });

    const handlePressIn = () => {
        if (disabled) return;
        scale.value = withTiming(MOTION_SCALE.pressIn, { duration: DURATION.fast, easing: EASING.out });
    };

    const handlePressOut = () => {
        if (disabled) return;
        scale.value = withTiming(1, { duration: DURATION.fast, easing: EASING.out });
    };

    const handlePress = () => {
        if (disabled) return;
        HAPTICS.tap();
        onPress?.();
    };

    return (
        <Pressable
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled}
            style={({ pressed }) => [style, disabled && { opacity: 0.5 }]}
        >
            <Animated.View style={[animatedStyle]}>
                {children}
            </Animated.View>
        </Pressable>
    );
}
