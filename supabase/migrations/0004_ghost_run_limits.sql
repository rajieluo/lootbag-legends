-- Backpack Battler: abuse limits on ghost_runs (Roger, Dec 5 security audit).
-- Run once in Supabase after 0001 and 0002: SQL Editor > New query > paste > Run. Safe to re-run.
--
-- What it stops:
--   1. Storage spam: one player (anonymous account) can start at most 60 runs a day and keep at
--      most 2,000 runs in total, and a run holds at most 30 rounds and 128 KB. A normal run is 10-15 rounds.
--   2. Pool flooding: updated_at can't be in the future, so a forged run can't sit at the top of
--      "newest runs" (what the game loads) forever. created_at is set by the server.
--   3. Fake seed runs: players can only write runs marked source = 'player'. Seed runs can still be
--      added from the dashboard / SQL Editor (those bypass row-level security).
-- Mass sign-ups (a script making many anonymous accounts) are handled in the dashboard instead:
-- see the CAPTCHA and rate limit steps in the PR description.

-- Server-side checks on every write from the API. ---------------------------------------------
create or replace function public.ghost_runs_touch() returns trigger
language plpgsql set search_path = '' as $$
declare
  is_api boolean := coalesce(auth.role(), '') in ('anon', 'authenticated');
begin
  new.received_at := now();
  -- Browser clocks can be a little off, but never days ahead.
  new.updated_at := least(new.updated_at, now() + interval '5 minutes');
  -- First save is server time (the daily limit counts on it), and it never changes after that.
  if tg_op = 'INSERT' then new.created_at := now(); end if;
  if tg_op = 'UPDATE' then new.owner_id := old.owner_id; new.created_at := old.created_at; end if;

  if is_api then
    if new.rounds_played > 30 or new.last_round > 30
       or jsonb_typeof(new.data -> 'rounds') is distinct from 'object'
       or (select count(*) from jsonb_object_keys(new.data -> 'rounds')) > 30 then
      raise exception 'A run has at most 30 rounds.' using errcode = 'P0001';
    end if;
    -- A full real run is about 10-40 KB; the table allows 256 KB, players get 128 KB.
    if pg_column_size(new.data) > 131072 then
      raise exception 'Run data too large.' using errcode = 'P0001';
    end if;
    -- The game saves with an upsert, which runs this insert branch even when the row exists:
    -- only a brand-new run counts against the limits.
    if tg_op = 'INSERT' and not exists (select 1 from public.ghost_runs where run_id = new.run_id) then
      if (select count(*) from public.ghost_runs
          where owner_id = new.owner_id and created_at > now() - interval '1 day') >= 60 then
        raise exception 'Too many new runs today. Try again tomorrow.' using errcode = 'P0001';
      end if;
      if (select count(*) from public.ghost_runs where owner_id = new.owner_id) >= 2000 then
        raise exception 'Run limit reached for this player.' using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists ghost_runs_touch on public.ghost_runs;
create trigger ghost_runs_touch before insert or update on public.ghost_runs
  for each row execute function public.ghost_runs_touch();

-- Players can only write player runs. ---------------------------------------------------------
drop policy if exists "players insert own runs" on public.ghost_runs;
drop policy if exists "players update own runs" on public.ghost_runs;

create policy "players insert own runs" on public.ghost_runs
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and source = 'player');

create policy "players update own runs" on public.ghost_runs
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and source = 'player');

-- Existing rows with timestamps in the future (if any) are pulled back to now.
update public.ghost_runs set updated_at = now() where updated_at > now() + interval '5 minutes';
