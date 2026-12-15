-- =====================================================================
--  Wool Wishes · database schema for Supabase
--  Run this once in Supabase → SQL Editor → New query → Run.
--  Then make yourself admin (see the bottom of this file).
-- =====================================================================

-- ---------------------------------------------------------------------
--  Tables
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 120),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  description   text not null default '',
  price         numeric(10,2) not null check (price >= 0),
  category      text not null check (category in ('bags','charms','plushies','accessories','wearables','home')),
  colors        text[] not null default '{}',
  images        text[] not null default '{}',
  art           text,
  stock         integer check (stock is null or stock >= 0),   -- null = unlimited / made to order
  made_to_order boolean not null default false,
  featured      boolean not null default false,
  visible       boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique,
  customer_name   text not null check (char_length(customer_name) between 1 and 80),
  phone           text not null check (char_length(phone) between 6 and 30),
  city            text not null default '' check (char_length(city) <= 80),
  address         text not null default '' check (char_length(address) <= 300),
  delivery_method text not null default 'pickup' check (delivery_method in ('pickup','delivery')),
  note            text not null default '' check (char_length(note) <= 600),
  status          text not null default 'new' check (status in ('new','confirmed','crocheting','ready','delivered','cancelled')),
  total           numeric(10,2) not null default 0,
  admin_note      text not null default '',
  created_at      timestamptz not null default now()
);

create table if not exists public.order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name       text not null,
  price      numeric(10,2) not null,
  qty        integer not null check (qty between 1 and 50),
  color      text
);
create index if not exists order_items_order_id_idx on public.order_items(order_id);

create table if not exists public.custom_requests (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  phone      text not null check (char_length(phone) between 6 and 30),
  instagram  text not null default '' check (char_length(instagram) <= 60),
  kind       text not null default '' check (char_length(kind) <= 60),
  idea       text not null check (char_length(idea) between 3 and 2000),
  colors     text[] not null default '{}',
  budget     text not null default '' check (char_length(budget) <= 40),
  deadline   text not null default '' check (char_length(deadline) <= 120),
  image_url  text,
  status     text not null default 'new' check (status in ('new','discussing','accepted','declined','done')),
  created_at timestamptz not null default now()
);

-- Who can use the admin space. Add a row here for your sister's account.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email   text
);

-- ---------------------------------------------------------------------
--  Helper: is the current user an admin?
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
--  Row level security
-- ---------------------------------------------------------------------
alter table public.products        enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;
alter table public.custom_requests enable row level security;
alter table public.admins          enable row level security;

drop policy if exists "products: anyone reads visible" on public.products;
create policy "products: anyone reads visible" on public.products
  for select using (visible or public.is_admin());

drop policy if exists "products: admin writes" on public.products;
create policy "products: admin writes" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders: admin only" on public.orders;
create policy "orders: admin only" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items: admin only" on public.order_items;
create policy "order_items: admin only" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "requests: anyone can send" on public.custom_requests;
create policy "requests: anyone can send" on public.custom_requests
  for insert with check (status = 'new');

drop policy if exists "requests: admin reads" on public.custom_requests;
create policy "requests: admin reads" on public.custom_requests
  for select using (public.is_admin());

drop policy if exists "requests: admin updates" on public.custom_requests;
create policy "requests: admin updates" on public.custom_requests
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "requests: admin deletes" on public.custom_requests;
create policy "requests: admin deletes" on public.custom_requests
  for delete using (public.is_admin());

drop policy if exists "admins: see yourself" on public.admins;
create policy "admins: see yourself" on public.admins
  for select using (user_id = auth.uid());

grant select on public.products to anon, authenticated;
grant insert on public.custom_requests to anon, authenticated;
grant select, insert, update, delete on public.products, public.orders, public.order_items, public.custom_requests to authenticated;
grant select on public.admins to authenticated;

-- ---------------------------------------------------------------------
--  place_order(): the only way visitors can create an order.
--  Prices come from the database (never from the browser) and stock
--  is checked + reduced in the same transaction.
-- ---------------------------------------------------------------------
create or replace function public.place_order(p_order jsonb)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_order_id uuid;
  v_code     text;
  v_total    numeric(10,2) := 0;
  v_item     jsonb;
  v_qty      integer;
  v_product  public.products%rowtype;
begin
  if jsonb_typeof(p_order->'items') <> 'array' or jsonb_array_length(p_order->'items') = 0 then
    raise exception 'Your basket is empty.';
  end if;
  if jsonb_array_length(p_order->'items') > 30 then
    raise exception 'Too many items in one order.';
  end if;
  if coalesce(trim(p_order->>'customer_name'), '') = '' or coalesce(trim(p_order->>'phone'), '') = '' then
    raise exception 'Please give your name and phone number.';
  end if;

  -- unique, human friendly code like WW-7K2PQ
  loop
    v_code := 'WW-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
    exit when not exists (select 1 from public.orders where code = v_code);
  end loop;

  insert into public.orders (code, customer_name, phone, city, address, delivery_method, note)
  values (
    v_code,
    left(trim(p_order->>'customer_name'), 80),
    left(trim(p_order->>'phone'), 30),
    left(coalesce(trim(p_order->>'city'), ''), 80),
    left(coalesce(trim(p_order->>'address'), ''), 300),
    case when p_order->>'delivery_method' = 'delivery' then 'delivery' else 'pickup' end,
    left(coalesce(trim(p_order->>'note'), ''), 600)
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_order->'items') loop
    v_qty := greatest(1, least(50, coalesce((v_item->>'qty')::int, 1)));

    select * into v_product from public.products
      where id = (v_item->>'product_id')::uuid and visible
      for update;
    if not found then
      raise exception 'One of the items is no longer available.';
    end if;
    if v_product.stock is not null then
      if v_product.stock < v_qty then
        raise exception 'Only % “%” left.', v_product.stock, v_product.name;
      end if;
      update public.products set stock = stock - v_qty where id = v_product.id;
    end if;

    insert into public.order_items (order_id, product_id, name, price, qty, color)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_qty, nullif(left(v_item->>'color', 40), ''));

    v_total := v_total + v_product.price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_code;
end;
$$;

-- ---------------------------------------------------------------------
--  track_order(): customers check their order with code + phone.
-- ---------------------------------------------------------------------
create or replace function public.track_order(p_code text, p_phone text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'code', o.code,
    'status', o.status,
    'total', o.total,
    'delivery_method', o.delivery_method,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty, 'color', i.color))
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where upper(o.code) = upper(trim(p_code))
    -- compare the last 8 digits, so "+216 20 111 222" matches "20111222"
    and length(regexp_replace(p_phone, '\D', '', 'g')) >= 6
    and right(regexp_replace(o.phone, '\D', '', 'g'), 8) = right(regexp_replace(p_phone, '\D', '', 'g'), 8)
  limit 1;
$$;

revoke all on function public.place_order(jsonb) from public;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.track_order(text, text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
--  Storage buckets for photos (public read, small files only)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 3145728, array['image/webp','image/jpeg','image/png']),
  ('inspiration',    'inspiration',    true, 3145728, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists "product images: admin upload" on storage.objects;
create policy "product images: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product images: admin delete" on storage.objects;
create policy "product images: admin delete" on storage.objects
  for delete to authenticated using (bucket_id in ('product-images', 'inspiration') and public.is_admin());

-- Storage only deletes files it can also read, so the admin needs this to
-- remove photos. (Visitors still see photos through their public links.)
drop policy if exists "photos: admin read" on storage.objects;
create policy "photos: admin read" on storage.objects
  for select to authenticated using (bucket_id in ('product-images', 'inspiration') and public.is_admin());

drop policy if exists "inspiration: anyone uploads" on storage.objects;
create policy "inspiration: anyone uploads" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'inspiration');

-- =====================================================================
--  Make your sister an admin:
--  1. Supabase → Authentication → Users → "Add user" (email + password,
--     tick "Auto confirm user").
--  2. Run this, with her email:
--
--  insert into public.admins (user_id, email)
--  select id, email from auth.users where email = 'her-email@example.com';
-- =====================================================================
