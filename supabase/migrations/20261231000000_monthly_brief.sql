-- First Light: the monthly brief, and what competitors claim.
-- Run this once, after 20261230000000_enquiries_and_prices.sql. Safe to run twice.

alter table public.competitor_prices add column if not exists claim text; -- e.g. "Free shipping"

-- One brief per seller per month. It stays a draft until the seller approves it.
create table if not exists public.monthly_briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month date not null,                    -- the first day of the month it's about
  source text not null,                   -- 'ai' or 'rules'
  facts jsonb not null default '[]',       -- the numbers it was written from: [{label, value}]
  body text not null,
  approved_at timestamptz,
  sent_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, month)
);
alter table public.monthly_briefs enable row level security;
drop policy if exists "Sellers manage their own monthly briefs" on public.monthly_briefs;
create policy "Sellers manage their own monthly briefs" on public.monthly_briefs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.monthly_briefs to authenticated, service_role;
