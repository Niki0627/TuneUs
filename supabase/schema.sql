-- ============================================================
-- TuneUs Database Schema (Idempotent / Multi-run safe)
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- ============================================================
-- STEP 1: CREATE ALL TABLES (IF NOT EXISTS)
-- ============================================================

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  bio text,
  created_at timestamptz default now()
);

-- 2. Rooms
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  owner_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now()
);

-- 3. Room Members
create table if not exists public.room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  role text default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz default now(),
  unique(room_id, user_id)
);

-- 4. Room State (single row per room)
create table if not exists public.room_state (
  room_id uuid references public.rooms(id) on delete cascade primary key,
  current_song jsonb,
  position_ms bigint default 0,
  is_playing boolean default false,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz default now()
);

-- 5. Queue Tracks
create table if not exists public.queue_tracks (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete cascade,
  song jsonb not null,
  added_by uuid references public.profiles(id),
  position int not null default 0,
  votes int default 0,
  created_at timestamptz default now()
);

-- 6. Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id),
  content text not null,
  reply_to uuid references public.messages(id),
  created_at timestamptz default now()
);

-- 7. Memories
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete cascade,
  song jsonb not null,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- ============================================================
-- STEP 2: ENABLE ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_state enable row level security;
alter table public.queue_tracks enable row level security;
alter table public.messages enable row level security;
alter table public.memories enable row level security;

-- ============================================================
-- STEP 3: CLEAN UP EXISTING POLICIES (TO PREVENT ALREADY EXISTS ERRORS)
-- ============================================================

drop policy if exists "profiles_public_read" on public.profiles;
drop policy if exists "profiles_self_write" on public.profiles;
drop policy if exists "profiles_self_update" on public.profiles;

drop policy if exists "rooms_member_read" on public.rooms;
drop policy if exists "rooms_owner_insert" on public.rooms;
drop policy if exists "rooms_owner_delete" on public.rooms;
drop policy if exists "rooms_owner_update" on public.rooms;

drop policy if exists "room_members_read" on public.room_members;
drop policy if exists "room_members_insert" on public.room_members;
drop policy if exists "room_members_delete_self" on public.room_members;

drop policy if exists "room_state_read" on public.room_state;
drop policy if exists "room_state_upsert" on public.room_state;
drop policy if exists "room_state_update" on public.room_state;

drop policy if exists "queue_member_read" on public.queue_tracks;
drop policy if exists "queue_member_insert" on public.queue_tracks;
drop policy if exists "queue_member_update" on public.queue_tracks;
drop policy if exists "queue_member_delete" on public.queue_tracks;

drop policy if exists "messages_member_read" on public.messages;
drop policy if exists "messages_member_insert" on public.messages;

drop policy if exists "memories_member_read" on public.memories;
drop policy if exists "memories_member_insert" on public.memories;

-- ============================================================
-- STEP 4: CREATE POLICIES (WITH DIRECT SUBQUERIES)
-- ============================================================

-- profiles
create policy "profiles_public_read"
  on public.profiles for select using (true);

create policy "profiles_self_write"
  on public.profiles for insert with check (auth.uid() = id);

create policy "profiles_self_update"
  on public.profiles for update using (auth.uid() = id);

-- rooms
create policy "rooms_member_read"
  on public.rooms for select
  using (auth.uid() is not null);

create policy "rooms_owner_insert"
  on public.rooms for insert
  with check (auth.uid() = owner_id);

create policy "rooms_owner_delete"
  on public.rooms for delete
  using (auth.uid() = owner_id);

create policy "rooms_owner_update"
  on public.rooms for update
  using (auth.uid() = owner_id);

-- room_members
create policy "room_members_read"
  on public.room_members for select
  using (auth.uid() is not null);

create policy "room_members_insert"
  on public.room_members for insert
  with check (auth.uid() = user_id);

create policy "room_members_delete_self"
  on public.room_members for delete
  using (auth.uid() = user_id);

-- room_state
create policy "room_state_read"
  on public.room_state for select
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = room_state.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "room_state_upsert"
  on public.room_state for insert
  with check (
    exists (
      select 1 from public.room_members
      where room_members.room_id = room_state.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "room_state_update"
  on public.room_state for update
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = room_state.room_id and room_members.user_id = auth.uid()
    )
  );

-- queue_tracks
create policy "queue_member_read"
  on public.queue_tracks for select
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = queue_tracks.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "queue_member_insert"
  on public.queue_tracks for insert
  with check (
    exists (
      select 1 from public.room_members
      where room_members.room_id = queue_tracks.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "queue_member_update"
  on public.queue_tracks for update
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = queue_tracks.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "queue_member_delete"
  on public.queue_tracks for delete
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = queue_tracks.room_id and room_members.user_id = auth.uid()
    )
  );

-- messages
create policy "messages_member_read"
  on public.messages for select
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = messages.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "messages_member_insert"
  on public.messages for insert
  with check (
    exists (
      select 1 from public.room_members
      where room_members.room_id = messages.room_id and room_members.user_id = auth.uid()
    )
    and auth.uid() = user_id
  );

-- memories
create policy "memories_member_read"
  on public.memories for select
  using (
    exists (
      select 1 from public.room_members
      where room_members.room_id = memories.room_id and room_members.user_id = auth.uid()
    )
  );

create policy "memories_member_insert"
  on public.memories for insert
  with check (
    exists (
      select 1 from public.room_members
      where room_members.room_id = memories.room_id and room_members.user_id = auth.uid()
    )
    and auth.uid() = created_by
  );

-- ============================================================
-- STEP 5: AUTO-CREATE PROFILE ON SIGN-UP (TRIGGER)
-- ============================================================

create or replace function public.handle_new_user()
returns trigger as $$
declare
  username_val text;
  base_username text;
  suffix int := 1;
begin
  base_username := coalesce(
    new.raw_user_meta_data->>'preferred_username',
    new.raw_user_meta_data->>'user_name',
    split_part(new.email, '@', 1),
    'user'
  );
  
  username_val := base_username;
  
  -- Handle potential username collision due to unique constraint
  while exists (select 1 from public.profiles where username = username_val) loop
    username_val := base_username || '_' || substring(new.id::text from 1 for 4) || '_' || suffix;
    suffix := suffix + 1;
  end loop;

  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    username_val,
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if already exists before creating
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- STEP 6: ENABLE REALTIME (REPLICATE SAFE)
-- ============================================================

do $$
begin
  -- Add room_state if not already present
  if not exists (
    select 1 from pg_publication_rel pr
    join pg_class c on pr.prrelid = c.oid
    join pg_publication p on pr.prpubid = p.oid
    where p.pubname = 'supabase_realtime' and c.relname = 'room_state'
  ) then
    alter publication supabase_realtime add table public.room_state;
  end if;

  -- Add queue_tracks if not already present
  if not exists (
    select 1 from pg_publication_rel pr
    join pg_class c on pr.prrelid = c.oid
    join pg_publication p on pr.prpubid = p.oid
    where p.pubname = 'supabase_realtime' and c.relname = 'queue_tracks'
  ) then
    alter publication supabase_realtime add table public.queue_tracks;
  end if;

  -- Add messages if not already present
  if not exists (
    select 1 from pg_publication_rel pr
    join pg_class c on pr.prrelid = c.oid
    join pg_publication p on pr.prpubid = p.oid
    where p.pubname = 'supabase_realtime' and c.relname = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
