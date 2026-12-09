-- First Light: keep a seller's Google Sheet of orders in sync (through n8n).
-- Run this once, after 20261127000000_orders_import.sql
-- (Supabase → SQL Editor → paste → Run, or `supabase db push`).
--
-- How it works: n8n reads the whole sheet every few minutes and sends it to
-- First Light (/api/sync/google-sheet). First Light tidies the rows with the same
-- logic as the spreadsheet upload and replaces that sheet's orders with the fresh
-- copy, so new rows, edited rows and deleted rows are all picked up.

-- One row per connected Google Sheet.
create table if not exists public.sheet_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'My order sheet',
  -- n8n proves which seller it is sending for with a secret code. We only keep
  -- a fingerprint (SHA-256) of it, never the code itself.
  token_hash text not null unique,
  token_hint text not null,                 -- last 4 characters, so the seller can tell codes apart
  sheet_name text,                          -- tab name last sent by n8n
  headers jsonb,                            -- column headers last seen
  column_mapping jsonb,                     -- column -> field, same shape as imports.column_mapping
  mapping_source text,                      -- 'ai', 'rules' or 'seller'
  last_synced_at timestamptz,
  last_status text,                         -- 'ok' or 'error'
  last_message text,                        -- plain-English result of the last sync
  last_imported_count int,
  last_flagged_count int,
  created_at timestamptz not null default now()
);

alter table public.sheet_connections enable row level security;

create policy "Sellers manage their own sheet connections" on public.sheet_connections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Orders that came from a connected sheet point back to it.
alter table public.orders
  add column if not exists sheet_connection_id uuid
    references public.sheet_connections (id) on delete cascade;

create index if not exists orders_sheet_connection_idx on public.orders (sheet_connection_id);

-- Swap a sheet's orders for the fresh copy in one step, so the seller never sees
-- a half-finished sync. Only the server (secret key) may call this.
create or replace function public.replace_sheet_orders(p_connection_id uuid, p_orders jsonb)
returns int
language plpgsql
set search_path = public
as $$
declare
  v_user uuid;
  v_count int;
begin
  select user_id into v_user from public.sheet_connections where id = p_connection_id;
  if v_user is null then
    raise exception 'Unknown sheet connection %', p_connection_id;
  end if;

  delete from public.orders where sheet_connection_id = p_connection_id;

  insert into public.orders (
    user_id, sheet_connection_id, source, source_row, order_date, customer_name, customer_contact,
    channel, product, variant, quantity, unit_price, discount, total_amount, payment_status,
    payment_method, delivery_status, notes, status, review_notes, raw
  )
  select
    v_user, p_connection_id, 'google_sheet', r.source_row, r.order_date, r.customer_name, r.customer_contact,
    r.channel, r.product, r.variant, r.quantity, r.unit_price, r.discount, r.total_amount,
    coalesce(r.payment_status, 'unknown'), r.payment_method, r.delivery_status, r.notes,
    coalesce(r.status, 'active'), coalesce(r.review_notes, '{}'), r.raw
  from jsonb_to_recordset(p_orders) as r(
    source_row int, order_date date, customer_name text, customer_contact text, channel text,
    product text, variant text, quantity int, unit_price numeric, discount numeric,
    total_amount numeric, payment_status text, payment_method text, delivery_status text,
    notes text, status text, review_notes text[], raw jsonb
  );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.replace_sheet_orders(uuid, jsonb) from public;
revoke execute on function public.replace_sheet_orders(uuid, jsonb) from anon, authenticated;
grant execute on function public.replace_sheet_orders(uuid, jsonb) to service_role;
