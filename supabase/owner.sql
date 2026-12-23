-- Cosmetic owner badge. This table grants no administrative permissions.
create table if not exists public.ff_badge_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.ff_badge_owners enable row level security;
revoke all on public.ff_badge_owners from anon, authenticated;

create or replace function public.ff_is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.ff_badge_owners where user_id=auth.uid());
$$;
revoke all on function public.ff_is_owner() from public;
grant execute on function public.ff_is_owner() to authenticated;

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
  )
  select * from (select * from stats order by kills desc,display_name limit 5) k
  union
  select * from (select * from stats order by deaths desc,display_name limit 5) d
  union
  select * from (select * from stats order by wins desc,display_name limit 5) w;
$$;
revoke all on function public.ff_leaderboard_badges() from public;
grant execute on function public.ff_leaderboard_badges() to anon, authenticated;

-- Assign a verified account from the SQL editor using its auth.users ID.
-- insert into public.ff_badge_owners(user_id) values ('ACCOUNT_UUID') on conflict do nothing;
