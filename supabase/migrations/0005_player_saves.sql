-- Lootbag Legends: Stardust, cosmetics and champion mastery saved to the player's account (Roger, Dec 13, 2026).
-- Run once in Supabase after 0003: SQL Editor > New query > paste > Run. Safe to re-run.
--
-- One row per account. `data` is the game's own copy ({ v, cosmetics, mastery }, see src/game/cloudSave.ts);
-- the game merges it with each device's copy, so nothing here needs to understand it.
-- Only players with an account (a profiles row) sync; anonymous players keep everything on their device.

create table if not exists public.player_saves (
  owner_id   uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  data       jsonb not null check (pg_column_size(data) < 131072),
  updated_at timestamptz not null default now()
);

create or replace function public.player_saves_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists player_saves_touch on public.player_saves;
create trigger player_saves_touch before insert or update on public.player_saves for each row execute function public.player_saves_touch();

alter table public.player_saves enable row level security;
drop policy if exists "players read own save"   on public.player_saves;
drop policy if exists "players create own save" on public.player_saves;
drop policy if exists "players update own save" on public.player_saves;
-- Private: only the owner can see or change their save.
create policy "players read own save"   on public.player_saves for select to authenticated using (owner_id = (select auth.uid()));
create policy "players create own save" on public.player_saves for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "players update own save" on public.player_saves for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke delete, truncate on public.player_saves from anon, authenticated;
revoke all on public.player_saves from anon;
grant select, insert, update on public.player_saves to authenticated;
