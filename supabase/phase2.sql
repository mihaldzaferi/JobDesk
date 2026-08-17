-- Phase 2 incremental migration.
-- Your Supabase project already has profiles/tasks from Phase 1 (schema.sql),
-- so re-running schema.sql would fail on "relation already exists". Run this
-- file instead in the SQL editor — it only adds what Phase 2 needs.
-- (schema.sql stays the full reference for anyone setting up a brand-new project.)

create table connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  provider text not null check (provider in ('google')),
  provider_account_email text not null,
  sync_cursor text,
  last_synced_at timestamptz,
  needs_reconnect boolean not null default false,
  connected_at timestamptz not null default now(),
  unique (user_id, provider)
);
create index connected_accounts_user_id_idx on connected_accounts(user_id);

create table email_account_tokens (
  connected_account_id uuid primary key references connected_accounts(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table emails_cache (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  connected_account_id uuid not null references connected_accounts(id) on delete cascade,
  provider_message_id text not null,
  subject text,
  sender_name text,
  sender_email text,
  snippet text,
  received_at timestamptz not null,
  deadline_date date,
  urgency_score int check (urgency_score between 0 and 100),
  category text,
  is_actionable boolean,
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (connected_account_id, provider_message_id)
);
create index emails_cache_user_id_idx on emails_cache(user_id);

alter table tasks add column if not exists source_email_id uuid references emails_cache(id) on delete set null;

alter table connected_accounts enable row level security;
alter table email_account_tokens enable row level security;
alter table emails_cache enable row level security;

create policy "users view own connected accounts"
  on connected_accounts for select using (auth.uid() = user_id);
create policy "users disconnect own accounts"
  on connected_accounts for delete using (auth.uid() = user_id);

-- email_account_tokens: no policies at all for anon/authenticated — totally
-- inaccessible except via service-role key inside Edge Functions.

create policy "users view own cached emails"
  on emails_cache for select using (auth.uid() = user_id);
