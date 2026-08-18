import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/database";

/** Alle gezinsleden van het huidige huishouden. */
export function useMembers(householdId: string | null | undefined) {
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!householdId) {
      setMembers([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("household_id", householdId)
      .order("created_at", { ascending: true });
    setMembers(data ?? []);
    setLoading(false);
  }, [householdId]);

  useEffect(() => {
    load();
  }, [load]);

  return { members, loading, reload: load };
}
