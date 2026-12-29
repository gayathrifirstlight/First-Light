-- First Light: the enquiry log, products with costs and stock, and competitor prices.
-- Run this once, after 20261229000000_daily_update.sql. Safe to run twice.

-- One row per person who asked about something.
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  enquiry_date date not null,
  customer_name text,
  channel text,                           -- 'Ad' means they came from a paid ad
  product text,
  status text not null default 'open' check (status in ('open', 'ordered', 'lost')),
  lost_reason text,
  created_at timestamptz not null default now()
);
create index if not exists enquiries_user_date_idx on public.enquiries (user_id, enquiry_date desc);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  price numeric(12, 2),
  making_cost numeric(12, 2),             -- costs are per piece
  packaging_cost numeric(12, 2) not null default 0,
  shipping_cost numeric(12, 2) not null default 0,
  other_cost numeric(12, 2) not null default 0,
  stock int,                              -- how many there were at the end of stock_on
  stock_on date,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);
create unique index if not exists products_user_name_idx on public.products (user_id, lower(name));

-- What others charge for something similar, and when the seller looked.
create table if not exists public.competitor_prices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id uuid not null,
  competitor text not null,
  price numeric(12, 2) not null check (price > 0),
  checked_on date not null,
  created_at timestamptz not null default now(),
  foreign key (user_id, product_id) references public.products (user_id, id) on delete cascade
);
create index if not exists competitor_prices_product_idx on public.competitor_prices (user_id, product_id);

-- Row level security: each seller can only ever see and change their own data.
alter table public.enquiries enable row level security;
alter table public.products enable row level security;
alter table public.competitor_prices enable row level security;

drop policy if exists "Sellers manage their own enquiries" on public.enquiries;
create policy "Sellers manage their own enquiries" on public.enquiries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Sellers manage their own products" on public.products;
create policy "Sellers manage their own products" on public.products
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Sellers manage their own competitor prices" on public.competitor_prices;
create policy "Sellers manage their own competitor prices" on public.competitor_prices
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete
  on public.enquiries, public.products, public.competitor_prices
  to authenticated, service_role;
