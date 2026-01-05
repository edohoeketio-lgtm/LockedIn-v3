import { Colors } from '@/constants/Colors';
import { useStorage } from '@/context/StorageContext';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from './ThemedText';

export const DebugPanel = () => {
    const {
        devMode,
        currentDay,
        aiConfig,
        clearStorage,
        loadDay,
        updateAiConfig
    } = useStorage();
    const [visible, setVisible] = React.useState(false);

    if (!devMode) return null;

    if (!visible) {
        return (
            <TouchableOpacity
                style={styles.trigger}
                onPress={() => setVisible(true)}
            >
                <Ionicons name="bug" size={24} color={Colors.accent} />
            </TouchableOpacity>
        );
    }

    const cooldownActive = aiConfig.cooldownUntil && aiConfig.cooldownUntil > Date.now();
    const callsUsed = currentDay ? (aiConfig.dailyCalls[currentDay.date] || 0) : 0;

    return (
        <Modal transparent animationType="slide" visible={visible}>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <ThemedText variant="headline" weight="bold">QA Debug Mode</ThemedText>
                        <TouchableOpacity onPress={() => setVisible(false)}>
                            <Ionicons name="close-circle" size={28} color="#8E8E93" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content}>
                        {/* State Inspector */}
                        <DebugSection title="State Inspector">
                            <DebugRow label="Date Key" value={currentDay?.date || 'N/A'} />
                            <DebugRow label="Progress (Total)" value={currentDay?.progress.total.toFixed(2)} />
                            <DebugRow label="Progress (Core)" value={currentDay?.progress.core.toFixed(2)} />
                        </DebugSection>

                        {/* AI State */}
                        <DebugSection title="Gemini AI">
                            <DebugRow label="Mode" value={aiConfig.mode} />
                            <DebugRow label="Resolved Model" value={aiConfig.resolvedModel || 'None'} />
                            <DebugRow label="Calls Today" value={callsUsed.toString()} />
                            <DebugRow
                                label="Cooldown"
                                value={cooldownActive ? `Active (${((aiConfig.cooldownUntil! - Date.now()) / 1000).toFixed(0)}s)` : 'Inactive'}
                                color={cooldownActive ? Colors.danger : undefined}
                            />
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={() => updateAiConfig({ cooldownUntil: Date.now() + 60000 })}
                            >
                                <ThemedText weight="semibold">Simulate 429 (60s)</ThemedText>
                            </TouchableOpacity>
                        </DebugSection>

                        {/* Actions */}
                        <DebugSection title="Actions">
                            <TouchableOpacity
                                style={[styles.actionButton, { backgroundColor: Colors.danger }]}
                                onPress={() => clearStorage()}
                            >
                                <ThemedText weight="semibold" color="#000">⚠️ Clear Storage</ThemedText>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={() => {
                                    // Simulate rollover by loading "tomorrow"
                                    const tomorrow = new Date();
                                    tomorrow.setDate(tomorrow.getDate() + 1);
                                    loadDay(tomorrow.toISOString().split('T')[0]);
                                }}
                            >
                                <ThemedText weight="semibold">Simulate Rollover Cost</ThemedText>
                            </TouchableOpacity>
                        </DebugSection>

                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const DebugSection = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <View style={styles.section}>
        <ThemedText variant="caption1" color="#8E8E93" style={styles.sectionTitle}>{title.toUpperCase()}</ThemedText>
        {children}
    </View>
);

const DebugRow = ({ label, value, color }: { label: string, value?: string, color?: string }) => (
    <View style={styles.row}>
        <ThemedText variant="caption1" color="#C7C7CC">{label}</ThemedText>
        <ThemedText variant="caption1" color={color || "#FFFFFF"} style={{ fontFamily: 'Menlo' }}>{value || '-'}</ThemedText>
    </View>
);

const styles = StyleSheet.create({
    trigger: {
        position: 'absolute',
        bottom: 100,
        right: 20,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#1C1C1E',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#3A3A3C',
        zIndex: 9999,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'flex-end',
    },
    container: {
        height: '60%',
        backgroundColor: '#1C1C1E',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    content: {
        flex: 1,
    },
    section: {
        marginBottom: 24,
        backgroundColor: '#2C2C2E',
        padding: 12,
        borderRadius: 12,
    },
    sectionTitle: {
        marginBottom: 8,
        marginLeft: 4,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 4,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#3A3A3C',
    },
    actionButton: {
        backgroundColor: '#3A3A3C',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 8,
    }
});
