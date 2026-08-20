import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/lib/supabase";
import type { Message } from "@/types/database";

/** Realtime gezinschat. Laadt de laatste berichten en luistert live mee. */
export function useChat(
  householdId: string | null | undefined,
  myProfileId: string | null | undefined,
) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const channelId = useRef(Math.random().toString(36).slice(2)).current;

  const load = useCallback(async () => {
    if (!householdId) {
      setMessages([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("household_id", householdId)
      .order("created_at", { ascending: false })
      .limit(100);
    // omdraaien -> oplopend voor weergave
    setMessages((data ?? []).slice().reverse());
    setLoading(false);
  }, [householdId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!householdId) return;
    const channel = supabase
      .channel(`chat-${householdId}-${channelId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `household_id=eq.${householdId}`,
        },
        (payload) => {
          const msg = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
          );
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId]);

  const send = useCallback(
    async (body: string) => {
      const text = body.trim();
      if (!text || !householdId || !myProfileId) return;
      await supabase.from("messages").insert({
        household_id: householdId,
        sender_id: myProfileId,
        body: text,
      });
    },
    [householdId, myProfileId],
  );

  return { messages, loading, send, reload: load };
}
