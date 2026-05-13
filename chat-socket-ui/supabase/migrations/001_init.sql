-- =====================================================================
-- Chat Socket — Initial Schema
-- =====================================================================
-- Tables:
--   profiles              : public user profile, 1-1 with auth.users
--   conversations         : a chat thread (direct or group)
--   conversation_members  : which users belong to which conversation
--   messages              : messages inside a conversation
--
-- Security: Row Level Security (RLS) enabled on all tables.
-- A user can only see/write data for conversations they are a member of.
--
-- Order of operations:
--   1. Create all tables (no policies yet — policies cross-reference
--      each other, so tables must exist first).
--   2. Enable RLS on each table.
--   3. Create all policies.
--   4. Add tables to the realtime publication.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

-- 1a. profiles : mirrors auth.users (1-1), holds public info + push token
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url   text,
  push_token   text,                                    -- Expo push token
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 1b. conversation type enum
create type public.conversation_type as enum ('direct', 'group');

-- 1c. conversations
create table public.conversations (
  id         uuid primary key default gen_random_uuid(),
  type       public.conversation_type not null,
  name       text,                                     -- only used for groups
  created_by uuid not null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()        -- bumped on new message
);

-- 1d. conversation_members
create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  joined_at       timestamptz not null default now(),
  last_read_at    timestamptz not null default now(),   -- for unread count
  primary key (conversation_id, user_id)
);

create index conversation_members_user_idx
  on public.conversation_members(user_id);

-- 1e. messages
create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references auth.users(id) on delete set null,
  content         text not null check (length(content) between 1 and 4000),
  created_at      timestamptz not null default now(),
  edited_at       timestamptz
);

create index messages_conversation_created_idx
  on public.messages(conversation_id, created_at desc);


-- ---------------------------------------------------------------------
-- 2. ENABLE RLS
-- ---------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;


-- ---------------------------------------------------------------------
-- 3. POLICIES
-- ---------------------------------------------------------------------

-- ----- profiles -----
-- Everyone authenticated can read profiles (so you can show names in lists).
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

-- A user can only update their own profile.
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Inserts happen via trigger on signup (see 002_functions). No direct insert.


-- ----- conversations -----
-- A user can see a conversation only if they are a member of it.
create policy "conversations_select_member"
  on public.conversations for select
  to authenticated
  using (
    exists (
      select 1 from public.conversation_members m
      where m.conversation_id = conversations.id
        and m.user_id = auth.uid()
    )
  );

-- Any authenticated user can create a conversation (they must add themselves
-- as a member in the same transaction — see RPC in 002_functions).
create policy "conversations_insert_authenticated"
  on public.conversations for insert
  to authenticated
  with check (auth.uid() = created_by);


-- ----- conversation_members -----
-- A user can see member rows only for conversations they belong to.
create policy "members_select_in_own_conversations"
  on public.conversation_members for select
  to authenticated
  using (
    exists (
      select 1 from public.conversation_members m
      where m.conversation_id = conversation_members.conversation_id
        and m.user_id = auth.uid()
    )
  );

-- Insert: a user can add themselves to a conversation they created,
-- or an existing member can add others (used for groups).
create policy "members_insert_self_or_by_member"
  on public.conversation_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    or exists (
      select 1 from public.conversation_members m
      where m.conversation_id = conversation_members.conversation_id
        and m.user_id = auth.uid()
    )
  );

-- Update: a user can only update their own row (e.g. last_read_at).
create policy "members_update_own"
  on public.conversation_members for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Delete: a user can remove themselves (leave conversation).
create policy "members_delete_own"
  on public.conversation_members for delete
  to authenticated
  using (user_id = auth.uid());


-- ----- messages -----
-- Read: only members of the conversation.
create policy "messages_select_member"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversation_members m
      where m.conversation_id = messages.conversation_id
        and m.user_id = auth.uid()
    )
  );

-- Insert: the sender must be the current user AND a member.
create policy "messages_insert_member"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversation_members m
      where m.conversation_id = messages.conversation_id
        and m.user_id = auth.uid()
    )
  );

-- Update: only the sender can edit their own message.
create policy "messages_update_own"
  on public.messages for update
  to authenticated
  using (sender_id = auth.uid())
  with check (sender_id = auth.uid());

-- Delete: only the sender can delete their own message.
create policy "messages_delete_own"
  on public.messages for delete
  to authenticated
  using (sender_id = auth.uid());


-- ---------------------------------------------------------------------
-- 4. REALTIME PUBLICATION
-- ---------------------------------------------------------------------
-- Supabase listens to the `supabase_realtime` publication to stream
-- Postgres changes to subscribed clients.
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.conversation_members;
