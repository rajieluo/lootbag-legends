-- Lootbag Legends: how a player's ghosts do against other players (Roger, Dec 24, 2026).
-- Run once in Supabase after 0008: SQL Editor > New query > paste > Run. Safe to re-run.
--
-- Every fight against a ghost is already saved in the fighter's run (ghost_runs.data -> rounds -> <n> -> fight,
-- see 0002). This keeps one small row per such fight, filed under the ghost's owner, so a player can ask how
-- their past runs are doing without reading everyone's runs. Fights saved before today are added at the end.
--
-- - Rows are written only by the trigger below. Players can't write them, and read only their own totals through
--   my_ghosts() (src/game/ghostResults.ts).
-- - Fights against your own ghosts don't count.
-- - fought_at is the server's clock, so a day's ghost wins never change once the day is over: the game pays
--   Stardust for them once per finished day.

create table if not exists public.ghost_fights (
  fighter_run   text not null references public.ghost_runs (run_id) on delete cascade,
  round         int  not null,
  fighter_id    uuid not null,
  champion      text not null,      -- the fighter's
  ghost_run     text not null references public.ghost_runs (run_id) on delete cascade,
  owner_id      uuid not null,      -- the ghost's owner
  ghost_won     boolean not null,
  fought_at     timestamptz not null default now(),
  primary key (fighter_run, round)
);
create index if not exists ghost_fights_owner_idx on public.ghost_fights (owner_id, fought_at desc);
create index if not exists ghost_fights_ghost_idx on public.ghost_fights (ghost_run);

alter table public.ghost_fights enable row level security;
revoke all on public.ghost_fights from anon, authenticated;

-- The ghost fights in one stored run. The run is the fighter's upload, so anything malformed is skipped.
create or replace function public.ghost_fights_in(run public.ghost_runs)
returns table (round int, ghost_run text, owner_id uuid, ghost_won boolean, played_at timestamptz)
language sql stable set search_path = '' as $$
  select g.key::int, t.run_id, t.owner_id, not (g.value ->> 'won')::boolean,
         case when g.value ->> 'at' ~ '^[0-9]{12,13}$' then to_timestamp((g.value ->> 'at')::bigint / 1000.0) end
  from jsonb_each(case when jsonb_typeof(run.data -> 'rounds') = 'object' then run.data -> 'rounds' else '{}'::jsonb end) as g(key, value)
  join public.ghost_runs t on t.run_id = g.value #>> '{fight,opp,runId}'
  where g.key ~ '^[0-9]{1,2}$'
    and g.value #>> '{fight,opp,kind}' = 'ghost'
    and jsonb_typeof(g.value -> 'won') = 'boolean'
    and t.owner_id <> run.owner_id
$$;

create or replace function public.ghost_fights_log() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ghost_fights (fighter_run, round, fighter_id, champion, ghost_run, owner_id, ghost_won)
  select new.run_id, f.round, new.owner_id, new.champion, f.ghost_run, f.owner_id, f.ghost_won
  from public.ghost_fights_in(new) f
  on conflict do nothing;
  return null;
exception when others then
  -- Saving the run matters more than counting this fight.
  raise warning 'ghost_fights_log: %', sqlerrm;
  return null;
end $$;
drop trigger if exists ghost_fights_log on public.ghost_runs;
create trigger ghost_fights_log after insert or update on public.ghost_runs
  for each row execute function public.ghost_fights_log();

-- Everything the "Your ghosts" screen shows, for whoever is asking (guests too):
--   wins, fights   lifetime totals
--   runs           the 100 past runs fought most recently, with each one's record as a ghost
--   recent         the last 40 fights
--   days           ghost wins per UTC day, for the last 15 days (today included), for the Stardust reward
--   today          the server's UTC date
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
    select (fought_at at time zone 'utc')::date as day, count(*) as wins
    from mine where ghost_won and (fought_at at time zone 'utc')::date > (now() at time zone 'utc')::date - 15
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

revoke all on function public.ghost_fights_in(public.ghost_runs) from public, anon, authenticated;
revoke all on function public.ghost_fights_log() from public, anon, authenticated;
revoke all on function public.my_ghosts() from public, anon;
grant execute on function public.my_ghosts() to authenticated;

-- Fights saved before this file was run, dated by the fighter's device (never in the future).
insert into public.ghost_fights (fighter_run, round, fighter_id, champion, ghost_run, owner_id, ghost_won, fought_at)
select r.run_id, f.round, r.owner_id, r.champion, f.ghost_run, f.owner_id, f.ghost_won,
       least(coalesce(f.played_at, r.updated_at), now())
from public.ghost_runs r
cross join lateral public.ghost_fights_in(r) f
on conflict do nothing;
