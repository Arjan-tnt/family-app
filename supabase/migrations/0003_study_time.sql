-- =============================================================================
-- Leerspel: speeltijd per kind, per dag, per vak
-- =============================================================================
-- Eén regel per (gebruiker, dag, vak). De client telt actieve speelseconden en
-- stuurt die in kleine stukjes naar add_study_time(), die ze optelt.
-- Gezinsleden (bv. ouders) mogen de speeltijd van hun gezin bekijken.
-- =============================================================================

create table if not exists public.study_time (
  user_id     uuid not null references auth.users (id) on delete cascade,
  day         date not null,
  subject     text not null check (char_length(subject) between 1 and 40),
  seconds     integer not null default 0 check (seconds >= 0),
  updated_at  timestamptz not null default now(),
  primary key (user_id, day, subject)
);

create index if not exists study_time_user_day_idx on public.study_time (user_id, day);

alter table public.study_time enable row level security;

create policy "eigen speeltijd lezen"
  on public.study_time for select
  using (user_id = auth.uid());

create policy "speeltijd van gezinsleden lezen"
  on public.study_time for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = study_time.user_id
        and p.household_id is not null
        and p.household_id = public.current_household_id()
    )
  );

-- Schrijven gaat alleen via de functie hieronder (geen insert/update-policy).
create or replace function public.add_study_time(p_day date, p_subject text, p_seconds integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'niet ingelogd';
  end if;
  -- max 10 minuten per aanroep, en niet verder dan 1 dag van vandaag af
  if p_seconds is null or p_seconds <= 0 or p_seconds > 600 then
    return;
  end if;
  if abs(p_day - current_date) > 1 then
    return;
  end if;

  insert into public.study_time (user_id, day, subject, seconds)
  values (auth.uid(), p_day, p_subject, p_seconds)
  on conflict (user_id, day, subject)
  do update set seconds = public.study_time.seconds + excluded.seconds,
                updated_at = now();
end;
$$;

revoke all on function public.add_study_time(date, text, integer) from public, anon;
grant execute on function public.add_study_time(date, text, integer) to authenticated;
