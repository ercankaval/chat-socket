-- =====================================================================
-- Chat Socket — Functions & Triggers
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. AUTO-CREATE PROFILE ON SIGNUP
-- ---------------------------------------------------------------------
-- When a new row is inserted into auth.users (i.e. a user signs up),
-- mirror it into public.profiles so we always have a profile row.
-- display_name falls back to the email's local-part if not provided.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      split_part(new.email, '@', 1)
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 2. UPDATED_AT TRIGGERS
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 3. BUMP CONVERSATION ON NEW MESSAGE
-- ---------------------------------------------------------------------
-- When a message is inserted, bump conversations.updated_at so the
-- chat list can sort by "most recent activity" easily.
create or replace function public.bump_conversation_on_message()
returns trigger
language plpgsql
security definer
as $$
begin
  update public.conversations
     set updated_at = now()
   where id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_bump_conversation
  after insert on public.messages
  for each row execute function public.bump_conversation_on_message();


-- ---------------------------------------------------------------------
-- 4. RPC: get_or_create_direct_conversation
-- ---------------------------------------------------------------------
-- Direct (1-1) chats should be unique per pair. This function looks up
-- the existing direct conversation between auth.uid() and `other_user_id`,
-- and creates it (plus both member rows) if none exists.
-- Call from client via: supabase.rpc('get_or_create_direct_conversation', { other_user_id: '...' })
create or replace function public.get_or_create_direct_conversation(other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  existing_id uuid;
  new_id uuid;
begin
  if me is null then
    raise exception 'not authenticated';
  end if;
  if other_user_id = me then
    raise exception 'cannot create a direct conversation with yourself';
  end if;

  -- Find an existing direct conversation that has exactly these two members.
  select c.id into existing_id
  from public.conversations c
  where c.type = 'direct'
    and exists (
      select 1 from public.conversation_members
      where conversation_id = c.id and user_id = me
    )
    and exists (
      select 1 from public.conversation_members
      where conversation_id = c.id and user_id = other_user_id
    )
  limit 1;

  if existing_id is not null then
    return existing_id;
  end if;

  -- Create the conversation and add both members.
  insert into public.conversations (type, created_by)
  values ('direct', me)
  returning id into new_id;

  insert into public.conversation_members (conversation_id, user_id)
  values (new_id, me), (new_id, other_user_id);

  return new_id;
end;
$$;

-- Allow authenticated clients to call this RPC.
grant execute on function public.get_or_create_direct_conversation(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 5. RPC: create_group_conversation
-- ---------------------------------------------------------------------
-- Convenience function: creates a group and adds the caller + the given
-- member_ids in a single transaction.
create or replace function public.create_group_conversation(
  group_name text,
  member_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  new_id uuid;
  uid uuid;
begin
  if me is null then
    raise exception 'not authenticated';
  end if;
  if group_name is null or length(trim(group_name)) = 0 then
    raise exception 'group_name is required';
  end if;

  insert into public.conversations (type, name, created_by)
  values ('group', group_name, me)
  returning id into new_id;

  insert into public.conversation_members (conversation_id, user_id)
  values (new_id, me);

  foreach uid in array member_ids loop
    if uid <> me then
      insert into public.conversation_members (conversation_id, user_id)
      values (new_id, uid)
      on conflict do nothing;
    end if;
  end loop;

  return new_id;
end;
$$;

grant execute on function public.create_group_conversation(text, uuid[]) to authenticated;
