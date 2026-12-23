-- Run after schema.sql, online.sql and owner.sql.
-- Game access bans leave authentication intact so players can see their status.
create table if not exists public.ff_account_bans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  banned boolean not null default false,
  reason text not null default '' check (char_length(reason)<=200),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.ff_account_bans enable row level security;
revoke all on public.ff_account_bans from anon, authenticated;

create or replace function public.ff_is_banned()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.ff_account_bans where user_id=auth.uid() and banned);
$$;
revoke all on function public.ff_is_banned() from public;
grant execute on function public.ff_is_banned() to authenticated;

create or replace function public.ff_account_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('banned',true,'reason',reason) from public.ff_account_bans
  where user_id=auth.uid() and banned
  union all select '{"banned":false}'::jsonb
  limit 1;
$$;
revoke all on function public.ff_account_status() from public;
grant execute on function public.ff_account_status() to authenticated;

create or replace function public.ff_moderation_list(p_query text default '',p_offset integer default 0)
returns table(user_id uuid,display_name text,banned boolean,reason text,is_owner boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.ff_is_owner() then raise exception 'Owner access required'; end if;
  return query select u.id, p.display_name, coalesce(b.banned,false),coalesce(b.reason,''),
    exists(select 1 from public.ff_badge_owners o where o.user_id=u.id)
  from auth.users u left join public.ff_profiles p on p.user_id=u.id
  left join public.ff_account_bans b on b.user_id=u.id
  where coalesce(p.display_name,'') ilike '%'||left(coalesce(p_query,''),80)||'%' or u.id::text like '%'||left(coalesce(p_query,''),80)||'%'
  order by coalesce(p.display_name,''),u.id limit 50 offset greatest(0,coalesce(p_offset,0));
end $$;
revoke all on function public.ff_moderation_list(text,integer) from public;
grant execute on function public.ff_moderation_list(text,integer) to authenticated;

create or replace function public.ff_set_ban(p_user uuid,p_banned boolean,p_reason text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.ff_is_owner() then raise exception 'Owner access required'; end if;
  if p_user is null or p_banned is null then raise exception 'Invalid request'; end if;
  if exists(select 1 from public.ff_badge_owners where user_id=p_user) then
    raise exception 'Owner accounts cannot be banned';
  end if;
  if not exists(select 1 from auth.users where id=p_user) then raise exception 'Account not found'; end if;
  if char_length(coalesce(p_reason,''))>200 then raise exception 'Reason is too long'; end if;
  insert into public.ff_account_bans(user_id,banned,reason,updated_by,updated_at)
  values(p_user,p_banned,case when p_banned then trim(coalesce(p_reason,'')) else '' end,auth.uid(),now())
  on conflict(user_id) do update set banned=excluded.banned,reason=excluded.reason,
    updated_by=excluded.updated_by,updated_at=excluded.updated_at;
end $$;
revoke all on function public.ff_set_ban(uuid,boolean,text) from public;
grant execute on function public.ff_set_ban(uuid,boolean,text) to authenticated;

-- Restrictive policies combine with the existing own-save policies.
drop policy if exists "Flagfall active saves" on public.player_saves;
create policy "Flagfall active saves" on public.player_saves as restrictive
for all to authenticated using (not public.ff_is_banned())
with check (not public.ff_is_banned());

-- Enforce bans in every existing game RPC and hide banned leaderboard entries.
create or replace function public.ff_set_display_name(p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare n text := trim(p_name);
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if public.ff_is_banned() then raise exception 'Account banned'; end if;
  if n !~ '^[A-Za-z0-9_ -]{3,20}$' then raise exception 'Use 3 to 20 letters, numbers, spaces, hyphens or underscores'; end if;
  insert into public.ff_profiles(user_id,display_name) values(auth.uid(),n)
  on conflict(user_id) do update set display_name=excluded.display_name;
  return n;
end $$;

create or replace function public.ff_create_room(p_map integer)
returns table(room_code text,map_id integer)
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if public.ff_is_banned() then raise exception 'Account banned'; end if;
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
  where auth.uid() is not null and not public.ff_is_banned() and r.code=upper(trim(p_code)) and r.expires_at>now();
$$;

create or replace function public.ff_room_allowed(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not public.ff_is_banned() and exists (
    select 1 from public.ff_rooms r where p_topic='ff-room:'||r.code and r.expires_at>now()
  );
$$;

create or replace function public.ff_get_display_name()
returns text language sql stable security definer set search_path = '' as $$
  select display_name from public.ff_profiles where user_id=auth.uid() and not public.ff_is_banned();
$$;

create or replace function public.ff_leaderboard()
returns table(display_name text,kills integer,deaths integer,wins integer)
language sql stable security definer set search_path = '' as $$
  with stats as (
   select p.display_name,
    case when (s.save_data->>'kills') ~ '^[0-9]{1,9}$' then (s.save_data->>'kills')::integer else 0 end as kills,
    case when (s.save_data->>'deaths') ~ '^[0-9]{1,9}$' then (s.save_data->>'deaths')::integer else 0 end as deaths,
    case when (s.save_data->>'wins') ~ '^[0-9]{1,9}$' then (s.save_data->>'wins')::integer else 0 end as wins
   from public.ff_profiles p join public.player_saves s on s.user_id=p.user_id
   where not exists(select 1 from public.ff_account_bans b where b.user_id=p.user_id and b.banned)
  )
  select * from (select * from stats order by kills desc,display_name limit 5) k
  union
  select * from (select * from stats order by deaths desc,display_name limit 5) d
  union
  select * from (select * from stats order by wins desc,display_name limit 5) w;
$$;

create or replace function public.ff_leaderboard_badges()
returns table(display_name text,kills integer,deaths integer,wins integer,is_owner boolean)
language sql stable security definer set search_path = '' as $$
  with stats as (
    select p.display_name,
      case when (s.save_data->>'kills') ~ '^[0-9]{1,9}$' then (s.save_data->>'kills')::integer else 0 end as kills,
      case when (s.save_data->>'deaths') ~ '^[0-9]{1,9}$' then (s.save_data->>'deaths')::integer else 0 end as deaths,
      case when (s.save_data->>'wins') ~ '^[0-9]{1,9}$' then (s.save_data->>'wins')::integer else 0 end as wins,
      exists(select 1 from public.ff_badge_owners o where o.user_id=p.user_id) as is_owner
    from public.ff_profiles p join public.player_saves s on s.user_id=p.user_id
    where not exists(select 1 from public.ff_account_bans b where b.user_id=p.user_id and b.banned)
  )
  select * from (select * from stats order by kills desc,display_name limit 5) k
  union
  select * from (select * from stats order by deaths desc,display_name limit 5) d
  union
  select * from (select * from stats order by wins desc,display_name limit 5) w;
$$;
