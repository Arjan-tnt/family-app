import { Session } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { registerForPushNotifications } from "@/lib/notifications";
import { supabase } from "@/lib/supabase";
import type { Household, Profile } from "@/types/database";

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  household: Household | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  createHousehold: (name: string) => Promise<void>;
  joinHousehold: (inviteCode: string) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    let { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    // Zelfherstel: is er (nog) geen profiel, maak er dan meteen één aan.
    // Dit vangt gevallen op waarin het profiel bij registreren niet is
    // opgeslagen (timing/rechten), zodat de gebruiker nooit vastloopt.
    if (!prof) {
      const { data: userRes } = await supabase.auth.getUser();
      const user = userRes.user;
      const metaName = (user?.user_metadata?.display_name as string) || "";
      const fallbackName = user?.email ? user.email.split("@")[0] : "Gezinslid";
      const palette = ["#0EA5A4", "#6366F1", "#EC4899", "#F59E0B"];
      const { data: created } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            display_name: metaName || fallbackName,
            color: palette[Math.floor(Math.random() * palette.length)],
          },
          { onConflict: "id" },
        )
        .select("*")
        .maybeSingle();
      prof = created ?? null;
    }

    setProfile(prof ?? null);

    if (prof?.household_id) {
      const { data: hh } = await supabase
        .from("households")
        .select("*")
        .eq("id", prof.household_id)
        .maybeSingle();
      setHousehold(hh ?? null);

      // Registreer push-token zodra we een gezin kennen (best effort).
      registerForPushNotifications(prof.id, prof.household_id).catch(() => {});
    } else {
      setHousehold(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (session?.user) {
      await loadProfile(session.user.id);
    }
  }, [session, loadProfile]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      if (session?.user) {
        await loadProfile(session.user.id);
      } else {
        setProfile(null);
        setHousehold(null);
      }
      setLoading(false);
    })();
  }, [session, loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        // Bewaar de naam in de accountgegevens zodat het profiel 'm altijd heeft.
        options: { data: { display_name: displayName } },
      });
      if (error) throw error;
      const userId = data.user?.id;
      if (userId) {
        // Maak meteen een profiel aan (nog zonder huishouden). upsert zodat een
        // eventueel later zelfherstel (loadProfile) niet botst.
        const palette = ["#0EA5A4", "#6366F1", "#EC4899", "#F59E0B"];
        await supabase.from("profiles").upsert(
          {
            id: userId,
            display_name: displayName,
            color: palette[Math.floor(Math.random() * palette.length)],
          },
          { onConflict: "id" },
        );
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  // Levert gegarandeerd een profiel-id op voor de ingelogde gebruiker en maakt
  // het profiel aan als het (nog) niet bestaat. Onafhankelijk van React-state,
  // zodat gezin-aanmaken/aansluiten nooit vastloopt op timing.
  const ensureProfileId = useCallback(async (): Promise<string> => {
    const { data: userRes, error: userErr } = await supabase.auth.getUser();
    if (userErr) throw userErr;
    const user = userRes.user;
    if (!user) {
      throw new Error("Je bent niet ingelogd. Log opnieuw in en probeer het nog eens.");
    }

    const { data: existing, error: selErr } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();
    if (selErr) throw selErr;
    if (existing) return existing.id;

    const metaName = (user.user_metadata?.display_name as string) || "";
    const fallbackName = user.email ? user.email.split("@")[0] : "Gezinslid";
    const palette = ["#0EA5A4", "#6366F1", "#EC4899", "#F59E0B"];
    const { data: created, error: insErr } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name: metaName || fallbackName,
          color: palette[Math.floor(Math.random() * palette.length)],
        },
        { onConflict: "id" },
      )
      .select("id")
      .single();
    if (insErr) throw insErr;
    return created.id;
  }, []);

  const createHousehold = useCallback(
    async (name: string) => {
      // Via SECURITY DEFINER-functie: omzeilt de RLS-timing (je bent nog geen
      // lid bij het aanmaken) en maakt profiel + gezin + voorbeeldtaken atomair.
      const { error } = await supabase.rpc("create_household", { p_name: name });
      if (error) throw error;
      await refresh();
    },
    [refresh],
  );

  const joinHousehold = useCallback(
    async (inviteCode: string) => {
      const { error } = await supabase.rpc("join_household", {
        p_code: inviteCode,
      });
      if (error) throw error;
      await refresh();
    },
    [refresh],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!profile) return;
      const { error } = await supabase
        .from("profiles")
        .update(patch)
        .eq("id", profile.id);
      if (error) throw error;
      await refresh();
    },
    [profile, refresh],
  );

  const value = useMemo(
    () => ({
      session,
      profile,
      household,
      loading,
      signIn,
      signUp,
      signOut,
      createHousehold,
      joinHousehold,
      updateProfile,
      refresh,
    }),
    [
      session,
      profile,
      household,
      loading,
      signIn,
      signUp,
      signOut,
      createHousehold,
      joinHousehold,
      updateProfile,
      refresh,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth moet binnen AuthProvider gebruikt worden");
  return ctx;
}
