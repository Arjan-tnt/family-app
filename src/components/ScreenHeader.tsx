import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, spacing } from "@/lib/theme";

export function ScreenHeader({
  title,
  subtitle,
  right,
  showSettings,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  showSettings?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
      {showSettings ? (
        <Pressable
          onPress={() => router.push("/settings")}
          hitSlop={10}
          style={styles.settings}
        >
          <Text style={{ fontSize: 22 }}>⚙️</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: font.h1, fontWeight: "900", color: colors.text },
  subtitle: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  settings: { padding: spacing.xs },
});
