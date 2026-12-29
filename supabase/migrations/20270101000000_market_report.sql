-- First Light: the market report Claude writes from a web search.
-- Run this once, after 20261231000000_monthly_brief.sql. Safe to run twice.

-- The newest report per seller. Checking again replaces it.
create table if not exists public.market_reports (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  report jsonb not null,                  -- trends, competitor moves, reviews, ranges, festivals and the pages they came from
  updated_at timestamptz not null default now()
);
alter table public.market_reports enable row level security;
drop policy if exists "Sellers manage their own market report" on public.market_reports;
create policy "Sellers manage their own market report" on public.market_reports
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.market_reports to authenticated, service_role;
