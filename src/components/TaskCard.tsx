import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { colors, font, kindMeta, radius, spacing } from "@/lib/theme";
import type { TaskWithState } from "@/hooks/useTasks";
import type { Profile } from "@/types/database";

export function TaskCard({
  task,
  members,
  onToggle,
  onLongPress,
}: {
  task: TaskWithState;
  members: Profile[];
  onToggle: () => void;
  onLongPress?: () => void;
}) {
  const meta = kindMeta[task.kind] ?? kindMeta.daily;
  const assignee = task.default_assignee_id
    ? members.find((m) => m.id === task.default_assignee_id)
    : null;

  // Wie heeft 'm vandaag afgetikt?
  const doers = task.todayCompletions
    .map((c) => members.find((m) => m.id === c.completed_by))
    .filter(Boolean) as Profile[];

  const active = task.doneByMe;

  return (
    <Pressable
      onPress={onToggle}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: active ? colors.success : colors.border,
          backgroundColor: active ? "#F0FDF4" : colors.card,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.checkbox,
          {
            borderColor: active ? colors.success : colors.border,
            backgroundColor: active ? colors.success : "transparent",
          },
        ]}
      >
        {active ? <Text style={styles.check}>✓</Text> : null}
      </View>

      <View style={styles.body}>
        <Text
          style={[
            styles.title,
            active && { textDecorationLine: "line-through", color: colors.textMuted },
          ]}
          numberOfLines={2}
        >
          {task.title}
        </Text>

        <View style={styles.metaRow}>
          <View style={[styles.tag, { backgroundColor: `${meta.color}22` }]}>
            <Text style={[styles.tagText, { color: meta.color }]}>
              {meta.emoji} {meta.label}
            </Text>
          </View>
          <View style={[styles.tag, { backgroundColor: `${colors.accent}22` }]}>
            <Text style={[styles.tagText, { color: colors.accent }]}>
              +{task.points} pt
            </Text>
          </View>
          {assignee ? (
            <Text style={styles.assignee}>voor {assignee.display_name}</Text>
          ) : null}
        </View>

        {task.notes ? (
          <Text style={styles.notes} numberOfLines={2}>
            {task.notes}
          </Text>
        ) : null}
      </View>

      {doers.length > 0 ? (
        <View style={styles.doers}>
          {doers.slice(0, 3).map((d) => (
            <View key={d.id} style={styles.doerAvatar}>
              <Avatar emoji={d.avatar_emoji} color={d.color} size={26} />
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  check: { color: "#fff", fontWeight: "900", fontSize: 16 },
  body: { flex: 1, gap: 6 },
  title: { fontSize: font.body, fontWeight: "700", color: colors.text },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  tag: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  tagText: { fontSize: font.tiny, fontWeight: "700" },
  assignee: { fontSize: font.tiny, color: colors.textMuted },
  notes: { fontSize: font.small, color: colors.textMuted },
  doers: { flexDirection: "row" },
  doerAvatar: { marginLeft: -8 },
});
