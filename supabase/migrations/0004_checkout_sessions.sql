-- Bridges a Stripe PaymentIntent to the cart + shipping details needed to
-- create the order once payment is confirmed via webhook. Keeping this data
-- in Postgres (rather than stuffed into Stripe metadata) avoids Stripe's
-- per-metadata-key size limits and keeps the shipping address snapshot intact.
create table checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id),
  user_id uuid references users(id),
  stripe_payment_intent_id text unique,
  shipping_address_id uuid references addresses(id),
  shipping_address_snapshot jsonb not null,
  shipping_method text not null,
  contact_email text,
  subtotal numeric(10,2) not null,
  shipping_cost numeric(10,2) not null,
  tax numeric(10,2) not null,
  total numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'expired')),
  order_id uuid references orders(id),
  created_at timestamptz not null default now()
);
create index idx_checkout_sessions_cart on checkout_sessions (cart_id);
create index idx_checkout_sessions_intent on checkout_sessions (stripe_payment_intent_id);

alter table checkout_sessions enable row level security;
