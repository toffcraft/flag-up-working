-- Run once in the Flagfall Supabase SQL editor after online.sql.
-- The three public channels are separate from expiring invitation rooms.
begin;
create table if not exists public.ff_lobby_seats (
  player uuid primary key references auth.users(id) on delete cascade,
  lobby integer not null check (lobby between 0 and 2),
  seat integer not null check (seat between 1 and 10),
  ticket uuid not null,
  until_at timestamptz not null,
  unique (lobby,seat)
);
alter table public.ff_lobby_seats enable row level security;
revoke all on public.ff_lobby_seats from public,anon,authenticated;

create or replace function public.ff_lobby_counts()
returns table(lobby_id integer, occupancy integer)
language sql stable security definer set search_path='' as $$
  select i,count(s.player)::integer from generate_series(0,2) i
  left join public.ff_lobby_seats s on s.lobby=i and s.until_at>now()
  group by i order by i;
$$;

create or replace function public.ff_lobby_seat(p_lobby integer,p_ticket uuid,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=auth.uid();
  available integer;
  existing public.ff_lobby_seats%rowtype;
begin
  if me is null or p_ticket is null or p_lobby is null or p_lobby not between 0 and 2 then
    raise exception 'Invalid lobby request';
  end if;
  if p_action='leave' then
    delete from public.ff_lobby_seats where player=me and ticket=p_ticket and lobby=p_lobby;
    return jsonb_build_object('status','left');
  elsif p_action='join' then
    -- Serialize the short allocation transaction even for simultaneous final-seat requests.
    perform pg_advisory_xact_lock(733281,10);
    delete from public.ff_lobby_seats where until_at<=clock_timestamp();
    select * into existing from public.ff_lobby_seats where player=me;
    if found then
      if existing.ticket<>p_ticket or existing.lobby<>p_lobby then
        return jsonb_build_object('status','occupied');
      end if;
    else
      select n into available from generate_series(1,10) n
        where not exists(select 1 from public.ff_lobby_seats where lobby=p_lobby and seat=n)
        order by n limit 1;
      if available is null then return jsonb_build_object('status','full'); end if;
      insert into public.ff_lobby_seats values(me,p_lobby,available,p_ticket,clock_timestamp()+interval '60 seconds');
    end if;
  elsif p_action is distinct from 'renew' then
    raise exception 'Unknown action';
  end if;
  update public.ff_lobby_seats set until_at=clock_timestamp()+interval '60 seconds'
    where player=me and ticket=p_ticket and lobby=p_lobby and until_at>clock_timestamp();
  if not found then return jsonb_build_object('status','expired'); end if;
  return jsonb_build_object('status','ok','members',
    (select jsonb_agg(player order by seat) from public.ff_lobby_seats where lobby=p_lobby and until_at>now()));
end $$;

create or replace function public.ff_in_lobby(p_topic text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.ff_lobby_seats
    where player=auth.uid() and until_at>now() and p_topic='ff-lobby:'||lobby::text);
$$;
revoke all on function public.ff_lobby_counts(),public.ff_lobby_seat(integer,uuid,text),public.ff_in_lobby(text) from public,anon,authenticated;
grant execute on function public.ff_lobby_counts() to anon,authenticated;
grant execute on function public.ff_lobby_seat(integer,uuid,text),public.ff_in_lobby(text) to authenticated;
drop policy if exists "Flagfall lobby receive" on realtime.messages;
create policy "Flagfall lobby receive" on realtime.messages for select to authenticated
using (extension in ('broadcast','presence') and public.ff_in_lobby((select realtime.topic())));
drop policy if exists "Flagfall lobby send" on realtime.messages;
create policy "Flagfall lobby send" on realtime.messages for insert to authenticated
with check (extension in ('broadcast','presence') and public.ff_in_lobby((select realtime.topic())));
commit;
