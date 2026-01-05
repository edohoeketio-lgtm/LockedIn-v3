import * as Haptics from 'expo-haptics';
import { Easing } from 'react-native-reanimated';

export const DURATION = {
    instant: 0,
    micro: 90,        // tiny icon nudge
    fast: 140,        // press out / small fades
    base: 180,        // standard UI transitions
    medium: 220,      // screen fades / card transitions
    slow: 280,        // larger UI changes
    ring: 320,        // progress ring stroke
    sheet: 260,       // modal present
    sheetClose: 220,  // modal dismiss
    breathe: 3000     // subtle highlight loop
};

export const EASING = {
    standard: Easing.bezier(0.2, 0.8, 0.2, 1.0),   // default for most UI
    in: Easing.bezier(0.4, 0.0, 1.0, 1.0),   // accelerate in
    out: Easing.bezier(0.0, 0.0, 0.2, 1.0),   // decelerate out (iOS-like)
    snappy: Easing.bezier(0.16, 1.0, 0.3, 1.0),  // slightly snappier, still calm
    linear: Easing.linear                         // only for progress counters if needed
};

export const SPRING = {
    sheet: {
        damping: 22,
        stiffness: 210,
        mass: 1.0,
        overshootClamping: false,
        restDisplacementThreshold: 0.5,
        restSpeedThreshold: 0.5
    },
    sheetSnapBack: {
        damping: 24,
        stiffness: 240,
        mass: 1.0,
        overshootClamping: false,
        restDisplacementThreshold: 0.5,
        restSpeedThreshold: 0.5
    },
    ring: {
        damping: 20,
        stiffness: 180,
        mass: 1.0,
        overshootClamping: true,      // prevents bounce in the ring
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1
    },
    card: {
        damping: 26,
        stiffness: 260,
        mass: 0.9,
        overshootClamping: true,
        restDisplacementThreshold: 0.5,
        restSpeedThreshold: 0.5
    }
};

export const MOTION_DISTANCE = {
    tiny: 4,       // icon nudge
    small: 8,      // subtle list enter
    medium: 12,    // snackbar in
    large: 18,     // screen transition translate
    sheet: 24      // sheet present offset
};

export const MOTION_OPACITY = {
    hidden: 0,
    visible: 1
};

export const MOTION_SCALE = {
    pressIn: 0.96, // Slightly reduced for better feel
    pressOut: 1.0
};

export const HAPTICS = {
    tap: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
    complete: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    skip: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    undo: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
};
