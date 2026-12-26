-- Apply after schema.sql, before enabling anonymous sign-ins.
-- Room access stays available, but anonymous sessions cannot read or write player saves.
begin;
drop policy if exists "Flagfall saves require a permanent account" on public.player_saves;
create policy "Flagfall saves require a permanent account" on public.player_saves
as restrictive for all to authenticated
using (not coalesce((select auth.jwt()->>'is_anonymous')::boolean,false))
with check (not coalesce((select auth.jwt()->>'is_anonymous')::boolean,false));
commit;
