import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/lib/theme";

export function Avatar({
  emoji,
  color = colors.primary,
  size = 40,
  ring,
}: {
  emoji: string;
  color?: string;
  size?: number;
  ring?: boolean;
}) {
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: `${color}22`,
          borderWidth: ring ? 2 : 0,
          borderColor: color,
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
});
