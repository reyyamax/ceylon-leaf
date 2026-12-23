-- Ceylon Leaf customer accounts and account-linked COD order history.
-- Run once in Supabase Dashboard > SQL Editor after supabase/schema.sql.
-- This migration does not add or configure an online payment gateway.

begin;

alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists customer_email text not null default '';

create index if not exists orders_user_created_idx
  on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Customers can read own orders" on public.orders;
create policy "Customers can read own orders"
on public.orders for select to authenticated
using (user_id = auth.uid());

drop policy if exists "Customers can read own order items" on public.order_items;
create policy "Customers can read own order items"
on public.order_items for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_items.order_id
      and o.user_id = auth.uid()
  )
);

-- Customers can read their own orders, but all order writes still go through the
-- server-side place_order() function so client-supplied prices are never trusted.
grant select on public.orders, public.order_items to authenticated;
revoke insert, update, delete on public.orders, public.order_items from anon, authenticated;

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
  v_seen_ids uuid[] := array[]::uuid[];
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
  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'The order items must be a JSON array.';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'The order must contain between 1 and 30 line items.';
  end if;

  -- Validate and lock product rows before calculating totals or reducing stock.
  for v_item in select value from jsonb_array_elements(p_items) loop
    begin
      v_product_id := (v_item ->> 'product_id')::uuid;
      v_quantity := (v_item ->> 'quantity')::integer;
    exception when others then
      raise exception 'An item in the order has invalid product or quantity data.';
    end;

    if v_product_id is null then
      raise exception 'An item in the order has invalid product or quantity data.';
    end if;
    if v_product_id = any(v_seen_ids) then
      raise exception 'Duplicate products are not allowed in one checkout request.';
    end if;
    v_seen_ids := array_append(v_seen_ids, v_product_id);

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
  insert into public.orders (
    user_id, customer_email, customer_name, phone, address,
    subtotal_lkr, delivery_lkr, total_lkr, payment_method
  ) values (
    auth.uid(), coalesce(lower(auth.jwt() ->> 'email'), ''),
    trim(p_customer_name), trim(p_phone), trim(p_address),
    v_subtotal, v_delivery, v_subtotal + v_delivery, 'Cash on delivery'
  ) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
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

commit;
