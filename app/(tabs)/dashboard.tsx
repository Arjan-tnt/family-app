import React from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { ProgressBar } from "@/components/ProgressBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Card, EmptyState } from "@/components/ui";
import { useDashboard } from "@/hooks/useDashboard";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function DashboardScreen() {
  const { profile, household } = useAuth();
  const { members, loading, reload } = useDashboard(household?.id);

  const topPoints = members.length > 0 ? Math.max(...members.map((m) => m.points_week), 1) : 1;
  const leader = members[0];
  const lagger = members.length > 1 ? members[members.length - 1] : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        title="Dashboard"
        subtitle={household?.name ?? "Deze week"}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />
        }
      >
        {members.length === 0 ? (
          <EmptyState emoji="🏆" title="Nog geen scores" subtitle="Rond taken af om punten te verdienen." />
        ) : (
          <>
            {/* Kopregel: koploper & hekkensluiter */}
            <View style={styles.highlightRow}>
              {leader ? (
                <Card style={[styles.highlight, { borderColor: colors.accent }]}>
                  <Text style={styles.highlightLabel}>👑 Koploper</Text>
                  <Avatar emoji={leader.avatar_emoji} color={leader.color} size={40} ring />
                  <Text style={styles.highlightName} numberOfLines={1}>
                    {leader.display_name}
                  </Text>
                  <Text style={styles.highlightPts}>{leader.points_week} pt</Text>
                </Card>
              ) : null}
              {lagger && lagger.profile_id !== leader?.profile_id ? (
                <Card style={styles.highlight}>
                  <Text style={styles.highlightLabel}>💪 Mag een tandje bij</Text>
                  <Avatar emoji={lagger.avatar_emoji} color={lagger.color} size={40} />
                  <Text style={styles.highlightName} numberOfLines={1}>
                    {lagger.display_name}
                  </Text>
                  <Text style={styles.highlightPts}>{lagger.points_week} pt</Text>
                </Card>
              ) : null}
            </View>

            {/* Leaderboard */}
            <Text style={styles.sectionTitle}>Ranglijst (deze week)</Text>
            <Card style={{ gap: spacing.md }}>
              {members.map((m, i) => {
                const isMe = m.profile_id === profile?.id;
                return (
                  <View key={m.profile_id} style={styles.row}>
                    <Text style={styles.rank}>
                      {i < 3 ? MEDALS[i] : `${i + 1}.`}
                    </Text>
                    <Avatar emoji={m.avatar_emoji} color={m.color} size={38} ring={isMe} />
                    <View style={styles.rowBody}>
                      <View style={styles.rowTop}>
                        <Text style={[styles.name, isMe && { color: colors.primary }]}>
                          {m.display_name}
                          {isMe ? " (jij)" : ""}
                        </Text>
                        <Text style={styles.points}>{m.points_week} pt</Text>
                      </View>
                      <ProgressBar
                        value={m.points_week / topPoints}
                        color={m.color}
                        height={8}
                      />
                      <View style={styles.metaRow}>
                        <Text style={styles.meta}>✅ {m.completions_week} taken</Text>
                        <Text style={styles.meta}>🔥 {m.current_streak} dgn streak</Text>
                        <Text style={styles.meta}>Σ {m.points_total} totaal</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </Card>

            <Text style={styles.footNote}>
              De weekstand loopt over de laatste 7 dagen. Punten verdien je door
              taken en gewoontes af te tikken.
            </Text>
          </>
        )}
        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  highlightRow: { flexDirection: "row", gap: spacing.md },
  highlight: { flex: 1, alignItems: "center", gap: spacing.xs, paddingVertical: spacing.lg },
  highlightLabel: { fontSize: font.tiny, fontWeight: "700", color: colors.textMuted },
  highlightName: { fontSize: font.body, fontWeight: "800", color: colors.text },
  highlightPts: { fontSize: font.small, fontWeight: "700", color: colors.accent },
  sectionTitle: { fontSize: font.h3, fontWeight: "800", color: colors.text },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  rank: { width: 26, textAlign: "center", fontSize: font.body, fontWeight: "800", color: colors.textMuted },
  rowBody: { flex: 1, gap: 6 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: font.body, fontWeight: "700", color: colors.text },
  points: { fontSize: font.body, fontWeight: "900", color: colors.text },
  metaRow: { flexDirection: "row", gap: spacing.md, flexWrap: "wrap" },
  meta: { fontSize: font.tiny, color: colors.textMuted },
  footNote: { fontSize: font.tiny, color: colors.textFaint, textAlign: "center" },
});
