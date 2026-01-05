
import { ThemedText } from '@/components/ui/ThemedText';
import { TimePickerSheet } from '@/components/ui/TimePickerSheet';
import { Colors } from '@/constants/Colors';
import { SCHEDULE_TEMPLATE } from '@/constants/SeedData';
import { useStorage } from '@/context/StorageContext';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SettingsGroup = ({ children }: { children: React.ReactNode }) => (
    <View style={styles.group}>{children}</View>
);

const SettingsRow = ({ label, time, isEnabled, onToggle, onTimePress }: any) => (
    <View style={styles.item}>
        <View style={styles.itemLeft}>
            <ThemedText variant="body" style={styles.itemLabel}>{label}</ThemedText>
            {/* Small divider dot? No, sticking to clean iOS look */}
        </View>
        <View style={styles.itemRight}>
            <Pressable
                onPress={onTimePress}
                style={[styles.timeButton, !isEnabled && { opacity: 0.5 }]}
                disabled={!isEnabled}
            >
                <ThemedText variant="body" color={Colors.accent}>{time}</ThemedText>
            </Pressable>
            <Switch
                value={isEnabled}
                onValueChange={onToggle}
                trackColor={{ true: Colors.accent, false: Colors.surfaceHighlight }}
                style={{ marginLeft: 12 }}
            />
        </View>
    </View>
);

const SectionHeader = ({ title }: { title: string }) => (
    <ThemedText variant="caption1" style={styles.sectionHeader}>{title.toUpperCase()}</ThemedText>
);

export default function NotificationsScreen() {
    const router = useRouter();
    const { notificationPreferences, toggleNotificationPreference, notificationTimes, updateNotificationTime } = useStorage();

    // Time Picker State
    const [pickerVisible, setPickerVisible] = useState(false);
    const [pickingFor, setPickingFor] = useState<string | null>(null);

    // Grouping
    const dailyBlocks = SCHEDULE_TEMPLATE.filter(b => b.title === 'Strategic Launch' || b.title === 'Daily Debrief');
    const coreBlocks = SCHEDULE_TEMPLATE.filter(b => ['Revenue Focus', 'Relocation Block', 'Workout'].includes(b.title));
    const optionalBlocks = SCHEDULE_TEMPLATE.filter(b => ['Learning Block', 'Calls / Follow-ups', 'Crypto Review (Optional)'].includes(b.title));

    // Master Toggle
    const [masterEnabled, setMasterEnabled] = useState(true); // Ideally persisted too, but can default true for MVP

    const handleToggle = async (title: string) => {
        await toggleNotificationPreference(title);
    };

    const openTimePicker = (title: string) => {
        setPickingFor(title);
        setPickerVisible(true);
    };

    const saveTime = async (time: string) => {
        if (pickingFor) {
            await updateNotificationTime(pickingFor, time);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="chevron-back" size={24} color={Colors.accent} />
                    <ThemedText variant="body" color={Colors.accent}>Settings</ThemedText>
                </Pressable>
                <ThemedText variant="headline" weight="bold" style={{ marginLeft: -60 }}>Notifications</ThemedText>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                <SettingsGroup>
                    <View style={styles.item}>
                        <ThemedText variant="body" style={styles.itemLabel}>Enable Reminders</ThemedText>
                        <Switch
                            value={masterEnabled}
                            onValueChange={(v) => {
                                setMasterEnabled(v);
                                if (!v) {
                                    Notifications.cancelAllScheduledNotificationsAsync();
                                } else {
                                    // Trigger re-schedule?
                                    // Actually the individual toggles define the schedule.
                                    // We'd ideally re-run the whole scheduler.
                                }
                            }}
                            trackColor={{ true: Colors.accent, false: Colors.surfaceHighlight }}
                        />
                    </View>
                </SettingsGroup>

                <ThemedText variant="caption1" style={styles.sectionFooter}>
                    Master switch for all routine reminders.
                </ThemedText>

                {masterEnabled && (
                    <>
                        <SectionHeader title="Daily Routine" />
                        <SettingsGroup>
                            {dailyBlocks.map((block, index) => (
                                <SettingsRow
                                    key={block.title}
                                    label={block.title.replace(' (Optional)', '')}
                                    time={notificationTimes[block.title] || block.startTime}
                                    isEnabled={notificationPreferences[block.title]}
                                    onToggle={() => handleToggle(block.title)}
                                    onTimePress={() => openTimePicker(block.title)}
                                />
                            ))}
                        </SettingsGroup>

                        <SectionHeader title="Core Blocks" />
                        <SettingsGroup>
                            {coreBlocks.map(block => (
                                <SettingsRow
                                    key={block.title}
                                    label={block.title}
                                    time={notificationTimes[block.title] || block.startTime}
                                    isEnabled={notificationPreferences[block.title]}
                                    onToggle={() => handleToggle(block.title)}
                                    onTimePress={() => openTimePicker(block.title)}
                                />
                            ))}
                        </SettingsGroup>

                        <SectionHeader title="Optional Blocks" />
                        <SettingsGroup>
                            {optionalBlocks.map(block => (
                                <SettingsRow
                                    key={block.title}
                                    label={block.title.replace(' (Optional)', '')}
                                    time={notificationTimes[block.title] || block.startTime}
                                    isEnabled={notificationPreferences[block.title]}
                                    onToggle={() => handleToggle(block.title)}
                                    onTimePress={() => openTimePicker(block.title)}
                                />
                            ))}
                        </SettingsGroup>
                        <ThemedText variant="caption1" style={styles.sectionFooter}>
                            Only weekdays (Mon-Fri).
                        </ThemedText>
                    </>
                )}

            </ScrollView>

            <TimePickerSheet
                visible={pickerVisible}
                onClose={() => setPickerVisible(false)}
                initialTime={pickingFor ? (notificationTimes[pickingFor] || '09:00') : '09:00'}
                onSave={saveTime}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    content: {
        paddingBottom: 40,
        paddingTop: 12,
    },
    sectionHeader: {
        fontSize: 13,
        color: '#8E8E93',
        marginLeft: 32,
        marginBottom: 8,
        marginTop: 24,
        fontWeight: '600',
    },
    sectionFooter: {
        fontSize: 13,
        color: '#8E8E93',
        marginLeft: 32,
        marginRight: 20,
        marginTop: 8,
    },
    group: {
        backgroundColor: '#1C1C1E',
        borderRadius: 12,
        marginHorizontal: 16,
        overflow: 'hidden',
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#38383A',
        minHeight: 48,
        backgroundColor: '#1C1C1E',
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    itemLabel: {
        fontSize: 17,
        color: '#FFFFFF',
    },
    itemRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    timeButton: {
        backgroundColor: '#2C2C2E',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
    }
});
