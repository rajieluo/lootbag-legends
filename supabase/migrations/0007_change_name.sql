-- Lootbag Legends: players can change their name (Roger, Dec 22, 2026).
-- Run once in Supabase after 0003: SQL Editor > New query > paste > Run. Safe to re-run.
--
-- The account's id never changes, and saved runs, stats, challenges and Stardust are all tied to it, so they stay
-- put. Only the username column can be updated, only on your own row. The rules from 0003 still hold: 3 to 18
-- letters, numbers and single spaces, and no two players share a name (upper and lower case count as the same).

grant update (username) on public.profiles to authenticated;
drop policy if exists "players rename own profile" on public.profiles;
create policy "players rename own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
