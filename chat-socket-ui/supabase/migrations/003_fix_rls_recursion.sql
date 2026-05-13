-- =====================================================================
-- Fix: infinite recursion in conversation_members RLS policies
-- =====================================================================
-- Problem:
--   The original SELECT policy on conversation_members did
--     `exists (select 1 from conversation_members ...)`
--   which re-triggered the same SELECT policy → 42P17 recursion.
--
-- Pattern used here (standard for Supabase):
--   Move the "is this user a member?" check into a SECURITY DEFINER
--   function that bypasses RLS. Policies call the function instead of
--   querying the table directly.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Helper function: is_conversation_member(conversation_id)
-- ---------------------------------------------------------------------
-- SECURITY DEFINER → runs with the function owner's rights (postgres),
-- so the inner select on conversation_members is NOT subject to RLS,
-- which breaks the recursion cycle.
create or replace function public.is_conversation_member(conv_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = conv_id
      and user_id = auth.uid()
  );
$$;

grant execute on function public.is_conversation_member(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 2. Drop old policies
-- ---------------------------------------------------------------------
drop policy if exists "conversations_select_member"          on public.conversations;
drop policy if exists "members_select_in_own_conversations"  on public.conversation_members;
drop policy if exists "members_insert_self_or_by_member"     on public.conversation_members;
drop policy if exists "messages_select_member"               on public.messages;
drop policy if exists "messages_insert_member"               on public.messages;


-- ---------------------------------------------------------------------
-- 3. Recreate policies using the helper function
-- ---------------------------------------------------------------------

-- conversations: user can see a conversation if they are a member
create policy "conversations_select_member"
  on public.conversations for select
  to authenticated
  using (public.is_conversation_member(id));

-- conversation_members: user can see member rows for conversations they belong to
create policy "members_select_in_own_conversations"
  on public.conversation_members for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

-- conversation_members: insert allowed if adding self OR if already a member
create policy "members_insert_self_or_by_member"
  on public.conversation_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    or public.is_conversation_member(conversation_id)
  );

-- messages: read if member
create policy "messages_select_member"
  on public.messages for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

-- messages: insert if sender is me AND I'm a member
create policy "messages_insert_member"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );
