// Handmatig onderhouden types voor de Supabase-tabellen.
// Wil je ze genereren? -> `npx supabase gen types typescript --linked > src/types/database.ts`

export type TaskKind = "daily" | "habit" | "oneoff";

export interface Household {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
}

export interface Profile {
  id: string;
  household_id: string | null;
  display_name: string;
  avatar_emoji: string;
  color: string;
  is_admin: boolean;
  created_at: string;
}

export interface Task {
  id: string;
  household_id: string;
  title: string;
  notes: string | null;
  kind: TaskKind;
  points: number;
  schedule_days: number[];
  default_assignee_id: string | null;
  active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface TaskCompletion {
  id: string;
  task_id: string;
  household_id: string;
  completed_by: string;
  completed_on: string;
  points: number;
  note: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  household_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface LeaderboardRow {
  profile_id: string;
  household_id: string;
  display_name: string;
  avatar_emoji: string;
  color: string;
  points_week: number;
  completions_week: number;
}

export interface HabitStreak {
  profile_id: string;
  household_id: string;
  current_streak: number;
  longest_streak: number;
}

// Minimale Database-generic zodat createClient<Database> typecheckt.
// (De helpers hierboven zijn de bron van waarheid in de app-code.)
export interface Database {
  public: {
    Tables: {
      households: { Row: Household; Insert: Partial<Household>; Update: Partial<Household> };
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      tasks: { Row: Task; Insert: Partial<Task>; Update: Partial<Task> };
      task_completions: {
        Row: TaskCompletion;
        Insert: Partial<TaskCompletion>;
        Update: Partial<TaskCompletion>;
      };
      messages: { Row: Message; Insert: Partial<Message>; Update: Partial<Message> };
      push_tokens: {
        Row: {
          token: string;
          profile_id: string;
          household_id: string;
          platform: string | null;
          updated_at: string;
        };
        Insert: {
          token: string;
          profile_id: string;
          household_id: string;
          platform?: string | null;
        };
        Update: Partial<{ platform: string | null; updated_at: string }>;
      };
    };
    Views: {
      leaderboard_week: { Row: LeaderboardRow };
      leaderboard_total: {
        Row: Omit<LeaderboardRow, "points_week" | "completions_week"> & {
          points_total: number;
          completions_total: number;
        };
      };
    };
    Functions: {
      habit_streaks: { Args: Record<string, never>; Returns: HabitStreak[] };
      current_household_id: { Args: Record<string, never>; Returns: string };
    };
  };
}
