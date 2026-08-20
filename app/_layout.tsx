import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { colors } from "@/lib/theme";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";

/**
 * Stuurt de gebruiker naar het juiste deel van de app op basis van de status:
 *   geen sessie          -> (auth)
 *   sessie, geen gezin    -> (onboarding)
 *   sessie + gezin        -> (tabs)
 */
function useAuthRedirect() {
  const { session, profile, household, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navState = useRootNavigationState();

  useEffect(() => {
    if (loading) return;
    // Wacht tot de navigatie klaar is; anders "REPLACE not handled by navigator".
    if (!navState?.key) return;

    const group = segments[0];
    const inAuth = group === "(auth)";
    const inOnboarding = group === "(onboarding)";

    if (!session) {
      if (!inAuth) router.replace("/(auth)/sign-in");
      return;
    }

    // Ingelogd maar nog geen huishouden gekoppeld
    if (!profile?.household_id || !household) {
      if (!inOnboarding) router.replace("/(onboarding)/household");
      return;
    }

    // Volledig ingelogd: uit auth/onboarding weg naar de tabs
    if (inAuth || inOnboarding) {
      router.replace("/(tabs)");
    }
  }, [session, profile, household, loading, segments, router, navState?.key]);
}

function RootNavigator() {
  const { loading } = useAuth();
  useAuthRedirect();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="new-task"
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen
        name="settings"
        options={{ presentation: "modal", headerShown: false }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
