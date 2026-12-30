-- Lootbag Legends: the server wallet (Roger, Dec 21, 2026). Stardust, owned cosmetics and the season pass of a
-- signed-in player, written only by the `wallet` Edge Function (supabase/functions/wallet/index.ts).
--
-- Set up, in this order:
--   1. Run this file once in Supabase after 0005: SQL Editor > New query > paste > Run. Safe to re-run.
--   2. (Since Dec 26 GitHub deploys the function with every release: .github/workflows/deploy.yml, README. By hand:)
--      Deploy the function: Edge Functions > Deploy a new function > Via Editor, name it `wallet`, paste the whole
--      of supabase/functions/wallet/index.ts over the sample and press Deploy. Leave "Verify JWT" on.
--      (With the Supabase CLI instead: supabase functions deploy wallet)
-- Until step 2 is done the game keeps saving the way it did before (player_saves), so the order of step 2 and the
-- game's own release does not matter. Once an account has a wallet here, the game spends only through the function.
--
-- One row per account. `data` is the function's own document ({ v, cosmetics, season, devices, applied }, see
-- src/game/walletActions.ts). Players can read their own row and cannot write it: the function writes with the
-- project's secret key, which skips row level security.

create table if not exists public.player_wallets (
  owner_id   uuid primary key references public.profiles (id) on delete cascade,
  data       jsonb not null check (pg_column_size(data) < 262144),
  -- Goes up by one with every write, so two devices writing at once can't overwrite each other.
  version    int not null default 1,
  updated_at timestamptz not null default now()
);

create or replace function public.player_wallets_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists player_wallets_touch on public.player_wallets;
create trigger player_wallets_touch before insert or update on public.player_wallets for each row execute function public.player_wallets_touch();

alter table public.player_wallets enable row level security;
drop policy if exists "players read own wallet" on public.player_wallets;
create policy "players read own wallet" on public.player_wallets for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.player_wallets from anon, authenticated;
grant select on public.player_wallets to authenticated;
grant all on public.player_wallets to service_role;
