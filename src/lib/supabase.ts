import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra ?? {};

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? (extra.supabaseUrl as string);
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? (extra.supabaseAnonKey as string);

if (!supabaseUrl || !supabaseAnonKey) {
  // Duidelijke fout bij het opstarten i.p.v. een cryptische netwerkfout later.
  console.warn(
    "Supabase-config ontbreekt. Vul EXPO_PUBLIC_SUPABASE_URL en " +
      "EXPO_PUBLIC_SUPABASE_ANON_KEY in je .env in.",
  );
}

// We typen de client bewust niet met een gegenereerde Database-generic;
// de app gebruikt de domeintypes in src/types/database.ts voor state.
export const supabase = createClient(
  supabaseUrl ?? "http://localhost",
  supabaseAnonKey ?? "public-anon-key",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      // React Native heeft geen URL-based sessie-detectie nodig.
      detectSessionInUrl: false,
    },
  },
);
