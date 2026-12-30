-- Lootbag Legends: limits on uploads (Roger, Dec 26, 2026 security review).
-- Run once in Supabase after 0009: SQL Editor > New query > paste > Run. Safe to re-run.
-- (Re-running 0003 or 0004 brings their older functions back: run this file again after them.)
--
-- What it stops:
--   1. Filling the database with challenge results: a player can post at most 100 a day and 1,000 in total, with
--      short texts and sensible numbers. created_at is server time.
--   2. Ghosts under someone else's name: the owner and run id inside a run's data always match the row's own.
--   3. Oversized text columns on runs and saved runs, and getting past the limits by sending many at once.

-- 1. Challenge results. ------------------------------------------------------------------------
create or replace function public.challenge_results_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at := now(); -- the daily limit counts on it
  if char_length(new.champion) > 40 or new.wins not between 0 and 50 or new.lives not between 0 and 50
     or new.target not between 0 and 50 then
    raise exception 'Not a valid challenge result.' using errcode = 'P0001';
  end if;
  new.target := round(new.target, 2);
  -- One insert at a time per player, so many at once can't slip past the counts.
  perform pg_advisory_xact_lock(hashtextextended(new.player_id::text, 1));
  if (select count(*) from public.challenge_results
      where player_id = new.player_id and created_at > now() - interval '1 day') >= 100 then
    raise exception 'Too many challenge results today. Try again tomorrow.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.challenge_results where player_id = new.player_id) >= 1000 then
    raise exception 'Challenge result limit reached for this player.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create index if not exists challenge_results_player_idx on public.challenge_results (player_id, created_at desc);
drop trigger if exists challenge_results_limit on public.challenge_results;
create trigger challenge_results_limit before insert on public.challenge_results
  for each row execute function public.challenge_results_limit();

-- 2 and 3. Runs: the 0004 checks, plus the owner and id inside data, text lengths and the lock. ----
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
    if char_length(new.champion) > 40 or char_length(new.build) > 40 then
      raise exception 'Not a valid run.' using errcode = 'P0001';
    end if;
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
      perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 2));
      if (select count(*) from public.ghost_runs
          where owner_id = new.owner_id and created_at > now() - interval '1 day') >= 60 then
        raise exception 'Too many new runs today. Try again tomorrow.' using errcode = 'P0001';
      end if;
      if (select count(*) from public.ghost_runs where owner_id = new.owner_id) >= 2000 then
        raise exception 'Run limit reached for this player.' using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- The game shows whose run it is from data, so a run can't claim another player or another run's id.
  if jsonb_typeof(new.data) = 'object' then
    new.data := new.data || jsonb_build_object('runId', new.run_id, 'ownerId', new.owner_id);
  end if;
  return new;
end $$;

-- Runs stored before this file whose data names another owner or id are put right (by the trigger above).
update public.ghost_runs set data = data
where jsonb_typeof(data) = 'object'
  and (data ->> 'runId' is distinct from run_id or data ->> 'ownerId' is distinct from owner_id::text);

-- 3. Saved runs: still up to 5 per player. -----------------------------------------------------
create or replace function public.saved_ghosts_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if char_length(new.run_id) > 80 or char_length(new.champion) > 40 or char_length(new.build) > 40 then
    raise exception 'Not a valid run.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 3));
  if (select count(*) from public.saved_ghosts where owner_id = new.owner_id) >= 5 then
    raise exception 'You can keep up to 5 runs on your profile. Delete one first.' using errcode = 'P0001';
  end if;
  return new;
end $$;
