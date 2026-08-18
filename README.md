# 🏡 Gezinstaken

Een iPhone-app (Expo / React Native) waarmee een gezin samen taken aanmaakt,
toewijst en afvinkt — met een gewoonte-bouwer voor structurele verbeteringen,
push-notificaties, een gezinschat en een gamified dashboard.

## ✨ Functies

| Pijler | Wat het doet |
| --- | --- |
| **Taken** | Dagelijkse klusjes (vaatwasser, tafel dekken), toewijzen aan een gezinslid of aan iedereen, per weekdag inplanbaar. |
| **Gewoontes** | "Structurele verbeteringen" — grote klussen (zolder opruimen) opgedeeld in 2-minuten-per-dag. Bouwt streaks op. |
| **Notificaties** | Push op de iPhone bij nieuwe berichten en afgeronde taken (via Expo Push). |
| **Chat** | Realtime gezinschat. |
| **Dashboard** | Ranglijst met punten (week + totaal), streaks, koploper & wie een tandje bij mag — met een speels tintje. |

## 🧱 Techniek

- **Expo (React Native) + expo-router** — één codebase, echte iPhone-app via EAS/TestFlight.
- **Supabase** — Postgres (data), Auth (login), Realtime (chat + live taken), Edge Functions (push).
- **TypeScript**, lichte eigen designlaag (geen zware UI-libs).

```
app/                 schermen (expo-router)
  (auth)/            inloggen / registreren
  (onboarding)/      gezin starten of aansluiten
  (tabs)/            Vandaag · Gewoontes · Dashboard · Chat
  new-task.tsx       taak toevoegen (modal)
  settings.tsx       profiel + gezin (modal)
src/
  providers/         AuthProvider (sessie, profiel, gezin)
  hooks/             useTasks, useDashboard, useChat, useMembers
  lib/               supabase, notifications, theme, date
  components/        herbruikbare UI
supabase/
  migrations/        databaseschema + RLS + gamification-views
  functions/notify/  edge function voor push-notificaties
```

## 🚀 Aan de slag

### 1. Dependencies

```bash
npm install
# lijn Expo-versies uit indien nodig:
npx expo install --fix
```

### 2. Supabase-project

1. Maak een project op [supabase.com](https://supabase.com).
2. Zet het schema klaar. Met de Supabase CLI:
   ```bash
   npx supabase link --project-ref <jouw-ref>
   npx supabase db push
   ```
   (Of plak `supabase/migrations/0001_init.sql` in de SQL-editor van het dashboard.)
3. Kopieer `.env.example` naar `.env` en vul in:
   ```
   EXPO_PUBLIC_SUPABASE_URL=...
   EXPO_PUBLIC_SUPABASE_ANON_KEY=...
   ```
   (Dashboard → Project Settings → API.)

### 3. App draaien

```bash
npm run start
```

Scan de QR-code met **Expo Go** op je iPhone, of `i` voor de iOS-simulator.
> Push-notificaties werken **niet** in Expo Go / simulator — daarvoor heb je een
> development build of TestFlight-build nodig (stap 5).

### 4. Push-notificaties instellen

1. Deploy de edge function:
   ```bash
   npx supabase functions deploy notify --no-verify-jwt
   ```
2. Maak twee **Database Webhooks** (Dashboard → Database → Webhooks), beide van
   type *HTTP Request* naar de `notify`-functie, op **INSERT**:
   - tabel `public.messages`
   - tabel `public.task_completions`

   De functie leest de service-role sleutel uit de omgeving (staat standaard
   klaar in Supabase Edge Functions).
3. De app registreert het Expo push-token automatisch bij inloggen (zie
   `src/lib/notifications.ts`).

### 5. Echte iPhone-app bouwen (voor je gezin)

```bash
npm i -g eas-cli
eas login
eas init          # zet EAS_PROJECT_ID in je .env
eas build --profile preview --platform ios
```

Distribueer via **TestFlight** naar de iPhones van je gezin. Voor push in
productie regelt EAS de APNs-sleutels automatisch.

## 👪 Zo gebruikt je gezin het

1. Iedereen maakt een account.
2. Eén persoon kiest **Gezin starten** → krijgt een 6-tekens uitnodigingscode
   (te vinden onder ⚙️ Instellingen → Delen).
3. De andere drie kiezen **Aansluiten** en vullen die code in.
4. Taken toevoegen kan iedereen; afvinken levert punten op; het dashboard houdt
   de stand bij.

## 🔧 Handige scripts

```bash
npm run start       # Expo dev-server
npm run typecheck   # TypeScript controleren
npm run lint        # ESLint
```

## 📌 Ideeën voor later

- Herinneringen op tijdstip (lokale notificaties via `expo-notifications`).
- Beloningen/badges bij mijlpalen (bijv. 7-dagen-streak).
- Wekelijkse reset met "winnaar van de week".
- Taken met foto-bewijs.
