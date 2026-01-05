import { Redirect } from 'expo-router';

export default function Index() {
    // In a real app we might check if onboarding is done here.
    // For this MVP, we route directly to Home (Tabs).
    return <Redirect href="/(tabs)/home" />;
}
