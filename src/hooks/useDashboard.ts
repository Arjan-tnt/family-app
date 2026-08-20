import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/lib/supabase";
import type { HabitStreak, LeaderboardRow } from "@/types/database";

export interface DashboardMember extends LeaderboardRow {
  points_total: number;
  current_streak: number;
  longest_streak: number;
  rank: number;
}

/**
 * Combineert weekpunten, totaalpunten en gewoonte-streaks tot één
 * gesorteerd leaderboard voor het dashboard.
 */
export function useDashboard(householdId: string | null | undefined) {
  const [members, setMembers] = useState<DashboardMember[]>([]);
  const [loading, setLoading] = useState(true);
  const channelId = useRef(Math.random().toString(36).slice(2)).current;

  const load = useCallback(async () => {
    if (!householdId) {
      setMembers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [weekRes, totalRes, streakRes] = await Promise.all([
      supabase.from("leaderboard_week").select("*").eq("household_id", householdId),
      supabase.from("leaderboard_total").select("*").eq("household_id", householdId),
      supabase.rpc("habit_streaks"),
    ]);

    const week = (weekRes.data ?? []) as LeaderboardRow[];
    const totals = (totalRes.data ?? []) as {
      profile_id: string;
      points_total: number;
    }[];
    const streaks = (streakRes.data ?? []) as HabitStreak[];

    const merged: DashboardMember[] = week
      .map((w) => {
        const total = totals.find((t) => t.profile_id === w.profile_id);
        const streak = streaks.find((s) => s.profile_id === w.profile_id);
        return {
          ...w,
          points_total: total?.points_total ?? 0,
          current_streak: streak?.current_streak ?? 0,
          longest_streak: streak?.longest_streak ?? 0,
          rank: 0,
        };
      })
      .sort((a, b) => b.points_week - a.points_week);

    merged.forEach((m, i) => {
      m.rank = i + 1;
    });

    setMembers(merged);
    setLoading(false);
  }, [householdId]);

  useEffect(() => {
    load();
  }, [load]);

  // Live bijwerken zodra er ergens een taak wordt afgetikt.
  useEffect(() => {
    if (!householdId) return;
    const channel = supabase
      .channel(`dashboard-${householdId}-${channelId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "task_completions",
          filter: `household_id=eq.${householdId}`,
        },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, load]);

  return { members, loading, reload: load };
}
