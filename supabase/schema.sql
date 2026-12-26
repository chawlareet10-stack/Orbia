-- ============================================================================
-- Orbia — Supabase Schema, RLS Policies, Indexes & Realtime Setup
-- Project: Orbia Week 6 (https://fdfgudyzbyteqkslpaaj.supabase.co)
-- Run this in Supabase Dashboard -> SQL Editor (or via Supabase MCP / CLI).
--
-- Security notes:
--   1. No email addresses are stored in public tables (kept only in auth.users).
--   2. RLS is enabled on every public table.
--   3. Because "Grant API access to new tables automatically" is unchecked,
--      explicit least-privilege GRANTs are included below.
--   4. The signup trigger function lives in a non-exposed `private` schema.
-- ============================================================================

-- 1. Non-exposed private schema for internal triggers / helpers
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 2. Public player profiles (NO email column — safe for public leaderboard)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 2 and 48),
  initials text not null default 'EX' check (char_length(initials) between 1 and 2),
  total_score integer not null default 0 check (total_score >= 0),
  best_score integer not null default 0 check (best_score >= 0 and best_score <= 1000),
  total_completed integer not null default 0 check (total_completed >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_daily_date date,
  unlocked_lexicon text[] not null default array['ephemeral']::text[],
  saved_lexicon text[] not null default array[]::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Live leaderboard entries (append-only gameplay results)
create table if not exists public.leaderboard_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  puzzle_id text not null check (char_length(puzzle_id) between 1 and 64),
  mode text not null check (mode in ('daily', 'practice', 'lobby')),
  score integer not null check (score between 0 and 1000),
  rarity_pct numeric(5,2) check (rarity_pct is null or (rarity_pct >= 0 and rarity_pct <= 100)),
  time_used numeric(5,2) not null check (time_used >= 0 and time_used <= 120),
  tier text not null check (char_length(tier) between 1 and 40),
  played_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 4. Public lobbies for live multiplayer Orbit rounds
create table if not exists public.lobbies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{4,10}$'),
  name text not null check (char_length(trim(name)) between 3 and 48),
  puzzle_id text not null check (char_length(puzzle_id) between 1 and 64),
  host_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
  max_players integer not null default 8 check (max_players between 2 and 24),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Lobby participants & live round scores
create table if not exists public.lobby_members (
  lobby_id uuid not null references public.lobbies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 48),
  initials text not null default 'EX' check (char_length(initials) between 1 and 2),
  score integer check (score is null or (score between 0 and 1000)),
  time_used numeric(5,2) check (time_used is null or (time_used >= 0 and time_used <= 120)),
  status text not null default 'ready' check (status in ('ready', 'playing', 'submitted')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (lobby_id, user_id)
);

-- 6. Indexes for fast leaderboard & lobby queries
create index if not exists idx_leaderboard_daily_rank
  on public.leaderboard_entries (played_date desc, score desc, time_used asc);

create index if not exists idx_leaderboard_mode_rank
  on public.leaderboard_entries (mode, score desc, created_at desc);

create index if not exists idx_leaderboard_user_created
  on public.leaderboard_entries (user_id, created_at desc);

create index if not exists idx_profiles_alltime_rank
  on public.profiles (total_score desc, best_score desc, current_streak desc);

create index if not exists idx_lobbies_public_status
  on public.lobbies (is_public, status, updated_at desc)
  where is_public = true and status in ('open', 'in_progress');

create index if not exists idx_lobbies_host_id
  on public.lobbies (host_id);

create index if not exists idx_lobby_members_user_id
  on public.lobby_members (user_id);

-- 7. Trigger: auto-update updated_at timestamps
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists trg_lobbies_updated_at on public.lobbies;
create trigger trg_lobbies_updated_at
  before update on public.lobbies
  for each row execute function private.set_updated_at();

drop trigger if exists trg_lobby_members_updated_at on public.lobby_members;
create trigger trg_lobby_members_updated_at
  before update on public.lobby_members
  for each row execute function private.set_updated_at();

-- 8. Trigger: automatically create a public.profiles row on Auth signup
-- Note: display_name is strictly for UI display, never authorization.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_initials text;
  v_parts text[];
begin
  v_name := trim(coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    split_part(coalesce(new.email, 'Explorer'), '@', 1)
  ));
  v_name := left(regexp_replace(v_name, '\s+', ' ', 'g'), 48);
  if char_length(v_name) < 2 then
    v_name := 'Explorer';
  end if;

  v_parts := string_to_array(v_name, ' ');
  if array_length(v_parts, 1) >= 2 then
    v_initials := upper(left(v_parts[1], 1) || left(v_parts[array_length(v_parts, 1)], 1));
  else
    v_initials := upper(left(v_name, 2));
  end if;

  insert into public.profiles (id, display_name, initials)
  values (new.id, v_name, v_initials)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 9. Helper view for leaderboard rows with player names (security_invoker = true!)
create or replace view public.v_leaderboard
with (security_invoker = true) as
select
  le.id,
  le.user_id,
  p.display_name,
  p.initials,
  p.current_streak,
  le.puzzle_id,
  le.mode,
  le.score,
  le.rarity_pct,
  le.time_used,
  le.tier,
  le.played_date,
  le.created_at
from public.leaderboard_entries le
join public.profiles p on p.id = le.user_id;

-- 10. Enable Row Level Security on every exposed table
alter table public.profiles enable row level security;
alter table public.leaderboard_entries enable row level security;
alter table public.lobbies enable row level security;
alter table public.lobby_members enable row level security;

-- 11. RLS Policies — profiles
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 12. RLS Policies — leaderboard_entries
drop policy if exists "leaderboard_select_public" on public.leaderboard_entries;
create policy "leaderboard_select_public"
  on public.leaderboard_entries for select
  to anon, authenticated
  using (true);

drop policy if exists "leaderboard_insert_own" on public.leaderboard_entries;
create policy "leaderboard_insert_own"
  on public.leaderboard_entries for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 13. RLS Policies — lobbies
drop policy if exists "lobbies_select_public_or_host" on public.lobbies;
create policy "lobbies_select_public_or_host"
  on public.lobbies for select
  to anon, authenticated
  using (is_public = true or (select auth.uid()) = host_id);

drop policy if exists "lobbies_insert_host" on public.lobbies;
create policy "lobbies_insert_host"
  on public.lobbies for insert
  to authenticated
  with check ((select auth.uid()) = host_id);

drop policy if exists "lobbies_update_host" on public.lobbies;
create policy "lobbies_update_host"
  on public.lobbies for update
  to authenticated
  using ((select auth.uid()) = host_id)
  with check ((select auth.uid()) = host_id);

drop policy if exists "lobbies_delete_host" on public.lobbies;
create policy "lobbies_delete_host"
  on public.lobbies for delete
  to authenticated
  using ((select auth.uid()) = host_id);

-- 14. RLS Policies — lobby_members
drop policy if exists "lobby_members_select_public" on public.lobby_members;
create policy "lobby_members_select_public"
  on public.lobby_members for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.lobbies l
      where l.id = lobby_id
        and (l.is_public = true or l.host_id = (select auth.uid()))
    )
  );

drop policy if exists "lobby_members_insert_own" on public.lobby_members;
create policy "lobby_members_insert_own"
  on public.lobby_members for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.lobbies l
      where l.id = lobby_id
        and l.is_public = true
        and l.status in ('open', 'in_progress')
    )
  );

drop policy if exists "lobby_members_update_own" on public.lobby_members;
create policy "lobby_members_update_own"
  on public.lobby_members for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "lobby_members_delete_own_or_host" on public.lobby_members;
create policy "lobby_members_delete_own_or_host"
  on public.lobby_members for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.lobbies l
      where l.id = lobby_id
        and l.host_id = (select auth.uid())
    )
  );

-- 15. Explicit Data API Grants (least privilege)
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select on public.leaderboard_entries to anon, authenticated;
grant insert on public.leaderboard_entries to authenticated;
grant usage, select on sequence public.leaderboard_entries_id_seq to authenticated;

grant select on public.v_leaderboard to anon, authenticated;

grant select on public.lobbies to anon, authenticated;
grant insert, update, delete on public.lobbies to authenticated;

grant select on public.lobby_members to anon, authenticated;
grant insert, update, delete on public.lobby_members to authenticated;

-- 16. Enable Supabase Realtime for live leaderboard & public lobbies
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'leaderboard_entries'
  ) then
    alter publication supabase_realtime add table public.leaderboard_entries;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'lobbies'
  ) then
    alter publication supabase_realtime add table public.lobbies;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'lobby_members'
  ) then
    alter publication supabase_realtime add table public.lobby_members;
  end if;
end;
$$;
