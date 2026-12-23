-- Run after schema.sql in the Supabase SQL Editor.
-- Public leaderboard values are player-reported and can be modified by clients.
create table if not exists public.ff_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 3 and 20)
);
create table if not exists public.ff_rooms (
  code text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  map_id integer not null check (map_id between 0 and 2),
  expires_at timestamptz not null default now() + interval '12 hours'
);
alter table public.ff_profiles enable row level security;
alter table public.ff_rooms enable row level security;
revoke all on public.ff_profiles, public.ff_rooms from anon, authenticated;

create or replace function public.ff_set_display_name(p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare n text := trim(p_name);
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if n !~ '^[A-Za-z0-9_ -]{3,20}$' then raise exception 'Use 3 to 20 letters, numbers, spaces, hyphens or underscores'; end if;
  insert into public.ff_profiles(user_id,display_name) values(auth.uid(),n)
  on conflict(user_id) do update set display_name=excluded.display_name;
  return n;
end $$;
create or replace function public.ff_leaderboard()
returns table(display_name text,kills integer,deaths integer,wins integer)
language sql stable security definer set search_path = '' as $$
  with stats as (
   select p.display_name,
    case when (s.save_data->>'kills') ~ '^[0-9]{1,9}$' then (s.save_data->>'kills')::integer else 0 end as kills,
    case when (s.save_data->>'deaths') ~ '^[0-9]{1,9}$' then (s.save_data->>'deaths')::integer else 0 end as deaths,
    case when (s.save_data->>'wins') ~ '^[0-9]{1,9}$' then (s.save_data->>'wins')::integer else 0 end as wins
   from public.ff_profiles p join public.player_saves s on s.user_id=p.user_id
  )
  select * from (select * from stats order by kills desc,display_name limit 5) k
  union
  select * from (select * from stats order by deaths desc,display_name limit 5) d
  union
  select * from (select * from stats order by wins desc,display_name limit 5) w;
$$;
create or replace function public.ff_create_room(p_map integer)
returns table(room_code text,map_id integer)
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_map is null or p_map not between 0 and 2 then raise exception 'Invalid map'; end if;
  loop
    c := upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
    insert into public.ff_rooms(code,owner_id,map_id) values(c,auth.uid(),p_map) on conflict do nothing;
    if found then exit; end if;
  end loop;
  return query select c,p_map;
end $$;
create or replace function public.ff_lookup_room(p_code text)
returns table(room_code text,map_id integer)
language sql stable security definer set search_path = '' as $$
  select r.code,r.map_id from public.ff_rooms r
  where auth.uid() is not null and r.code=upper(trim(p_code)) and r.expires_at>now();
$$;
create or replace function public.ff_room_allowed(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.ff_rooms r where p_topic='ff-room:'||r.code and r.expires_at>now()
  );
$$;
revoke all on function public.ff_set_display_name(text),public.ff_leaderboard(),public.ff_create_room(integer),public.ff_lookup_room(text),public.ff_room_allowed(text) from public;
grant execute on function public.ff_leaderboard() to anon,authenticated;
grant execute on function public.ff_set_display_name(text),public.ff_create_room(integer),public.ff_lookup_room(text),public.ff_room_allowed(text) to authenticated;
drop policy if exists "Flagfall room receive" on realtime.messages;
create policy "Flagfall room receive" on realtime.messages for select to authenticated
using (extension in ('broadcast','presence') and public.ff_room_allowed((select realtime.topic())));
drop policy if exists "Flagfall room send" on realtime.messages;
create policy "Flagfall room send" on realtime.messages for insert to authenticated
with check (extension in ('broadcast','presence') and public.ff_room_allowed((select realtime.topic())));
create or replace function public.ff_get_display_name()
returns text language sql stable security definer set search_path = '' as $$
  select display_name from public.ff_profiles where user_id=auth.uid();
$$;
revoke all on function public.ff_get_display_name() from public;
grant execute on function public.ff_get_display_name() to authenticated;
