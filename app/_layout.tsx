import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DebugPanel } from '@/components/ui/DebugPanel';
import { Colors } from '@/constants/Colors';
import { StorageProvider } from '@/context/StorageContext';
import { ToastProvider } from '@/context/ToastContext';
import { registerForPushNotificationsAsync } from '@/utils/notifications';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  console.log('[DEBUG-LOOP] RootLayout MOUNT - STABLE SDK 52');
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) {
      console.error("Font load error", error);
      // Force hide on error
      SplashScreen.hideAsync();
    }
  }, [error]);

  useEffect(() => {
    if (loaded) {
      registerForPushNotificationsAsync().catch(e => console.error("Push reg failed", e));

      const timeout = setTimeout(() => {
        SplashScreen.hideAsync();
      }, 500); // Reduce visual delay

      return () => clearTimeout(timeout);
    }
  }, [loaded]);

  // Safety valve: Hide splash after 5s no matter what
  useEffect(() => {
    const safety = setTimeout(() => {
      console.log("Forcing splash hide after timeout");
      SplashScreen.hideAsync();
    }, 5000);
    return () => clearTimeout(safety);
  }, []);

  if (!loaded) {
    return null;
  }

  // Define Custom Dark Theme matching our colors
  const AppTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: Colors.background,
      card: Colors.surface,
      text: Colors.text.primary,
      border: Colors.border,
      primary: Colors.accent,
    }
  };

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider value={AppTheme}>
          <ToastProvider>
            <StorageProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: Colors.background },
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="modal/[id]" options={{ presentation: 'modal', headerShown: false }} />
              </Stack>
              <DebugPanel />
              <StatusBar style="light" />
            </StorageProvider>
          </ToastProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
