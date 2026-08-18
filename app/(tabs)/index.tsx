import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProgressBar } from "@/components/ProgressBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TaskCard } from "@/components/TaskCard";
import { Card, EmptyState, SectionTitle } from "@/components/ui";
import { useMembers } from "@/hooks/useMembers";
import { useTasks } from "@/hooks/useTasks";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "Goedenacht";
  if (h < 12) return "Goedemorgen";
  if (h < 18) return "Goedemiddag";
  return "Goedenavond";
}

export default function TodayScreen() {
  const router = useRouter();
  const { profile, household } = useAuth();
  const { members } = useMembers(household?.id);
  const { dailyTasks, loading, complete, uncomplete, archiveTask, reload } =
    useTasks(household?.id, profile?.id);

  const doneCount = dailyTasks.filter((t) => t.doneToday).length;
  const total = dailyTasks.length;
  const progress = total > 0 ? doneCount / total : 0;

  const myPointsToday = useMemo(
    () =>
      dailyTasks
        .filter((t) => t.doneByMe)
        .reduce((sum, t) => sum + t.points, 0),
    [dailyTasks],
  );

  const onLongPress = (taskId: string, title: string) => {
    Alert.alert(title, "Wat wil je doen?", [
      { text: "Annuleren", style: "cancel" },
      {
        text: "Taak archiveren",
        style: "destructive",
        onPress: () => archiveTask(taskId),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        title="Vandaag"
        subtitle={`${greeting()}, ${profile?.display_name ?? ""}`}
        showSettings
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />
        }
      >
        <Card style={styles.summary}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryLabel}>Vandaag afgerond</Text>
              <Text style={styles.summaryBig}>
                {doneCount}
                <Text style={styles.summaryTotal}> / {total}</Text>
              </Text>
            </View>
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsBadgeNum}>+{myPointsToday}</Text>
              <Text style={styles.pointsBadgeLabel}>jouw punten</Text>
            </View>
          </View>
          <ProgressBar value={progress} />
          <Text style={styles.summaryHint}>
            {progress >= 1 && total > 0
              ? "Alles gedaan voor vandaag! 🎉"
              : "Tik een taak aan zodra je 'm hebt gedaan."}
          </Text>
        </Card>

        <View style={styles.sectionRow}>
          <SectionTitle>Klusjes van vandaag</SectionTitle>
          <Pressable onPress={() => router.push("/new-task")} hitSlop={8}>
            <Text style={styles.addLink}>+ Nieuw</Text>
          </Pressable>
        </View>

        {total === 0 && !loading ? (
          <EmptyState
            emoji="🧺"
            title="Nog geen klusjes"
            subtitle="Voeg je eerste dagelijkse taak toe, zoals 'vaatwasser inruimen' of 'tafel dekken'."
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {dailyTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                members={members}
                onToggle={() =>
                  task.doneByMe ? uncomplete(task) : complete(task)
                }
                onLongPress={() => onLongPress(task.id, task.title)}
              />
            ))}
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      <Pressable style={styles.fab} onPress={() => router.push("/new-task")}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  summary: { gap: spacing.md },
  summaryTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { fontSize: font.small, color: colors.textMuted, fontWeight: "600" },
  summaryBig: { fontSize: 40, fontWeight: "900", color: colors.text },
  summaryTotal: { fontSize: font.h2, color: colors.textFaint, fontWeight: "700" },
  pointsBadge: {
    backgroundColor: `${colors.accent}22`,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  pointsBadgeNum: { fontSize: font.h2, fontWeight: "900", color: colors.accent },
  pointsBadgeLabel: { fontSize: font.tiny, color: colors.accent, fontWeight: "600" },
  summaryHint: { fontSize: font.small, color: colors.textMuted },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  addLink: { color: colors.primary, fontWeight: "800", fontSize: font.small },
  fab: {
    position: "absolute",
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  fabText: { color: "#fff", fontSize: 30, fontWeight: "300", marginTop: -2 },
});
