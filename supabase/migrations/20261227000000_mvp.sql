-- First Light MVP: Shopify orders, ad spend, the weekly action list and the chat.
-- Run this once, after 20261209000000_google_sheet_sync.sql
-- (Supabase → SQL Editor → paste → Run, or `supabase db push`). Safe to run twice.

-- Shopify orders keep their order number, so importing the same export again
-- updates orders instead of counting them twice.
alter table public.orders add column if not exists external_id text;
-- Products inside one order: [{product, variant, quantity, amount}].
alter table public.orders add column if not exists items jsonb;

create unique index if not exists orders_external_id_idx
  on public.orders (user_id, source, external_id);

-- Ad spend, one row per campaign per day (or per date range, if that's what the export has).
create table if not exists public.ad_spend (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  platform text not null default 'meta',
  campaign text not null,
  date_start date not null,
  date_end date not null,
  spend numeric(12, 2) not null default 0,
  impressions int,
  clicks int,
  purchases numeric(12, 2),
  purchase_value numeric(12, 2),          -- sales the ad platform says it brought in
  created_at timestamptz not null default now(),
  check (date_end >= date_start)
);

create index if not exists ad_spend_user_date_idx on public.ad_spend (user_id, date_start desc);

-- The weekly action list. One per seller per week; the seller marks each action done or dismissed.
create table if not exists public.weekly_briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  source text not null,                   -- 'ai' or 'rules'
  content jsonb not null,                 -- {headline, changes[], actions[{id, title, why, how}]}
  action_status jsonb not null default '{}',  -- {action id: 'done' | 'dismissed'}
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- Questions sellers ask and the answers they get.
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  sources jsonb not null default '[]',    -- web pages used: [{title, url}]
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_user_idx on public.chat_messages (user_id, id desc);

-- Row level security: each seller can only ever see and change their own data.
alter table public.ad_spend enable row level security;
alter table public.weekly_briefs enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "Sellers manage their own ad spend" on public.ad_spend;
create policy "Sellers manage their own ad spend" on public.ad_spend
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Sellers manage their own weekly briefs" on public.weekly_briefs;
create policy "Sellers manage their own weekly briefs" on public.weekly_briefs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Sellers manage their own chat" on public.chat_messages;
create policy "Sellers manage their own chat" on public.chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Swap in a fresh ads export in one step. Rows already saved for the same dates are
-- replaced, so uploading overlapping exports never counts spend twice. Runs as the
-- signed-in seller, so the rules above still apply.
create or replace function public.replace_ad_spend(p_platform text, p_from date, p_to date, p_rows jsonb)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_count int;
begin
  delete from public.ad_spend
  where user_id = auth.uid() and platform = p_platform
    and date_start <= p_to and date_end >= p_from;

  insert into public.ad_spend (
    user_id, platform, campaign, date_start, date_end, spend, impressions, clicks, purchases, purchase_value
  )
  select auth.uid(), p_platform, r.campaign, r.date_start, r.date_end, coalesce(r.spend, 0),
         r.impressions, r.clicks, r.purchases, r.purchase_value
  from jsonb_to_recordset(p_rows) as r(
    campaign text, date_start date, date_end date, spend numeric, impressions int, clicks int,
    purchases numeric, purchase_value numeric
  );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.replace_ad_spend(text, date, date, jsonb) from public, anon;
grant execute on function public.replace_ad_spend(text, date, date, jsonb) to authenticated;
