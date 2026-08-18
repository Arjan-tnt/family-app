import React from "react";
import { ActivityIndicator, View } from "react-native";

import { colors } from "@/lib/theme";

/**
 * Landings-/splashroute. De redirect-logica in app/_layout.tsx stuurt de
 * gebruiker meteen door naar auth, onboarding of de tabs.
 */
export default function Index() {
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
