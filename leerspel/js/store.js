// Opslag: inloggen + speeltijd in Supabase (of lokaal in oefenmodus),
// timerstatus en woordscores lokaal op het apparaat.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const online = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
let sb = null;
let gebruiker = null;

const LS = {
  get(k, d) {
    try { const v = localStorage.getItem("leerspel." + k); return v ? JSON.parse(v) : d; } catch { return d; }
  },
  set(k, v) { localStorage.setItem("leerspel." + k, JSON.stringify(v)); },
};

export function vandaag(d = new Date()) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}

function laadScript(src) {
  return new Promise((ok, fout) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => fout(new Error("Kon " + src + " niet laden"));
    document.head.appendChild(s);
  });
}

// ---------- Inloggen ----------
export async function init() {
  if (!online) return null;
  await laadScript("js/lib/supabase-2.120.0.js");
  const { createClient } = window.supabase;
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, storageKey: "leerspel-auth" },
  });
  const { data } = await sb.auth.getSession();
  gebruiker = data.session?.user ?? null;
  return gebruiker;
}

export async function login(email, wachtwoord) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password: wachtwoord });
  if (error) throw new Error(error.message === "Invalid login credentials" ? "E-mail of wachtwoord klopt niet." : error.message);
  gebruiker = data.user;
  return gebruiker;
}

export async function registreer(naam, email, wachtwoord) {
  const { data, error } = await sb.auth.signUp({
    email,
    password: wachtwoord,
    options: { data: { display_name: naam }, emailRedirectTo: location.origin + location.pathname },
  });
  if (error) throw new Error(error.message);
  gebruiker = data.session?.user ?? null;
  return !!data.session; // false = eerst e-mail bevestigen
}

export async function logout() {
  await flush();
  if (sb) await sb.auth.signOut();
  gebruiker = null;
}

export function ingelogd() {
  return !online || !!gebruiker;
}

export async function naam() {
  if (!online) return LS.get("naam", "");
  const { data } = await sb.from("profiles").select("display_name").eq("id", gebruiker.id).maybeSingle();
  return data?.display_name || gebruiker.user_metadata?.display_name || gebruiker.email.split("@")[0];
}

// ---------- Speeltijd ----------
// Lokale dagtotalen (cache + oefenmodus): { "2026-12-12": { frans: 123 } }
function lokaalBij(dag, vak, sec) {
  const t = LS.get("tijd", {});
  t[dag] = t[dag] || {};
  t[dag][vak] = (t[dag][vak] || 0) + sec;
  LS.set("tijd", t);
}

let buffer = LS.get("buffer", []); // nog te versturen: [{dag, vak, sec}]

export function telSeconden(vak, sec = 1) {
  const dag = vandaag();
  lokaalBij(dag, vak, sec);
  if (!online) return;
  const laatste = buffer[buffer.length - 1];
  if (laatste && laatste.dag === dag && laatste.vak === vak && laatste.sec < 600) laatste.sec += sec;
  else buffer.push({ dag, vak, sec });
  LS.set("buffer", buffer);
}

let bezig = null;
export function flush() {
  if (!online || !gebruiker || !buffer.length) return Promise.resolve();
  if (bezig) return bezig; // wie tegelijk vraagt, wacht op dezelfde ronde
  bezig = (async () => {
    try {
      while (buffer.length) {
        // eerst uit de buffer halen, zodat seconden die nu bijkomen niet verloren gaan
        const b = buffer.shift();
        LS.set("buffer", buffer);
        const { error } = await sb.rpc("add_study_time", { p_day: b.dag, p_subject: b.vak, p_seconds: b.sec });
        if (error) {
          buffer.unshift(b);
          LS.set("buffer", buffer);
          throw error;
        }
      }
    } catch (e) {
      console.warn("Speeltijd nog niet verstuurd, later opnieuw.", e);
    } finally {
      bezig = null;
    }
  })();
  return bezig;
}
setInterval(flush, 30000);
addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());

/** Seconden per dag per vak voor de laatste `dagen` dagen: [{dag, perVak:{}, totaal}] */
export async function speeltijd(dagen = 14) {
  const lijst = [];
  for (let i = dagen - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    lijst.push({ dag: vandaag(d), perVak: {}, totaal: 0 });
  }
  let bron = {};
  if (online && gebruiker) {
    await flush();
    const { data, error } = await sb
      .from("study_time")
      .select("day, subject, seconds")
      .eq("user_id", gebruiker.id)
      .gte("day", lijst[0].dag);
    if (!error) {
      for (const r of data) {
        bron[r.day] = bron[r.day] || {};
        bron[r.day][r.subject] = r.seconds;
      }
      // nog niet verstuurde seconden erbij
      for (const b of buffer) {
        bron[b.dag] = bron[b.dag] || {};
        bron[b.dag][b.vak] = (bron[b.dag][b.vak] || 0) + b.sec;
      }
    } else bron = LS.get("tijd", {});
  } else bron = LS.get("tijd", {});

  for (const r of lijst) {
    r.perVak = { ...(bron[r.dag] || {}) };
    r.totaal = Object.values(r.perVak).reduce((a, b) => a + b, 0);
  }
  return lijst;
}

/** Seconden vandaag voor één vak (snel, uit lokale cache). */
export function vandaagSec(vak) {
  return LS.get("tijd", {})[vandaag()]?.[vak] || 0;
}

// ---------- Blok/pauze-timer ----------
export function timerStatus() {
  return LS.get("timer", { gespeeld: 0, pauzeTot: 0 });
}
export function bewaarTimer(t) {
  LS.set("timer", t);
}

// ---------- Woordscores (leitner-doosjes) ----------
export function scores(vak, lijst) {
  return LS.get(`scores.${vak}.${lijst}`, {});
}
export function bewaarScores(vak, lijst, s) {
  LS.set(`scores.${vak}.${lijst}`, s);
}

export function voorkeur(k, d) { return LS.get("pref." + k, d); }
export function bewaarVoorkeur(k, v) { LS.set("pref." + k, v); }
