import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { localDateKey, scheduledToday } from "@/lib/date";
import { supabase } from "@/lib/supabase";
import type { Task, TaskCompletion, TaskKind } from "@/types/database";

export interface TaskWithState extends Task {
  /** Voltooiingen van vandaag (over alle gezinsleden). */
  todayCompletions: TaskCompletion[];
  /** Heeft het huidige lid deze taak vandaag afgetikt? */
  doneByMe: boolean;
  /** Is de taak vandaag door iemand gedaan? */
  doneToday: boolean;
}

interface NewTaskInput {
  title: string;
  notes?: string;
  kind: TaskKind;
  points: number;
  schedule_days: number[];
  default_assignee_id: string | null;
}

/**
 * Laadt de taken van het huishouden plus de voltooiingen van vandaag, en biedt
 * acties om te (de)voltooien en taken te beheren. Luistert realtime mee.
 */
export function useTasks(
  householdId: string | null | undefined,
  myProfileId: string | null | undefined,
) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completions, setCompletions] = useState<TaskCompletion[]>([]);
  const [loading, setLoading] = useState(true);
  const today = localDateKey();
  // Uniek per hook-instantie: voorkomt kanaalnaam-botsingen als meerdere
  // schermen deze hook tegelijk gebruiken (Vandaag + Gewoontes).
  const channelId = useRef(Math.random().toString(36).slice(2)).current;

  const load = useCallback(async () => {
    if (!householdId) {
      setTasks([]);
      setCompletions([]);
      setLoading(false);
      return;
    }
    const [taskRes, compRes] = await Promise.all([
      supabase
        .from("tasks")
        .select("*")
        .eq("household_id", householdId)
        .eq("active", true)
        .order("created_at", { ascending: true }),
      supabase
        .from("task_completions")
        .select("*")
        .eq("household_id", householdId)
        .eq("completed_on", today),
    ]);
    setTasks(taskRes.data ?? []);
    setCompletions(compRes.data ?? []);
    setLoading(false);
  }, [householdId, today]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: als iemand een taak aftikt of aanmaakt, herladen we.
  useEffect(() => {
    if (!householdId) return;
    const channel = supabase
      .channel(`tasks-${householdId}-${channelId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_completions", filter: `household_id=eq.${householdId}` },
        () => load(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `household_id=eq.${householdId}` },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, load]);

  const withState: TaskWithState[] = useMemo(() => {
    return tasks
      .filter((t) => scheduledToday(t.schedule_days))
      .map((t) => {
        const todayCompletions = completions.filter((c) => c.task_id === t.id);
        return {
          ...t,
          todayCompletions,
          doneByMe: todayCompletions.some((c) => c.completed_by === myProfileId),
          doneToday: todayCompletions.length > 0,
        };
      });
  }, [tasks, completions, myProfileId]);

  const dailyTasks = useMemo(
    () => withState.filter((t) => t.kind === "daily" || t.kind === "oneoff"),
    [withState],
  );
  const habitTasks = useMemo(
    () => withState.filter((t) => t.kind === "habit"),
    [withState],
  );

  const complete = useCallback(
    async (task: Task) => {
      if (!householdId || !myProfileId) return;
      // Optimistische update
      const optimistic: TaskCompletion = {
        id: `tmp-${task.id}`,
        task_id: task.id,
        household_id: householdId,
        completed_by: myProfileId,
        completed_on: today,
        points: task.points,
        note: null,
        created_at: new Date().toISOString(),
      };
      setCompletions((prev) => [...prev, optimistic]);
      const { error } = await supabase.from("task_completions").insert({
        task_id: task.id,
        household_id: householdId,
        completed_by: myProfileId,
        completed_on: today,
        points: task.points,
      });
      if (error) {
        // rollback bij fout (bijv. dubbele completion)
        setCompletions((prev) => prev.filter((c) => c.id !== optimistic.id));
      }
      load();
    },
    [householdId, myProfileId, today, load],
  );

  const uncomplete = useCallback(
    async (task: Task) => {
      if (!householdId || !myProfileId) return;
      setCompletions((prev) =>
        prev.filter(
          (c) => !(c.task_id === task.id && c.completed_by === myProfileId),
        ),
      );
      await supabase
        .from("task_completions")
        .delete()
        .eq("task_id", task.id)
        .eq("completed_by", myProfileId)
        .eq("completed_on", today);
      load();
    },
    [householdId, myProfileId, today, load],
  );

  const createTask = useCallback(
    async (input: NewTaskInput) => {
      if (!householdId || !myProfileId) return;
      const { error } = await supabase.from("tasks").insert({
        household_id: householdId,
        created_by: myProfileId,
        title: input.title,
        notes: input.notes || null,
        kind: input.kind,
        points: input.points,
        schedule_days: input.schedule_days,
        default_assignee_id: input.default_assignee_id,
      });
      if (error) throw error;
      await load();
    },
    [householdId, myProfileId, load],
  );

  const archiveTask = useCallback(
    async (taskId: string) => {
      await supabase.from("tasks").update({ active: false }).eq("id", taskId);
      await load();
    },
    [load],
  );

  return {
    loading,
    tasks: withState,
    dailyTasks,
    habitTasks,
    complete,
    uncomplete,
    createTask,
    archiveTask,
    reload: load,
  };
}
