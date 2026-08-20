-- =============================================================================
-- Gezin aanmaken / aansluiten via SECURITY DEFINER-functies
-- =============================================================================
-- Waarom: de RLS-policies laten een lid alleen zijn eigen huishouden zien.
-- Bij AANMAKEN ben je nog geen lid (dus INSERT ... RETURNING faalt op de
-- SELECT-policy), en bij AANSLUITEN kun je het huishouden niet opzoeken op
-- invite_code. Deze functies draaien met verhoogde rechten en regelen beide
-- stappen atomair, terwijl invite-codes privé blijven.
-- =============================================================================

-- Zorg dat er altijd een profiel bestaat voor de ingelogde gebruiker.
create or replace function public.ensure_profile()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_name text;
begin
  if v_uid is null then
    raise exception 'Niet ingelogd';
  end if;

  select coalesce(
           (select raw_user_meta_data ->> 'display_name' from auth.users where id = v_uid),
           split_part((select email from auth.users where id = v_uid), '@', 1),
           'Gezinslid'
         )
  into v_name;

  insert into public.profiles (id, display_name)
  values (v_uid, v_name)
  on conflict (id) do nothing;

  return v_uid;
end;
$$;

grant execute on function public.ensure_profile() to authenticated;

-- Gezin aanmaken: profiel garanderen, huishouden maken, koppelen, voorbeeldtaken.
create or replace function public.create_household(p_name text)
returns public.households
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public.ensure_profile();
  v_hh  public.households;
begin
  insert into public.households (name) values (p_name) returning * into v_hh;

  update public.profiles
     set household_id = v_hh.id, is_admin = true
   where id = v_uid;

  insert into public.tasks (household_id, created_by, title, notes, kind, points, schedule_days) values
    (v_hh.id, v_uid, 'Vaatwasser inruimen', null, 'daily', 10, '{}'),
    (v_hh.id, v_uid, 'Tafel dekken', null, 'daily', 10, '{}'),
    (v_hh.id, v_uid, 'Tafel afruimen', null, 'daily', 10, '{}'),
    (v_hh.id, v_uid, 'Zolder opruimen (2 min)',
       'Elke dag een paar minuten — zo wordt de zolder vanzelf opgeruimd.', 'habit', 15, '{}'),
    (v_hh.id, v_uid, 'Papieren/administratie ordenen (2 min)', null, 'habit', 15, '{}');

  return v_hh;
end;
$$;

grant execute on function public.create_household(text) to authenticated;

-- Aansluiten bij een gezin via de uitnodigingscode.
create or replace function public.join_household(p_code text)
returns public.households
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public.ensure_profile();
  v_hh  public.households;
begin
  select * into v_hh
  from public.households
  where invite_code = upper(trim(p_code));

  if v_hh.id is null then
    raise exception 'Geen gezin gevonden met deze code.';
  end if;

  update public.profiles set household_id = v_hh.id where id = v_uid;

  return v_hh;
end;
$$;

grant execute on function public.join_household(text) to authenticated;
