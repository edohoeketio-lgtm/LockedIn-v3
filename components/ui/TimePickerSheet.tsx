import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface TimePickerSheetProps {
    visible: boolean;
    onClose: () => void;
    initialTime: string; // "HH:MM"
    onSave: (time: string) => void;
}

export function TimePickerSheet({ visible, onClose, initialTime, onSave }: TimePickerSheetProps) {
    // Generate time slots (15 min intervals? or just hourly/fine grained?)
    // User needs to set exact times properly. 
    // Let's offer 5-minute intervals. 24h format.

    const timeSlots = useMemo(() => {
        const slots = [];
        for (let h = 5; h < 24; h++) { // Start from 5 AM
            for (let m = 0; m < 60; m += 5) {
                const hour = h.toString().padStart(2, '0');
                const minute = m.toString().padStart(2, '0');
                slots.push(`${hour}:${minute}`);
            }
        }
        return slots;
    }, []);

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <View style={styles.sheet} onStartShouldSetResponder={() => true}>
                    <View style={styles.header}>
                        <ThemedText variant="headline" weight="bold">Set Reminder Time</ThemedText>
                        <Pressable onPress={onClose} style={styles.closeInfo}>
                            <Ionicons name="close-circle" size={24} color={Colors.text.tertiary} />
                        </Pressable>
                    </View>

                    <ScrollView
                        style={styles.content}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                    >
                        {timeSlots.map(time => {
                            const isSelected = time === initialTime;
                            return (
                                <Pressable
                                    key={time}
                                    style={[styles.item, isSelected && styles.itemSelected]}
                                    onPress={() => {
                                        onSave(time);
                                        onClose();
                                    }}
                                >
                                    <ThemedText
                                        variant="body"
                                        weight={isSelected ? 'bold' : 'normal'}
                                        color={isSelected ? Colors.text.primary : Colors.text.secondary}
                                    >
                                        {time}
                                    </ThemedText>
                                    {isSelected && <Ionicons name="checkmark" size={20} color={Colors.accent} />}
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#1C1C1E',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        maxHeight: '70%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.border,
    },
    closeInfo: {
        padding: 4,
    },
    content: {

    },
    item: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#38383A',
    },
    itemSelected: {
        backgroundColor: '#2C2C2E',
    }
});
