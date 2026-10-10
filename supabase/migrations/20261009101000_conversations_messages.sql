-- Conversations and messages (in-app chat).
-- Participants can read/write; no user-facing delete (retention preserved).
-- Messages need to work with Supabase Realtime: publication is ensured below.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  constraint conv_participants_check check (buyer_id <> seller_id),
  constraint conv_unique_listing_buyer unique (listing_id, buyer_id)
);

create index idx_conversations_buyer on public.conversations (buyer_id, last_message_at desc nulls last);
create index idx_conversations_seller on public.conversations (seller_id, last_message_at desc nulls last);

alter table public.conversations enable row level security;

create policy "conversations_select_participants"
  on public.conversations
  for select
  to authenticated
  using (buyer_id = auth.uid() or seller_id = auth.uid());

create policy "conversations_insert_buyer"
  on public.conversations
  for insert
  to authenticated
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = seller_id
        and l.status = 'active'
    )
  );

create policy "conversations_update_participants"
  on public.conversations
  for update
  to authenticated
  using (buyer_id = auth.uid() or seller_id = auth.uid())
  with check (buyer_id = auth.uid() or seller_id = auth.uid());

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index idx_messages_conv_time on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

create policy "messages_select_participants"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "messages_insert_participant"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- Participants can mark messages as read; do not allow changing other fields.
-- Clients should update only read_at (we rely on app logic for that).
create policy "messages_update_participant"
  on public.messages
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- Ensure Supabase Realtime includes messages/conversations if needed.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
end;
$$;
