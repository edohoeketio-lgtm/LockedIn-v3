import { Colors } from '@/constants/Colors';
import { DayRecord } from '@/types';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { buildNotificationBody } from './hardSavageNotifications';

// 1. Configure Handler (How notifications behave when app is open)
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

// 2. Request Permissions
export async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.log('Permission not granted for notifications');
        return;
    }

    return true;
}

// 3. Schedule Daily Notifications
export async function scheduleDailyNotifications(day: DayRecord, preferences?: Record<string, boolean>, times?: Record<string, string>) {
    // Cancel all existing to avoid duplicates/stale reminders
    await Notifications.cancelAllScheduledNotificationsAsync();

    const now = new Date();

    for (const block of day.blocks) {
        // Skip Optional if implied, but prompt lists optional blocks too. 
        // We will trust the preferences.
        const isEnabled = preferences ? preferences[block.title] : true;

        if (preferences && !isEnabled) {
            continue;
        }

        // 1. Weekday Only Check
        const dayOfWeek = now.getDay(); // 0 = Sun, 6 = Sat
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            console.log("Skipping notification (Weekend)");
            continue;
        }

        // Determine Trigger Time
        let timeStr = block.startTime;
        if (times && times[block.title]) {
            timeStr = times[block.title];
        }

        let [hours, minutes] = timeStr.split(':').map(Number);

        // 2. QUIET HOURS Shifting (e.g. 22:00 - 08:00)
        if (preferences && preferences['Quiet Hours']) {
            if (hours < 8) {
                hours = 8;
                minutes = 0;
            }
        }

        const triggerDate = new Date();
        triggerDate.setHours(hours, minutes, 0, 0);

        if (triggerDate <= now) continue;

        // Deterministic ID for text selection (Title + Time) keeps the message stable for the same slot
        const stableId = `${block.title}-${hours}:${minutes}`;
        const timeFormatted = `${hours}:${minutes.toString().padStart(2, '0')}`;

        const bodyText = buildNotificationBody(stableId, block.title, timeFormatted);

        await Notifications.scheduleNotificationAsync({
            content: {
                title: `${block.title}`,
                body: bodyText,
                sound: true,
                color: Colors.accent,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
                hour: hours,
                minute: minutes,
                repeats: false,
            },
        });
    }

    console.log(`Scheduled notifications for ${day.blocks.length} blocks checked.`);
}
