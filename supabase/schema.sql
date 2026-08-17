-- JobDesk database schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- Phase 1: profiles + tasks. Phase 2: connected_accounts, email_account_tokens,
-- emails_cache (Gmail sync + AI-sorted inbox).

create extension if not exists "pgcrypto";

-- ── Tables ──────────────────────────────────────────────────────────────

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_user_id_idx on tasks(user_id);

-- Users sign in/up with Google directly (Supabase's built-in Google provider),
-- requesting gmail.readonly in the same consent screen. connected_accounts
-- records that the account is linked and is safe to expose to the client
-- (email, sync status) so Settings can render "Connected as x@gmail.com" and
-- a Disconnect button without a round-trip through an Edge Function.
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

-- Refresh/access tokens never get a client-facing policy at all (see RLS
-- section below) — only Edge Functions running with the service role key can
-- read them. A client-initiated delete of connected_accounts still cascades
-- here (FK cascade is enforced independent of this table's own RLS).
create table email_account_tokens (
  connected_account_id uuid primary key references connected_accounts(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

-- Populated by the sync-inbox / analyze-emails Edge Functions only — the
-- client never inserts/updates/deletes rows here directly.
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

-- lets a task remember which email it was converted from; added after
-- emails_cache since the FK target must already exist.
alter table tasks add column source_email_id uuid references emails_cache(id) on delete set null;

-- ── New-user profile bootstrap ─────────────────────────────────────────

create function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ── updated_at bookkeeping ──────────────────────────────────────────────

create function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on tasks
  for each row execute procedure set_updated_at();

-- ── Row Level Security ─────────────────────────────────────────────────

alter table profiles enable row level security;
alter table tasks enable row level security;
alter table connected_accounts enable row level security;
alter table email_account_tokens enable row level security;
alter table emails_cache enable row level security;

create policy "users read own profile"
  on profiles for select using (auth.uid() = id);
create policy "users update own profile"
  on profiles for update using (auth.uid() = id);

create policy "users manage own tasks"
  on tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- client can read its own connected_accounts and disconnect (delete) one;
-- inserts/updates only happen via Edge Functions using the service role.
create policy "users view own connected accounts"
  on connected_accounts for select using (auth.uid() = user_id);
create policy "users disconnect own accounts"
  on connected_accounts for delete using (auth.uid() = user_id);

-- email_account_tokens: no policies at all for anon/authenticated — totally
-- inaccessible except via service-role key inside Edge Functions.

create policy "users view own cached emails"
  on emails_cache for select using (auth.uid() = user_id);
