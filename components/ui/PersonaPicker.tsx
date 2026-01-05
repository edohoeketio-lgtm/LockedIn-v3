import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Slider from '@react-native-community/slider';
import { ThemedText } from '@/components/ui/ThemedText';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from 'react-native';
import { PERSONA_DEFINITIONS } from '@/utils/personas';
import { PersonaId } from '@/types';

interface PersonaPickerProps {
    selectedPersona: PersonaId;
    intensity: number;
    onSelectPersona: (id: PersonaId) => void;
    onIntensityChange: (val: number) => void;
}

export function PersonaPicker({
    selectedPersona,
    intensity,
    onSelectPersona,
    onIntensityChange
}: PersonaPickerProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    return (
        <View style={styles.container}>
            <View style={styles.grid}>
                {Object.values(PERSONA_DEFINITIONS).map((def) => {
                    const isSelected = selectedPersona === def.id;
                    return (
                        <TouchableOpacity
                            key={def.id}
                            style={[
                                styles.card,
                                isDark ? styles.cardDark : styles.cardLight,
                                isSelected && { borderColor: Colors.accent, borderWidth: 2 }
                            ]}
                            onPress={() => onSelectPersona(def.id)}
                            activeOpacity={0.7}
                        >
                            <ThemedText variant="defaultSemiBold" style={[isSelected && { color: Colors.accent }]}>
                                {def.name}
                            </ThemedText>
                            <ThemedText variant="caption" style={{ marginTop: 4, opacity: 0.7 }}>
                                {def.vibe}
                            </ThemedText>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <View style={styles.intensityContainer}>
                <View style={styles.intensityHeader}>
                    <ThemedText variant="defaultSemiBold">Intensity: {intensity}%</ThemedText>
                    <ThemedText variant="caption" style={{ opacity: 0.6 }}>
                        {intensity < 30 ? "Mild" : intensity < 70 ? "Balanced" : "Savage"}
                    </ThemedText>
                </View>
                <Slider
                    style={{ width: '100%', height: 40 }}
                    minimumValue={0}
                    maximumValue={100}
                    step={1}
                    value={intensity}
                    onSlidingComplete={onIntensityChange}
                    minimumTrackTintColor={Colors.accent}
                    maximumTrackTintColor={isDark ? '#333' : '#ccc'}
                    thumbTintColor={Colors.accent}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 16,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    card: {
        width: '48%',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    cardDark: {
        backgroundColor: '#1c1c1e',
    },
    cardLight: {
        backgroundColor: '#f2f2f7',
    },
    intensityContainer: {
        marginTop: 8,
        padding: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(120,120,128,0.1)',
    },
    intensityHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    }
});
