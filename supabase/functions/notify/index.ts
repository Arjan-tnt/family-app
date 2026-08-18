// =============================================================================
// Edge Function: notify
// =============================================================================
// Wordt aangeroepen door een Supabase Database Webhook bij:
//   - INSERT op public.messages         -> "Nieuw bericht van <naam>"
//   - INSERT op public.task_completions -> "<naam> heeft <taak> afgerond 🎉"
//
// De functie zoekt de Expo push-tokens van de andere gezinsleden op en stuurt
// een notificatie via de Expo Push API (https://exp.host/--/api/v2/push/send).
//
// Deploy:  supabase functions deploy notify --no-verify-jwt
// Webhook: Dashboard -> Database -> Webhooks -> HTTP Request naar deze functie.
// =============================================================================

import { createClient } from "jsr:@supabase/supabase-js@2";

interface WebhookPayload {
  type: "INSERT" | "UPDATE" | "DELETE";
  table: string;
  record: Record<string, unknown> | null;
}

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

type ExpoMessage = {
  to: string;
  sound: "default";
  title: string;
  body: string;
  data: Record<string, unknown>;
};

async function tokensForHousehold(
  householdId: string,
  excludeProfileId: string | null,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("push_tokens")
    .select("token, profile_id")
    .eq("household_id", householdId);

  if (error) {
    console.error("push_tokens lookup faalde:", error.message);
    return [];
  }
  return (data ?? [])
    .filter((row) => row.profile_id !== excludeProfileId)
    .map((row) => row.token as string);
}

async function nameOf(profileId: string): Promise<string> {
  const { data } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", profileId)
    .single();
  return data?.display_name ?? "Iemand";
}

async function sendExpo(messages: ExpoMessage[]): Promise<void> {
  if (messages.length === 0) return;
  const res = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messages),
  });
  if (!res.ok) {
    console.error("Expo push faalde:", res.status, await res.text());
  }
}

async function buildMessages(
  payload: WebhookPayload,
): Promise<ExpoMessage[]> {
  const record = payload.record;
  if (!record) return [];

  if (payload.table === "messages") {
    const householdId = record.household_id as string;
    const senderId = record.sender_id as string;
    const body = record.body as string;
    const name = await nameOf(senderId);
    const tokens = await tokensForHousehold(householdId, senderId);
    return tokens.map((to) => ({
      to,
      sound: "default",
      title: `💬 ${name}`,
      body: body.length > 140 ? `${body.slice(0, 137)}...` : body,
      data: { kind: "chat", householdId },
    }));
  }

  if (payload.table === "task_completions") {
    const householdId = record.household_id as string;
    const byId = record.completed_by as string;
    const taskId = record.task_id as string;
    const [name, task] = await Promise.all([
      nameOf(byId),
      supabase.from("tasks").select("title").eq("id", taskId).single(),
    ]);
    const title = task.data?.title ?? "een taak";
    const tokens = await tokensForHousehold(householdId, byId);
    return tokens.map((to) => ({
      to,
      sound: "default",
      title: "✅ Taak afgerond",
      body: `${name} heeft "${title}" afgerond 🎉`,
      data: { kind: "completion", householdId },
    }));
  }

  return [];
}

Deno.serve(async (req) => {
  try {
    const payload = (await req.json()) as WebhookPayload;
    if (payload.type !== "INSERT") {
      return new Response("skip", { status: 200 });
    }
    const messages = await buildMessages(payload);
    await sendExpo(messages);
    return new Response(JSON.stringify({ sent: messages.length }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response("error", { status: 500 });
  }
});
