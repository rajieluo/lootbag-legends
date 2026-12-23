-- Lootbag Legends: ghosts wear their owner's current cosmetics (Roger, Dec 23, 2026).
-- Run once in Supabase after 0006: SQL Editor > New query > paste > Run. Safe to re-run.
--
-- One public row per player (guests too) with the ids of what they have equipped, and nothing else: Stardust, owned
-- cosmetics and mastery stay private in player_saves and player_wallets. The game writes a player's own row when
-- their equipped set changes and reads the rows of the ghosts' owners (src/game/ghostLooks.ts).

create table if not exists public.player_looks (
  owner_id   uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  worn       jsonb not null check (jsonb_typeof(worn) = 'object' and pg_column_size(worn) < 8192),
  updated_at timestamptz not null default now()
);

create or replace function public.player_looks_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists player_looks_touch on public.player_looks;
create trigger player_looks_touch before insert or update on public.player_looks for each row execute function public.player_looks_touch();

alter table public.player_looks enable row level security;
drop policy if exists "anyone can read looks"    on public.player_looks;
drop policy if exists "players create own looks" on public.player_looks;
drop policy if exists "players update own looks" on public.player_looks;
create policy "anyone can read looks" on public.player_looks for select to anon, authenticated using (true);
create policy "players create own looks" on public.player_looks for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "players update own looks" on public.player_looks for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.player_looks from anon, authenticated;
grant select on public.player_looks to anon, authenticated;
grant insert, update on public.player_looks to authenticated;

-- Start with what every account has equipped in its save now, so their ghosts are dressed before they next play.
-- (Mastery frames that go on by themselves, and guests, follow when the player next opens the game.)
insert into public.player_looks (owner_id, worn)
select s.owner_id, jsonb_object_agg(e.key, e.value)
from public.player_saves s
left join public.player_wallets w on w.owner_id = s.owner_id
cross join lateral jsonb_each(
  case when jsonb_typeof(s.data #> '{cosmetics,equipped}') = 'object' then s.data #> '{cosmetics,equipped}' else '{}'::jsonb end
) as e(key, value)
where jsonb_typeof(e.value) = 'string' and e.key <> 'floor'
  and (e.key like 'frame:%'
       or coalesce(w.data #> '{cosmetics,owned}', s.data #> '{cosmetics,owned}', '[]'::jsonb) @> jsonb_build_array(e.value))
group by s.owner_id
on conflict (owner_id) do nothing;
