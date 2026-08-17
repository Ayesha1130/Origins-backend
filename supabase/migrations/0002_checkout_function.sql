-- ============================================================================
-- fn_complete_checkout
--
-- Performs, in a single atomic Postgres transaction:
--   1. Re-validates stock for every cart item
--   2. Decrements variant stock
--   3. Creates the order + order_items
--   4. Awards loyalty points to the user (if any)
--   5. Marks the cart as converted
--
-- This is invoked from the Node.js checkout service via supabase.rpc(),
-- inside the Stripe webhook handler, AFTER payment has been confirmed.
-- The uniqueness constraint on orders.stripe_payment_intent_id combined
-- with an upfront existence check makes retried webhook deliveries
-- idempotent (see checkout.service.ts).
-- ============================================================================
create or replace function fn_complete_checkout(
  p_cart_id uuid,
  p_user_id uuid,
  p_order_number text,
  p_shipping_address_id uuid,
  p_shipping_address_snapshot jsonb,
  p_shipping_method text,
  p_shipping_cost numeric,
  p_tax numeric,
  p_stripe_payment_intent_id text,
  p_contact_email text,
  p_loyalty_points_per_unit numeric default 1
) returns uuid
language plpgsql
as $$
declare
  v_item record;
  v_subtotal numeric(10,2) := 0;
  v_unit_price numeric(10,2);
  v_order_id uuid;
  v_loyalty_points integer := 0;
  v_variant_stock integer;
  v_product_title text;
  v_variant_label text;
  v_sku text;
begin
  -- Idempotency guard: if an order already exists for this payment intent,
  -- return it instead of creating a duplicate (handles Stripe webhook retries).
  select id into v_order_id from orders where stripe_payment_intent_id = p_stripe_payment_intent_id;
  if v_order_id is not null then
    return v_order_id;
  end if;

  -- Lock the relevant variant rows to prevent race conditions with concurrent checkouts.
  perform 1
  from cart_items ci
  join product_variants pv on pv.id = ci.variant_id
  where ci.cart_id = p_cart_id
  for update of pv;

  -- Validate stock and compute subtotal using CURRENT server-side prices.
  for v_item in
    select ci.id as cart_item_id, ci.variant_id, ci.quantity,
           pv.stock_quantity, pv.price_override, pv.sku, pv.size, pv.color,
           p.base_price, p.title as product_title
    from cart_items ci
    join product_variants pv on pv.id = ci.variant_id
    join products p on p.id = pv.product_id
    where ci.cart_id = p_cart_id
  loop
    if v_item.stock_quantity < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK: variant % has % in stock, % requested',
        v_item.variant_id, v_item.stock_quantity, v_item.quantity
        using errcode = 'P0001';
    end if;

    v_unit_price := coalesce(v_item.price_override, v_item.base_price);
    v_subtotal := v_subtotal + (v_unit_price * v_item.quantity);
  end loop;

  if v_subtotal = 0 then
    raise exception 'EMPTY_CART: cannot checkout an empty cart' using errcode = 'P0002';
  end if;

  v_loyalty_points := floor((v_subtotal + p_shipping_cost + p_tax) * p_loyalty_points_per_unit);

  -- Create the order
  insert into orders (
    user_id, order_number, status, subtotal, shipping_cost, tax, total,
    shipping_address_id, shipping_address_snapshot, shipping_method,
    stripe_payment_intent_id, contact_email, loyalty_points_awarded
  ) values (
    p_user_id, p_order_number, 'pending', v_subtotal, p_shipping_cost, p_tax,
    v_subtotal + p_shipping_cost + p_tax,
    p_shipping_address_id, p_shipping_address_snapshot, p_shipping_method,
    p_stripe_payment_intent_id, p_contact_email, v_loyalty_points
  ) returning id into v_order_id;

  insert into order_status_history (order_id, status, note)
  values (v_order_id, 'pending', 'Order created after payment confirmation');

  -- Create order items + decrement stock
  for v_item in
    select ci.id as cart_item_id, ci.variant_id, ci.quantity,
           pv.stock_quantity, pv.price_override, pv.sku, pv.size, pv.color,
           p.base_price, p.title as product_title
    from cart_items ci
    join product_variants pv on pv.id = ci.variant_id
    join products p on p.id = pv.product_id
    where ci.cart_id = p_cart_id
  loop
    v_unit_price := coalesce(v_item.price_override, v_item.base_price);
    v_variant_label := trim(both ' / ' from coalesce(v_item.size, '') || ' / ' || coalesce(v_item.color, ''));

    insert into order_items (order_id, variant_id, product_title, variant_label, sku, quantity, unit_price)
    values (v_order_id, v_item.variant_id, v_item.product_title, v_variant_label, v_item.sku, v_item.quantity, v_unit_price);

    update product_variants
      set stock_quantity = stock_quantity - v_item.quantity
      where id = v_item.variant_id;
  end loop;

  -- Award loyalty points (only for authenticated users)
  if p_user_id is not null and v_loyalty_points > 0 then
    update users set loyalty_points = loyalty_points + v_loyalty_points where id = p_user_id;
  end if;

  -- Mark cart converted so it's no longer treated as the active cart
  update carts set status = 'converted' where id = p_cart_id;

  return v_order_id;
end;
$$;
