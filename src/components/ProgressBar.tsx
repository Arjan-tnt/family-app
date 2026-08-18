import React from "react";
import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/lib/theme";

export function ProgressBar({
  value,
  color = colors.primary,
  height = 10,
}: {
  value: number; // 0..1
  color?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${pct}%`,
          height: "100%",
          backgroundColor: color,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    backgroundColor: colors.border,
    overflow: "hidden",
  },
});
