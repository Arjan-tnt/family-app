-- =============================================================================
-- Gezinstaken - database schema
-- =============================================================================
-- Model in het kort:
--   household        : een gezin (max ~ onbeperkt, jouw geval 4 leden)
--   profile          : een gezinslid, gekoppeld aan een auth-gebruiker
--   task             : een taak. kind = 'daily' (dagelijkse klus),
--                      'habit' (structurele verbetering / 2-minuten-gewoonte)
--                      of 'oneoff' (eenmalig)
--   task_completion  : logregel dat iemand een taak op een dag heeft gedaan
--   message          : chatbericht binnen het gezin
--   push_token       : Expo push-token per apparaat, voor notificaties
--
-- Punten & streaks worden afgeleid uit task_completion (zie views onderaan).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Households
-- -----------------------------------------------------------------------------
create table if not exists public.households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  -- korte code waarmee gezinsleden zich bij het huishouden aansluiten
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Profielen (gezinsleden)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  household_id  uuid references public.households (id) on delete set null,
  display_name  text not null,
  avatar_emoji  text not null default '🙂',
  color         text not null default '#0EA5A4',
  is_admin      boolean not null default false,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Helperfunctie: het household van de ingelogde gebruiker.
-- SECURITY DEFINER zodat RLS-policies er zonder recursie op kunnen leunen.
-- -----------------------------------------------------------------------------
create or replace function public.current_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.profiles where id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- Taken
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  id                  uuid primary key default gen_random_uuid(),
  household_id        uuid not null references public.households (id) on delete cascade,
  title               text not null,
  notes               text,
  kind                text not null default 'daily'
                        check (kind in ('daily', 'habit', 'oneoff')),
  points              integer not null default 10 check (points >= 0),
  -- op welke weekdagen de taak telt (0 = zondag .. 6 = zaterdag).
  -- leeg/null = elke dag.
  schedule_days       smallint[] not null default '{}',
  -- standaard verantwoordelijke; null = iedereen mag 'm oppakken
  default_assignee_id uuid references public.profiles (id) on delete set null,
  active              boolean not null default true,
  created_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now()
);

create index if not exists tasks_household_idx on public.tasks (household_id);

-- -----------------------------------------------------------------------------
-- Voltooiingen
-- -----------------------------------------------------------------------------
-- completed_on = de kalenderdag waarvoor het telt (lokale datum vanuit client).
-- Uniek per (taak, lid, dag): elk lid kan een taak per dag één keer aftikken.
-- Voor gedeelde dagklussen toont de UI 'af' zodra er een completion voor
-- vandaag bestaat; voor gewoontes bouwt elk lid zijn eigen streak op.
-- -----------------------------------------------------------------------------
create table if not exists public.task_completions (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references public.tasks (id) on delete cascade,
  household_id  uuid not null references public.households (id) on delete cascade,
  completed_by  uuid not null references public.profiles (id) on delete cascade,
  completed_on  date not null default (now() at time zone 'utc')::date,
  points        integer not null default 0,
  note          text,
  created_at    timestamptz not null default now(),
  unique (task_id, completed_by, completed_on)
);

create index if not exists task_completions_household_idx
  on public.task_completions (household_id, completed_on);
create index if not exists task_completions_member_idx
  on public.task_completions (completed_by, completed_on);

-- -----------------------------------------------------------------------------
-- Chatberichten
-- -----------------------------------------------------------------------------
create table if not exists public.messages (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  sender_id     uuid not null references public.profiles (id) on delete cascade,
  body          text not null check (char_length(body) between 1 and 2000),
  created_at    timestamptz not null default now()
);

create index if not exists messages_household_idx
  on public.messages (household_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Push-tokens (Expo) voor notificaties
-- -----------------------------------------------------------------------------
create table if not exists public.push_tokens (
  token         text primary key,
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  household_id  uuid not null references public.households (id) on delete cascade,
  platform      text,
  updated_at    timestamptz not null default now()
);

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.households      enable row level security;
alter table public.profiles        enable row level security;
alter table public.tasks           enable row level security;
alter table public.task_completions enable row level security;
alter table public.messages        enable row level security;
alter table public.push_tokens     enable row level security;

-- Households: leden zien hun eigen huishouden; iedereen mag er één aanmaken.
create policy "household leesbaar voor leden"
  on public.households for select
  using (id = public.current_household_id());

create policy "household aanmaken"
  on public.households for insert
  with check (true);

create policy "household bewerken door admin"
  on public.households for update
  using (id = public.current_household_id());

-- Profielen: je ziet gezinsleden; je bewerkt alleen jezelf.
create policy "profielen van eigen gezin zichtbaar"
  on public.profiles for select
  using (
    id = auth.uid()
    or household_id = public.current_household_id()
  );

create policy "eigen profiel aanmaken"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "eigen profiel bewerken"
  on public.profiles for update
  using (id = auth.uid());

-- Taken: alles binnen je eigen huishouden.
create policy "taken van eigen gezin zichtbaar"
  on public.tasks for select
  using (household_id = public.current_household_id());

create policy "taken aanmaken in eigen gezin"
  on public.tasks for insert
  with check (household_id = public.current_household_id());

create policy "taken bewerken in eigen gezin"
  on public.tasks for update
  using (household_id = public.current_household_id());

create policy "taken verwijderen in eigen gezin"
  on public.tasks for delete
  using (household_id = public.current_household_id());

-- Voltooiingen: zichtbaar binnen gezin; je logt alleen voor jezelf.
create policy "voltooiingen van eigen gezin zichtbaar"
  on public.task_completions for select
  using (household_id = public.current_household_id());

create policy "eigen voltooiing loggen"
  on public.task_completions for insert
  with check (
    household_id = public.current_household_id()
    and completed_by = auth.uid()
  );

create policy "eigen voltooiing verwijderen"
  on public.task_completions for delete
  using (
    household_id = public.current_household_id()
    and completed_by = auth.uid()
  );

-- Berichten: lezen binnen gezin; sturen als jezelf.
create policy "berichten van eigen gezin lezen"
  on public.messages for select
  using (household_id = public.current_household_id());

create policy "bericht sturen in eigen gezin"
  on public.messages for insert
  with check (
    household_id = public.current_household_id()
    and sender_id = auth.uid()
  );

-- Push-tokens: je beheert alleen je eigen tokens.
create policy "eigen push-tokens zichtbaar"
  on public.push_tokens for select
  using (profile_id = auth.uid());

create policy "eigen push-token opslaan"
  on public.push_tokens for insert
  with check (profile_id = auth.uid());

create policy "eigen push-token bijwerken"
  on public.push_tokens for update
  using (profile_id = auth.uid());

create policy "eigen push-token verwijderen"
  on public.push_tokens for delete
  using (profile_id = auth.uid());

-- =============================================================================
-- Gamification-views
-- =============================================================================

-- Puntentotaal per lid over de laatste 7 dagen (voor het leaderboard).
create or replace view public.leaderboard_week
with (security_invoker = true) as
  select
    p.id            as profile_id,
    p.household_id,
    p.display_name,
    p.avatar_emoji,
    p.color,
    coalesce(sum(c.points), 0)::int  as points_week,
    count(c.id)::int                 as completions_week
  from public.profiles p
  left join public.task_completions c
    on c.completed_by = p.id
   and c.completed_on >= (now() at time zone 'utc')::date - 6
  group by p.id, p.household_id, p.display_name, p.avatar_emoji, p.color;

-- Alle punten aller tijden per lid.
create or replace view public.leaderboard_total
with (security_invoker = true) as
  select
    p.id            as profile_id,
    p.household_id,
    p.display_name,
    p.avatar_emoji,
    p.color,
    coalesce(sum(c.points), 0)::int  as points_total,
    count(c.id)::int                 as completions_total
  from public.profiles p
  left join public.task_completions c on c.completed_by = p.id
  group by p.id, p.household_id, p.display_name, p.avatar_emoji, p.color;

-- =============================================================================
-- Streaks: hoeveel dagen op rij heeft een lid minstens één GEWOONTE afgetikt.
-- Klassieke "gaps and islands"-berekening.
-- =============================================================================
create or replace function public.habit_streaks()
returns table (
  profile_id     uuid,
  household_id   uuid,
  current_streak int,
  longest_streak int
)
language sql
stable
security definer
set search_path = public
as $$
  with habit_days as (
    -- unieke dagen dat een lid een gewoonte-taak heeft afgetikt
    select distinct c.completed_by as profile_id, p.household_id, c.completed_on
    from public.task_completions c
    join public.tasks t   on t.id = c.task_id and t.kind = 'habit'
    join public.profiles p on p.id = c.completed_by
    where p.household_id = public.current_household_id()
  ),
  grouped as (
    select
      profile_id,
      household_id,
      completed_on,
      completed_on
        - (row_number() over (partition by profile_id order by completed_on))::int
        as grp
    from habit_days
  ),
  runs as (
    select
      profile_id,
      household_id,
      grp,
      count(*)::int      as run_len,
      max(completed_on)  as run_end
    from grouped
    group by profile_id, household_id, grp
  )
  select
    profile_id,
    household_id,
    -- huidige streak telt alleen als de reeks doorloopt tot vandaag of gisteren
    coalesce(max(run_len) filter (
      where run_end >= (now() at time zone 'utc')::date - 1
    ), 0) as current_streak,
    coalesce(max(run_len), 0) as longest_streak
  from runs
  group by profile_id, household_id;
$$;

-- =============================================================================
-- Realtime: publiceer de tabellen die de app live moet volgen.
-- =============================================================================
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.task_completions;
alter publication supabase_realtime add table public.tasks;
