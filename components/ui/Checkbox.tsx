import { Colors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from './ThemedText';

interface CheckboxProps {
    label: string;
    checked: boolean;
    onPress: () => void;
    disabled?: boolean;
}

export function Checkbox({ label, checked, onPress, disabled }: CheckboxProps) {
    const handlePress = () => {
        if (disabled) return;
        Haptics.selectionAsync();
        onPress();
    };

    return (
        <Pressable onPress={handlePress} style={[styles.container, disabled && styles.disabled]}>
            <View style={[styles.box, checked && styles.checked]}>
                {checked && <Ionicons name="checkmark" size={16} color="#000" />}
            </View>
            <ThemedText variant="body" style={styles.label}>{label}</ThemedText>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    box: {
        width: 24,
        height: 24,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: Colors.border,
        marginRight: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surface,
    },
    checked: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    label: {
        flex: 1,
    },
    disabled: {
        opacity: 0.6,
    },
});
