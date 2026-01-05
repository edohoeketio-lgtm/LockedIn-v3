import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { GeminiModelInfo } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScalePressable } from './ScalePressable';
import { ThemedText } from './ThemedText';

interface ModelPickerProps {
    visible: boolean;
    onClose: () => void;
    models: GeminiModelInfo[];
    selectedModel: string;
    onSelect: (model: string) => void;
    onRefresh: () => void;
    isRefreshing: boolean;
}

export function ModelPickerSheet({ visible, onClose, models, selectedModel, onSelect, onRefresh, isRefreshing }: ModelPickerProps) {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable onPress={(e) => e.stopPropagation()} style={styles.sheet}>
                    <View style={styles.handle} />

                    <View style={styles.header}>
                        <ThemedText variant="title3" weight="bold">Select Model</ThemedText>
                        <ScalePressable onPress={onRefresh} style={styles.refreshBtn} disabled={isRefreshing}>
                            <Ionicons name={isRefreshing ? "hourglass" : "refresh"} size={20} color={Colors.accent} />
                        </ScalePressable>
                    </View>

                    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                        {models.length === 0 ? (
                            <View style={{ padding: 20, alignItems: 'center' }}>
                                <ThemedText variant="body" color={Colors.text.tertiary}>No models found. Try refreshing.</ThemedText>
                            </View>
                        ) : (
                            models.map((model) => {
                                const isSelected = selectedModel === model.name;
                                const isFlash = model.name.includes("flash");

                                return (
                                    <ScalePressable
                                        key={model.name}
                                        onPress={() => {
                                            onSelect(model.name);
                                            onClose();
                                        }}
                                        style={[styles.item, isSelected && styles.selectedItem]}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                <ThemedText variant="body" weight="medium" color={isSelected ? Colors.accent : Colors.text.primary}>
                                                    {model.displayName || model.name.replace('models/', '')}
                                                </ThemedText>
                                                {isFlash && (
                                                    <View style={styles.badge}>
                                                        <ThemedText style={{ fontSize: 10, fontWeight: 'bold', color: Colors.surface }}>FAST</ThemedText>
                                                    </View>
                                                )}
                                            </View>
                                            <ThemedText variant="caption1" color={Colors.text.tertiary} style={{ marginTop: 2 }}>
                                                {model.name}
                                            </ThemedText>
                                        </View>
                                        {isSelected && <Ionicons name="checkmark" size={20} color={Colors.accent} />}
                                    </ScalePressable>
                                );
                            })
                        )}
                    </ScrollView>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: Colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '60%',
        padding: Layout.spacing.lg,
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    refreshBtn: {
        padding: 8,
        backgroundColor: Colors.surfaceHighlight,
        borderRadius: 8,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 12,
        marginBottom: 8,
    },
    selectedItem: {
        backgroundColor: Colors.surfaceHighlight,
    },
    badge: {
        backgroundColor: Colors.accent,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    }
});
