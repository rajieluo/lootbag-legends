-- Lootbag Legends: names can change and can be shared, ids stay (Roger, Dec 22, 2026).
-- Run once in Supabase after 0003: SQL Editor > New query > paste > Run. Safe to re-run.
--
-- An account's id never changes, and saved runs, stats, challenges and Stardust are all tied to it. The name is only a
-- label: a player can change their own, and two players can have the same one. So people can still find each other,
-- every account also gets a short number that never changes and that nobody else has: Roger#4821.

-- The number, given by the database. Players can't pick or change it.
alter table public.profiles add column if not exists tag int;

create or replace function public.profiles_set_tag() returns trigger
language plpgsql set search_path = '' as $$
declare
  tries int := 0;
  low   int := 1000;
begin
  loop
    new.tag := low + floor(random() * low * 9)::int;
    exit when not exists (select 1 from public.profiles where tag = new.tag);
    tries := tries + 1;
    -- 4 digits are getting full: move on to 5, then 6.
    if tries % 20 = 0 and low < 10000000 then low := low * 10; end if;
  end loop;
  return new;
end $$;
drop trigger if exists profiles_set_tag on public.profiles;
create trigger profiles_set_tag before insert on public.profiles for each row execute function public.profiles_set_tag();

-- Numbers for the accounts that exist already, one at a time so none repeat.
do $$
declare
  p uuid;
  n int;
begin
  for p in select id from public.profiles where tag is null loop
    loop
      n := 1000 + floor(random() * 9000)::int;
      exit when not exists (select 1 from public.profiles where tag = n);
    end loop;
    update public.profiles set tag = n where id = p;
  end loop;
end $$;
alter table public.profiles alter column tag set not null;
create unique index if not exists profiles_tag_key on public.profiles (tag);

-- Names no longer have to be unique. The index keeps its name, so re-running 0003 doesn't bring the old rule back.
drop index if exists public.profiles_username_key;
create index profiles_username_key on public.profiles (lower(username));

-- A player can change their own name, and nothing else.
grant update (username) on public.profiles to authenticated;
drop policy if exists "players rename own profile" on public.profiles;
create policy "players rename own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
