-- First Light: the daily update, and access rules for newer Supabase projects.
-- Run this once, after 20261227000000_mvp.sql. Safe to run twice.

-- One row per update sent, so nobody gets the same one twice. Only the server uses it.
create table if not exists public.daily_updates (
  user_id uuid not null references auth.users (id) on delete cascade,
  update_date date not null,
  kind text not null check (kind in ('morning', 'asked')),
  created_at timestamptz not null default now(),
  primary key (user_id, update_date, kind)
);
alter table public.daily_updates enable row level security;

-- Supabase no longer lets the app reach new tables unless that's written down
-- (https://supabase.com/changelog/45329). Which rows a seller can see is still
-- decided by each table's own row level security.
grant select, insert, update, delete
  on public.imports, public.orders, public.sheet_connections, public.ad_spend, public.weekly_briefs, public.chat_messages
  to authenticated, service_role;
revoke all on public.daily_updates from anon, authenticated;
grant select, insert, update, delete on public.daily_updates to service_role;
