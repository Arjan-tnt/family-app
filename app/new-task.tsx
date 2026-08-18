import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui";
import { useMembers } from "@/hooks/useMembers";
import { useTasks } from "@/hooks/useTasks";
import { allWeekdays } from "@/lib/date";
import { colors, font, kindMeta, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import type { TaskKind } from "@/types/database";

const POINT_OPTIONS = [5, 10, 15, 20, 30];

export default function NewTaskModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string }>();
  const { profile, household } = useAuth();
  const { members } = useMembers(household?.id);
  const { createTask } = useTasks(household?.id, profile?.id);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [kind, setKind] = useState<TaskKind>(
    (params.kind as TaskKind) ?? "daily",
  );
  const [points, setPoints] = useState(10);
  const [days, setDays] = useState<number[]>([]);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (idx: number) => {
    setDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx],
    );
  };

  const save = async () => {
    setError(null);
    if (!title.trim()) {
      setError("Geef de taak een titel.");
      return;
    }
    setSaving(true);
    try {
      await createTask({
        title: title.trim(),
        notes: notes.trim() || undefined,
        kind,
        points,
        schedule_days: kind === "oneoff" ? [] : days,
        default_assignee_id: assignee,
      });
      router.back();
    } catch (e: any) {
      setError(e.message ?? "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.cancel}>Annuleren</Text>
        </Pressable>
        <Text style={styles.topTitle}>Nieuwe taak</Text>
        <View style={{ width: 70 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Titel</Text>
          <TextInput
            style={styles.input}
            placeholder="Bijv. Vaatwasser inruimen"
            placeholderTextColor={colors.textFaint}
            value={title}
            onChangeText={setTitle}
            autoFocus
          />

          <Text style={styles.label}>Soort</Text>
          <View style={styles.kindRow}>
            {(Object.keys(kindMeta) as TaskKind[]).map((k) => {
              const meta = kindMeta[k];
              const active = kind === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setKind(k)}
                  style={[
                    styles.kindChip,
                    {
                      borderColor: active ? meta.color : colors.border,
                      backgroundColor: active ? `${meta.color}18` : colors.card,
                    },
                  ]}
                >
                  <Text style={styles.kindEmoji}>{meta.emoji}</Text>
                  <Text
                    style={[
                      styles.kindLabel,
                      { color: active ? meta.color : colors.textMuted },
                    ]}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.hint}>
            {kind === "habit"
              ? "🌱 Gewoonte: een structurele verbetering waar je dagelijks een paar minuten aan werkt."
              : kind === "oneoff"
                ? "📌 Eenmalig: een losse klus die maar één keer hoeft."
                : "🔁 Dagelijks: een terugkerende klus voor (bepaalde) dagen."}
          </Text>

          <Text style={styles.label}>Punten</Text>
          <View style={styles.pointsRow}>
            {POINT_OPTIONS.map((p) => (
              <Pressable
                key={p}
                onPress={() => setPoints(p)}
                style={[
                  styles.pointChip,
                  {
                    borderColor: points === p ? colors.accent : colors.border,
                    backgroundColor: points === p ? `${colors.accent}18` : colors.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pointText,
                    { color: points === p ? colors.accent : colors.textMuted },
                  ]}
                >
                  {p}
                </Text>
              </Pressable>
            ))}
          </View>

          {kind !== "oneoff" ? (
            <>
              <Text style={styles.label}>Op welke dagen?</Text>
              <Text style={styles.hint}>Niets selecteren = elke dag.</Text>
              <View style={styles.daysRow}>
                {allWeekdays().map(({ idx, label }) => {
                  const active = days.includes(idx);
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => toggleDay(idx)}
                      style={[
                        styles.dayChip,
                        {
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? colors.primary : colors.card,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          { color: active ? "#fff" : colors.textMuted },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          <Text style={styles.label}>Toewijzen aan (optioneel)</Text>
          <View style={styles.assigneeRow}>
            <Pressable
              onPress={() => setAssignee(null)}
              style={[
                styles.assigneeChip,
                {
                  borderColor: assignee === null ? colors.primary : colors.border,
                  backgroundColor: assignee === null ? `${colors.primary}18` : colors.card,
                },
              ]}
            >
              <Text style={styles.assigneeEmoji}>👪</Text>
              <Text style={styles.assigneeName}>Iedereen</Text>
            </Pressable>
            {members.map((m) => {
              const active = assignee === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setAssignee(m.id)}
                  style={[
                    styles.assigneeChip,
                    {
                      borderColor: active ? m.color : colors.border,
                      backgroundColor: active ? `${m.color}18` : colors.card,
                    },
                  ]}
                >
                  <Avatar emoji={m.avatar_emoji} color={m.color} size={22} />
                  <Text style={styles.assigneeName}>{m.display_name}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Notitie (optioneel)</Text>
          <TextInput
            style={[styles.input, { height: 80, textAlignVertical: "top" }]}
            placeholder="Extra uitleg..."
            placeholderTextColor={colors.textFaint}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={{ height: spacing.md }} />
          <Button title="Taak toevoegen" onPress={save} loading={saving} />
          <View style={{ height: spacing.xxl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cancel: { color: colors.textMuted, fontSize: font.body, width: 70 },
  topTitle: { fontSize: font.h3, fontWeight: "800", color: colors.text },
  content: { padding: spacing.lg, gap: spacing.sm },
  label: { fontSize: font.small, fontWeight: "800", color: colors.text, marginTop: spacing.md },
  hint: { fontSize: font.tiny, color: colors.textMuted },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.text,
  },
  kindRow: { flexDirection: "row", gap: spacing.sm },
  kindChip: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  kindEmoji: { fontSize: 22 },
  kindLabel: { fontSize: font.tiny, fontWeight: "800" },
  pointsRow: { flexDirection: "row", gap: spacing.sm },
  pointChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  pointText: { fontSize: font.body, fontWeight: "800" },
  daysRow: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
  dayChip: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: { fontSize: font.tiny, fontWeight: "800" },
  assigneeRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  assigneeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  assigneeEmoji: { fontSize: 18 },
  assigneeName: { fontSize: font.small, fontWeight: "700", color: colors.text },
  error: { color: colors.danger, fontSize: font.small, marginTop: spacing.sm },
});
