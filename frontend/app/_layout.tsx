import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";

import { useIconFonts } from "@/src/hooks/use-icon-fonts";
import { WelcomeProvider } from "@/src/contexts/WelcomeContext";
import { initDatabase } from "@/src/services/database";

// Keep the native splash visible from cold start until icon fonts register.
// Required because @expo/vector-icons' componentDidMount fallback fires
// Font.loadAsync against a broken vendor path if any <Icon> mounts before
// the family is registered — which throws on Android Expo Go.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useIconFonts();
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    // Initialize SQLite database
    const initDb = async () => {
      try {
        await initDatabase();
        setDbReady(true);
      } catch (err) {
        console.error('Failed to initialize database:', err);
        setDbReady(true); // Continue anyway
      }
    };
    initDb();
  }, []);

  useEffect(() => {
    if ((loaded || error) && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error, dbReady]);

  // If the CDN is unreachable we fall through on error rather than wedging
  // the app — icons will tofu, but the app still boots.
  if ((!loaded && !error) || !dbReady) return null;

  return (
    <WelcomeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="new-store-visit" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="store-visit/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="add-expense-modal" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="odo-end/[visitId]/[expenseId]" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack>
    </WelcomeProvider>
  );
}
