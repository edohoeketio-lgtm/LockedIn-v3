import * as LocalAuthentication from 'expo-local-authentication';
import { Alert } from 'react-native';

export async function authenticate(): Promise<boolean> {
    try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (!hasHardware || !isEnrolled) {
            // Fallback for devices without biometrics or if not set up
            // For MVP, we'll just allow access if security isn't available,
            // or you could force a PIN entry if we built that UI.
            // For now, let's treat "no security" as "unlocked".
            return true;
        }

        const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Unlock your Journal',
            fallbackLabel: 'Use Passcode',
        });

        return result.success;
    } catch (e) {
        console.error("Biometric Error", e);
        Alert.alert("Authentication Error", "Could not verify identity.");
        return false;
    }
}
