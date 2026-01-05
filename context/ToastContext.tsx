import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ToastContextType = {
    showToast: (message: string, onUndo?: () => void) => void;
    hideToast: () => void;
};

const ToastContext = createContext<ToastContextType>({} as ToastContextType);

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toast, setToast] = useState<{ message: string; onUndo?: () => void } | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const insets = useSafeAreaInsets();

    const hideToast = useCallback(() => {
        setToast(null);
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const showToast = useCallback((message: string, onUndo?: () => void) => {
        // Clear existing
        if (timerRef.current) clearTimeout(timerRef.current);

        setToast({ message, onUndo });

        // Auto hide after 5 seconds
        timerRef.current = setTimeout(() => {
            setToast(null);
        }, 5000);
    }, []);

    const handleUndo = () => {
        if (toast?.onUndo) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            toast.onUndo();
            hideToast();
        }
    };

    return (
        <ToastContext.Provider value={{ showToast, hideToast }}>
            {children}
            {toast && (
                <Animated.View
                    entering={FadeInDown.springify()}
                    exiting={FadeOutDown}
                    style={[styles.toastContainer, { bottom: insets.bottom + 64 }]} // Above bottom tab bar roughly
                >
                    <View style={styles.content}>
                        <ThemedText variant="body" weight="medium" style={{ color: '#000' }}>{toast.message}</ThemedText>
                        {toast.onUndo && (
                            <TouchableOpacity onPress={handleUndo} style={styles.undoBtn}>
                                <ThemedText variant="headline" weight="bold" color={Colors.accent}>Undo</ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                </Animated.View>
            )}
        </ToastContext.Provider>
    );
};

const styles = StyleSheet.create({
    toastContainer: {
        position: 'absolute',
        left: Layout.spacing.lg,
        right: Layout.spacing.lg,
        backgroundColor: '#F2F2F7', // Light toast for contrast
        borderRadius: Layout.radius.lg,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.30,
        shadowRadius: 4.65,
        elevation: 8,
        zIndex: 9999,
    },
    content: {
        padding: Layout.spacing.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    undoBtn: {
        marginLeft: 16,
        paddingHorizontal: 8,
    }
});
