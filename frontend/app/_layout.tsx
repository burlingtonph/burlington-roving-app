import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { useIconFonts } from "@/src/hooks/use-icon-fonts";
import { WelcomeProvider } from "@/src/contexts/WelcomeContext";

// Keep the native splash visible from cold start until icon fonts register.
// Required because @expo/vector-icons' componentDidMount fallback fires
// Font.loadAsync against a broken vendor path if any <Icon> mounts before
// the family is registered — which throws on Android Expo Go.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useIconFonts();

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  // If the CDN is unreachable we fall through on error rather than wedging
  // the app — icons will tofu, but the app still boots.
  if (!loaded && !error) return null;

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
