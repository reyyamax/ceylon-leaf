-- Ceylon Leaf demo schema (Supabase / PostgreSQL)
-- Run once in Supabase Dashboard > SQL Editor.
-- Never place a Supabase service_role key in the mobile app.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  origin text not null default 'Sri Lanka',
  description text not null,
  price_lkr integer not null check (price_lkr > 0),
  image_url text not null default '',
  stock integer not null default 0 check (stock >= 0),
  featured boolean not null default false,
  brew_guide text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  address text not null,
  subtotal_lkr integer not null check (subtotal_lkr >= 0),
  delivery_lkr integer not null check (delivery_lkr >= 0),
  total_lkr integer not null check (total_lkr >= 0),
  status text not null default 'Received' check (status in ('Received', 'Preparing', 'Delivered')),
  payment_method text not null default 'Cash on delivery',
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price_lkr integer not null check (unit_price_lkr >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

-- Automatically maintain updated_at on product changes.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- Row Level Security: customers can read only active items; signed-in admin users
-- (manually listed in public.admins) can read and change the catalogue.
alter table public.products enable row level security;
alter table public.admins enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Anyone can read active products" on public.products;
create policy "Anyone can read active products"
on public.products for select to anon, authenticated
using (is_active = true);

drop policy if exists "Admins can read all products" on public.products;
create policy "Admins can read all products"
on public.products for select to authenticated
using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
on public.products for insert to authenticated
with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
on public.products for update to authenticated
using (exists (select 1 from public.admins a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
on public.products for delete to authenticated
using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can see their own membership" on public.admins;
create policy "Admins can see their own membership"
on public.admins for select to authenticated
using (user_id = auth.uid());

-- Do not expose order/customer details through public table reads. Customers place
-- orders through the validated place_order() function below.
revoke all on public.orders, public.order_items from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.admins to authenticated;

-- The RPC calculates prices and delivery fees on the server and writes the order
-- plus its item rows in one transaction. Stock is checked and reduced safely.
create or replace function public.place_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_product public.products%rowtype;
  v_subtotal integer := 0;
  v_delivery integer := 0;
  v_order_id uuid;
  v_count integer := 0;
begin
  if length(trim(coalesce(p_customer_name, ''))) < 2 then
    raise exception 'A valid customer name is required.';
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 9
     or length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) > 12 then
    raise exception 'A valid contact number is required.';
  end if;
  if length(trim(coalesce(p_address, ''))) < 8 then
    raise exception 'A complete delivery address is required.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'The order must contain between 1 and 30 line items.';
  end if;

  -- Lock each product row while calculating to prevent overselling during checkout.
  for v_item in select value from jsonb_array_elements(p_items) loop
    begin
      v_product_id := (v_item->>'product_id')::uuid;
      v_quantity := (v_item->>'quantity')::integer;
    exception when others then
      raise exception 'An item in the order has invalid product or quantity data.';
    end;
    if v_quantity is null or v_quantity < 1 or v_quantity > 99 then
      raise exception 'Each item quantity must be between 1 and 99.';
    end if;
    select * into v_product
      from public.products
      where id = v_product_id and is_active = true
      for update;
    if not found then
      raise exception 'A product in the order is no longer available.';
    end if;
    if v_product.stock < v_quantity then
      raise exception 'Not enough stock for %.', v_product.name;
    end if;
    v_subtotal := v_subtotal + (v_product.price_lkr * v_quantity);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 then
    raise exception 'The order is empty.';
  end if;

  v_delivery := case when v_subtotal >= 5000 then 0 else 350 end;
  insert into public.orders (customer_name, phone, address, subtotal_lkr, delivery_lkr, total_lkr)
  values (trim(p_customer_name), trim(p_phone), trim(p_address), v_subtotal, v_delivery, v_subtotal + v_delivery)
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    select * into v_product from public.products where id = v_product_id for update;
    update public.products set stock = stock - v_quantity where id = v_product_id;
    insert into public.order_items (order_id, product_id, product_name, unit_price_lkr, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price_lkr, v_quantity);
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(text, text, text, jsonb) from public;
grant execute on function public.place_order(text, text, text, jsonb) to anon, authenticated;

-- Starter data. These are example catalogue records; edit them to match your own
-- chosen concept and verified product information before presenting.
insert into public.products (slug, name, category, origin, description, price_lkr, image_url, stock, featured, brew_guide)
values
  ('nuwara-eliya-highland', 'Nuwara Eliya Highland', 'Black tea', 'Nuwara Eliya', 'A bright, gently brisk high-grown black tea with a clean finish.', 1450, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=85', 24, true, 'Use 1 teaspoon per 200 ml of freshly boiled water. Steep for 3–4 minutes.'),
  ('kandy-spiced-chai', 'Kandy Spiced Chai', 'Spiced tea', 'Kandy', 'A warming Ceylon black tea blend with cinnamon, cardamom, and ginger.', 1680, 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=900&q=85', 18, true, 'Simmer 1 teaspoon with 200 ml of water for 4 minutes. Add milk to taste.'),
  ('ella-gentle-green', 'Ella Gentle Green', 'Green tea', 'Uva', 'Lightly processed green tea with a soft grassy aroma and a mellow finish.', 1550, 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85', 21, true, 'Cool boiled water for 2 minutes. Steep 1 teaspoon for 2 minutes.'),
  ('ruhuna-cinnamon-black', 'Ruhuna Cinnamon Black', 'Flavoured tea', 'Ruhuna', 'Full-bodied low-grown black tea paired with fragrant Sri Lankan cinnamon.', 1720, 'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=900&q=85', 16, false, 'Steep 1 teaspoon in freshly boiled water for 3–4 minutes.'),
  ('evening-herbal-blend', 'Evening Herbal Blend', 'Herbal', 'Central Province', 'A caffeine-free herbal infusion with lemongrass and a soft citrus note.', 1320, 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=900&q=85', 30, false, 'Add 1 teaspoon to 200 ml of hot water and steep for 5 minutes.'),
  ('udapussellawa-orange-pekoe', 'Udapussellawa Orange Pekoe', 'Black tea', 'Udapussellawa', 'A lively, medium-bodied tea with a coppery colour and a fresh, brisk finish.', 1380, 'https://images.unsplash.com/photo-1563911892437-1feda0179e1b?auto=format&fit=crop&w=900&q=85', 27, false, 'Steep 1 teaspoon in 200 ml of freshly boiled water for 3 minutes.')
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  origin = excluded.origin,
  description = excluded.description,
  price_lkr = excluded.price_lkr,
  image_url = excluded.image_url,
  stock = excluded.stock,
  featured = excluded.featured,
  brew_guide = excluded.brew_guide,
  is_active = true;

-- Admin setup after running this file:
-- 1) Create an Auth user in Supabase Dashboard > Authentication > Users.
-- 2) Copy that user's UUID and run:
--    insert into public.admins (user_id) values ('PASTE-REAL-AUTH-USER-UUID-HERE');
-- Never use the placeholder literally; the UUID must be the one from your project.
