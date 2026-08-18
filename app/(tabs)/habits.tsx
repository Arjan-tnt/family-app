import { useRouter } from "expo-router";
import React from "react";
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

import { ScreenHeader } from "@/components/ScreenHeader";
import { TaskCard } from "@/components/TaskCard";
import { Card, EmptyState, SectionTitle } from "@/components/ui";
import { useDashboard } from "@/hooks/useDashboard";
import { useMembers } from "@/hooks/useMembers";
import { useTasks } from "@/hooks/useTasks";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export default function HabitsScreen() {
  const router = useRouter();
  const { profile, household } = useAuth();
  const { members } = useMembers(household?.id);
  const { habitTasks, loading, complete, uncomplete, archiveTask, reload } =
    useTasks(household?.id, profile?.id);
  const { members: board } = useDashboard(household?.id);

  const myStreak =
    board.find((m) => m.profile_id === profile?.id)?.current_streak ?? 0;

  const onLongPress = (taskId: string, title: string) => {
    Alert.alert(title, "Wat wil je doen?", [
      { text: "Annuleren", style: "cancel" },
      { text: "Archiveren", style: "destructive", onPress: () => archiveTask(taskId) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title="Gewoontes" subtitle="Elke dag 2 minuten = blijvende verbetering" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />
        }
      >
        <Card style={styles.streakCard}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.streakNum}>
              {myStreak} {myStreak === 1 ? "dag" : "dagen"} op rij
            </Text>
            <Text style={styles.streakHint}>
              {myStreak === 0
                ? "Start vandaag je reeks: tik één gewoonte aan."
                : "Mooi bezig! Houd je reeks vast door vandaag weer iets te doen."}
            </Text>
          </View>
        </Card>

        <Card style={styles.explainer}>
          <Text style={styles.explainerTitle}>💡 Hoe werkt het?</Text>
          <Text style={styles.explainerText}>
            Grote klussen (zolder opruimen, garage sorteren) doe je nooit in één
            keer. Zet ze hier als gewoonte en besteed er dagelijks een paar
            minuten aan. Kleine stapjes, elke dag — zo ontstaat vanzelf een
            opgeruimd huishouden.
          </Text>
        </Card>

        <View style={styles.sectionRow}>
          <SectionTitle>Structurele verbeteringen</SectionTitle>
          <Pressable
            onPress={() => router.push({ pathname: "/new-task", params: { kind: "habit" } })}
            hitSlop={8}
          >
            <Text style={styles.addLink}>+ Nieuw</Text>
          </Pressable>
        </View>

        {habitTasks.length === 0 && !loading ? (
          <EmptyState
            emoji="🌱"
            title="Nog geen gewoontes"
            subtitle="Voeg een structurele verbetering toe, bijv. 'zolder opruimen (2 min per dag)'."
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {habitTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                members={members}
                onToggle={() => (task.doneByMe ? uncomplete(task) : complete(task))}
                onLongPress={() => onLongPress(task.id, task.title)}
              />
            ))}
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  streakCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#FFF7ED",
    borderColor: "#FED7AA",
  },
  streakEmoji: { fontSize: 44 },
  streakNum: { fontSize: font.h2, fontWeight: "900", color: "#C2410C" },
  streakHint: { fontSize: font.small, color: "#9A3412", marginTop: 2 },
  explainer: { gap: spacing.sm, backgroundColor: "#F0FDFA", borderColor: "#99F6E4" },
  explainerTitle: { fontSize: font.body, fontWeight: "800", color: colors.primaryDark },
  explainerText: { fontSize: font.small, color: colors.text, lineHeight: 20 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  addLink: { color: colors.primary, fontWeight: "800", fontSize: font.small },
});
