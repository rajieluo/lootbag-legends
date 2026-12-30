-- Lootbag Legends: Stardust, mastery and cosmetics only from runs the server has checked (Roger, Dec 26, 2026).
-- Run once in Supabase after 0010, right before the game update that needs it goes live: SQL Editor > New query >
-- paste > Run. Safe to re-run: step 1 only ever happens the first time.
--
-- Until now the wallet function believed what the game said it had earned. From now on it plays every run again itself
-- (src/server/) and this file closes the other ways in:
--   1. Takes one picture of what every player has on record. Progress from before today comes from this picture only,
--      never again from a player's device.
--   2. Guests get a server wallet too.
--   3. What a player wears is written by the function, which knows what they own.
--   4. Only runs the server has checked become opponents, with the boards the server saw, so nobody can upload weak
--      opponents for themselves. Runs finished before today stay opponents.
--   5. Ghost wins pay only when they come from a checked run.

-- 1. The picture. ---------------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.wallet_legacy') is null then
    create table public.wallet_legacy (
      owner_id uuid primary key references auth.users (id) on delete cascade,
      save     jsonb,    -- the account's save (player_saves)
      worn     jsonb,    -- what they had equipped (player_looks)
      runs     jsonb not null default '[]'::jsonb,  -- their finished runs
      taken_at timestamptz not null default now()
    );
    alter table public.wallet_legacy enable row level security;
    insert into public.wallet_legacy (owner_id, save, worn, runs)
    select u.id, s.data, l.worn, coalesce(r.runs, '[]'::jsonb)
    from auth.users u
    left join public.player_saves s on s.owner_id = u.id
    left join public.player_looks l on l.owner_id = u.id
    left join (
      select owner_id, jsonb_agg(jsonb_build_object('champion', champion, 'wins', wins, 'lives', lives,
               'day', data #>> '{daily,day}', 'at', created_at) order by created_at) as runs
      from public.ghost_runs where done and source = 'player' group by owner_id
    ) r on r.owner_id = u.id
    where s.owner_id is not null or l.owner_id is not null or r.owner_id is not null;
  end if;
end $$;
revoke all on public.wallet_legacy from anon, authenticated;
grant select on public.wallet_legacy to service_role;

-- 2. Wallets for guests: the row belongs to the player, with or without a profile. ------------------
alter table public.player_wallets drop constraint if exists player_wallets_owner_id_fkey;
alter table public.player_wallets add constraint player_wallets_owner_id_fkey
  foreign key (owner_id) references auth.users (id) on delete cascade;

-- 3. Worn cosmetics: everyone reads, only the function writes. ---------------------------------------
drop policy if exists "players create own looks" on public.player_looks;
drop policy if exists "players update own looks" on public.player_looks;
revoke insert, update, delete, truncate on public.player_looks from anon, authenticated;
grant select, insert, update on public.player_looks to service_role;

-- 4. Opponents. ------------------------------------------------------------------------------------
-- When the server checked the run. Finished runs from before today count as they are.
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ghost_runs' and column_name = 'checked_at') then
    alter table public.ghost_runs add column checked_at timestamptz;
    update public.ghost_runs set checked_at = updated_at where done;
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'saved_ghosts' and column_name = 'checked_at') then
    alter table public.saved_ghosts add column checked_at timestamptz;
    update public.saved_ghosts set checked_at = created_at;
  end if;
end $$;
create index if not exists ghost_runs_checked_idx on public.ghost_runs (updated_at desc) where checked_at is not null;

-- A player can't mark a run checked, and once it is, only the notes on its fights (their numbers) can still be added.
create or replace function public.ghost_runs_keep_checked() returns trigger
language plpgsql set search_path = '' as $$
declare
  k text;
  was jsonb;
  sent jsonb;
  rounds jsonb := '{}'::jsonb;
begin
  if coalesce(auth.role(), '') not in ('anon', 'authenticated') then return new; end if;
  if tg_op = 'INSERT' then new.checked_at := null; return new; end if;
  new.checked_at := old.checked_at;
  if old.checked_at is null then return new; end if;
  if jsonb_typeof(new.data) is distinct from 'object' or jsonb_typeof(new.data -> 'rounds') is distinct from 'object' then return old; end if;
  for k, was in select * from jsonb_each(old.data -> 'rounds') loop
    sent := new.data -> 'rounds' -> k;
    rounds := rounds || jsonb_build_object(k, case when jsonb_typeof(sent) = 'object' and jsonb_typeof(was) = 'object' then sent || (was - 'fight') else was end);
  end loop;
  new.data := (new.data - 'daily') || (old.data - 'playerName') || jsonb_build_object('rounds', rounds);
  new.champion := old.champion; new.build := old.build; new.source := old.source;
  new.rounds_played := old.rounds_played; new.last_round := old.last_round; new.wins := old.wins; new.lives := old.lives;
  new.done := old.done; new.won := old.won; new.updated_at := old.updated_at;
  return new;
end $$;
-- Runs before ghost_runs_touch (triggers go by name), which checks the size of the result.
drop trigger if exists ghost_runs_keep_checked on public.ghost_runs;
create trigger ghost_runs_keep_checked before insert or update on public.ghost_runs
  for each row execute function public.ghost_runs_keep_checked();

create or replace function public.saved_ghosts_unchecked() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then new.checked_at := null; end if;
  return new;
end $$;
drop trigger if exists saved_ghosts_unchecked on public.saved_ghosts;
create trigger saved_ghosts_unchecked before insert on public.saved_ghosts
  for each row execute function public.saved_ghosts_unchecked();

-- The function reports a run it has checked: its rounds { "<n>": { round, wins, lives, board, won } } replace the uploaded
-- ones, and it becomes an opponent. `owners`: the player, and guests that joined them.
create or replace function public.settle_run(run text, owners uuid[], champ text, day text, twist text, rounds jsonb, end_wins int, end_lives int, over boolean) returns void
language sql security definer set search_path = '' as $$
  update public.ghost_runs g set
    checked_at = now(), champion = champ, wins = end_wins, lives = end_lives, done = over, won = over and end_wins >= 10,
    rounds_played = (select count(*) from jsonb_object_keys(settle_run.rounds)),
    last_round = (select coalesce(max(k::int), 0) from jsonb_object_keys(settle_run.rounds) k),
    data = (g.data - 'daily' - 'done' - 'finalWins')
      || jsonb_build_object('championId', champ, 'rounds', (
        select coalesce(jsonb_object_agg(r.key, case when jsonb_typeof(g.data -> 'rounds' -> r.key) = 'object' then g.data -> 'rounds' -> r.key else '{}'::jsonb end || r.value), '{}'::jsonb)
        from jsonb_each(settle_run.rounds) r))
      || case when day is null then '{}'::jsonb else jsonb_build_object('daily', jsonb_build_object('day', day, 'twist', twist)) end
      || case when over then jsonb_build_object('done', true, 'finalWins', end_wins) else '{}'::jsonb end
  where g.run_id = run and g.owner_id = any (owners) and g.checked_at is null
$$;

-- 5. Ghost wins. -----------------------------------------------------------------------------------
-- When the server checked the fight. Fights from before today count as they were.
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ghost_fights' and column_name = 'checked_at') then
    alter table public.ghost_fights add column checked_at timestamptz;
    update public.ghost_fights set checked_at = fought_at;
  end if;
end $$;
create index if not exists ghost_fights_checked_idx on public.ghost_fights (owner_id, checked_at desc) where ghost_won;

-- The function reports the fights of a run it has checked: [{ round, ghost, won }], `won` by the fighter.
create or replace function public.record_ghost_fights(run text, fighter uuid, champ text, fights jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.ghost_fights as t (fighter_run, round, fighter_id, champion, ghost_run, owner_id, ghost_won, checked_at)
  select r.run_id, (f ->> 'round')::int, fighter, champ, g.run_id, g.owner_id, not (f ->> 'won')::boolean, now()
  from jsonb_array_elements(fights) f
  join public.ghost_runs g on g.run_id = f ->> 'ghost'
  join public.ghost_runs r on r.run_id = run
  where g.owner_id <> fighter and r.owner_id <> g.owner_id
  on conflict (fighter_run, round) do update
    set ghost_run = excluded.ghost_run, owner_id = excluded.owner_id, ghost_won = excluded.ghost_won, checked_at = now()
    where t.checked_at is null
$$;

-- Ghost wins per finished UTC day of the last 14, for the Stardust reward. A win counts on the day it was checked, so a
-- finished day never changes.
create or replace function public.ghost_wins(owner uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'wins', d.wins) order by d.day), '[]'::jsonb)
  from (
    select (checked_at at time zone 'utc')::date as day, count(*) as wins
    from public.ghost_fights
    where owner_id = owner and ghost_won
      and checked_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc' - interval '14 days'
      and checked_at < date_trunc('day', now() at time zone 'utc') at time zone 'utc'
    group by 1
  ) d
$$;

-- The "Your ghosts" screen: as in 0009, with the reward days counted from checked fights.
create or replace function public.my_ghosts() returns jsonb
language sql stable security definer set search_path = '' as $$
  with mine as (
    select * from public.ghost_fights where owner_id = (select auth.uid())
  ), runs as (
    select m.ghost_run, count(*) filter (where m.ghost_won) as wins, count(*) as fights, max(m.fought_at) as last_at
    from mine m group by 1 order by last_at desc limit 100
  ), recent as (
    select * from mine order by fought_at desc, round desc limit 40
  ), days as (
    select (checked_at at time zone 'utc')::date as day, count(*) as wins
    from mine where ghost_won and (checked_at at time zone 'utc')::date > (now() at time zone 'utc')::date - 15
    group by 1
  )
  select jsonb_build_object(
    'wins', (select count(*) from mine where ghost_won),
    'fights', (select count(*) from mine),
    'today', (now() at time zone 'utc')::date,
    'runs', coalesce((select jsonb_agg(jsonb_build_object(
        'runId', r.ghost_run, 'champion', g.champion, 'runWins', g.wins, 'playedAt', g.created_at,
        'wins', r.wins, 'fights', r.fights) order by r.last_at desc)
      from runs r join public.ghost_runs g on g.run_id = r.ghost_run), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object(
        'name', coalesce(p.username, f.data ->> 'playerName'), 'champion', c.champion, 'round', c.round,
        'ghost', g.champion, 'won', c.ghost_won, 'at', c.fought_at) order by c.fought_at desc, c.round desc)
      from recent c
      join public.ghost_runs f on f.run_id = c.fighter_run
      join public.ghost_runs g on g.run_id = c.ghost_run
      left join public.profiles p on p.id = c.fighter_id), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'wins', d.wins) order by d.day) from days d), '[]'::jsonb)
  )
$$;

revoke all on function public.settle_run(text, uuid[], text, text, text, jsonb, int, int, boolean) from public, anon, authenticated;
grant execute on function public.settle_run(text, uuid[], text, text, text, jsonb, int, int, boolean) to service_role;
revoke all on function public.record_ghost_fights(text, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.ghost_wins(uuid) from public, anon, authenticated;
revoke all on function public.my_ghosts() from public, anon;
grant execute on function public.record_ghost_fights(text, uuid, text, jsonb) to service_role;
grant execute on function public.ghost_wins(uuid) to service_role;
grant execute on function public.my_ghosts() to authenticated;

-- Runs the server refused, to tell a bug from a cheater. Only the function writes it; nobody reads it from the game.
create table if not exists public.wallet_refusals (
  id         bigint generated always as identity primary key,
  owner_id   uuid not null references auth.users (id) on delete cascade,
  run_id     text not null,
  reason     text not null,
  run        jsonb,
  created_at timestamptz not null default now()
);
create index if not exists wallet_refusals_owner_idx on public.wallet_refusals (owner_id, id desc);
alter table public.wallet_refusals enable row level security;
revoke all on public.wallet_refusals from anon, authenticated;
grant select, insert, delete on public.wallet_refusals to service_role;

-- Only the 20 latest per player and 5,000 in all are kept, so nobody can fill the database with them.
create or replace function public.wallet_refusals_trim() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.wallet_refusals where owner_id = new.owner_id
    and id <= (select id from public.wallet_refusals where owner_id = new.owner_id order by id desc offset 20 limit 1);
  delete from public.wallet_refusals where id <= new.id - 5000;
  return null;
end $$;
drop trigger if exists wallet_refusals_trim on public.wallet_refusals;
create trigger wallet_refusals_trim after insert on public.wallet_refusals
  for each row execute function public.wallet_refusals_trim();
revoke all on function public.wallet_refusals_trim() from public, anon, authenticated;
