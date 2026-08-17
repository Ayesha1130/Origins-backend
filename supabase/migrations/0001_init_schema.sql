-- ============================================================================
-- Origins Collection Storefront — Initial Schema
-- Supabase is used purely as managed Postgres. All access control is enforced
-- in the Node.js backend via the service role key. RLS is enabled below as a
-- defense-in-depth secondary safety net (PRD section 19).
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ---------------------------------------------------------------------------
-- ENUM TYPES
-- ---------------------------------------------------------------------------
create type user_role as enum ('customer', 'admin', 'super_admin');
create type product_status as enum ('draft', 'active', 'archived');
create type cart_status as enum ('active', 'converted', 'abandoned');
create type order_status as enum ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');

-- ---------------------------------------------------------------------------
-- USERS  (application profile; auth credentials owned by this table too,
-- since the backend implements its own bcrypt + JWT auth rather than
-- delegating to Supabase Auth, per PRD section 13 flexibility)
-- ---------------------------------------------------------------------------
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  full_name text,
  role user_role not null default 'customer',
  loyalty_points integer not null default 0,
  loyalty_tier text not null default 'bronze',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_users_email on users (lower(email));

-- ---------------------------------------------------------------------------
-- REFRESH TOKENS (rotation + revocation support)
-- ---------------------------------------------------------------------------
create table refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  revoked boolean not null default false,
  replaced_by uuid references refresh_tokens(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index idx_refresh_tokens_user on refresh_tokens (user_id);

-- ---------------------------------------------------------------------------
-- ADDRESSES
-- ---------------------------------------------------------------------------
create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  label text,
  full_name text,
  phone text,
  line1 text not null,
  line2 text,
  city text not null,
  state text,
  postal_code text not null,
  country text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_addresses_user on addresses (user_id);

-- ---------------------------------------------------------------------------
-- COLLECTIONS
-- ---------------------------------------------------------------------------
create table collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  hero_image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Collection sub-sections (e.g. "Origins Tees", "Origins Sweat Sets")
create table collection_sections (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references collections(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 0
);
create index idx_collection_sections_collection on collection_sections (collection_id);

-- ---------------------------------------------------------------------------
-- CATEGORIES (self-referencing for sub-categories)
-- ---------------------------------------------------------------------------
create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  parent_id uuid references categories(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_categories_parent on categories (parent_id);

-- ---------------------------------------------------------------------------
-- PRODUCTS
-- ---------------------------------------------------------------------------
create table products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  description text,
  brand text,
  fit text,
  base_price numeric(10,2) not null check (base_price >= 0),
  category_id uuid references categories(id) on delete set null,
  status product_status not null default 'draft',
  featured_rank integer,
  tags text[] default '{}',
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_products_category on products (category_id);
create index idx_products_status on products (status);
create index idx_products_search_vector on products using gin (search_vector);
create index idx_products_tags on products using gin (tags);

create or replace function products_search_vector_update() returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.brand, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'C') ||
    setweight(to_tsvector('english', array_to_string(coalesce(new.tags, '{}'), ' ')), 'B');
  return new;
end;
$$ language plpgsql;

create trigger trg_products_search_vector
  before insert or update on products
  for each row execute function products_search_vector_update();

-- product <-> collection many-to-many
create table product_collections (
  product_id uuid not null references products(id) on delete cascade,
  collection_id uuid not null references collections(id) on delete cascade,
  section_id uuid references collection_sections(id) on delete set null,
  primary key (product_id, collection_id)
);
create index idx_product_collections_collection on product_collections (collection_id);

-- ---------------------------------------------------------------------------
-- PRODUCT VARIANTS
-- ---------------------------------------------------------------------------
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text unique not null,
  size text,
  color text,
  fit text,
  price_override numeric(10,2) check (price_override is null or price_override >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_urls text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_variants_product_size_color on product_variants (product_id, size, color);
create index idx_variants_color on product_variants (color);
create index idx_variants_size on product_variants (size);

-- ---------------------------------------------------------------------------
-- CARTS + CART ITEMS
-- ---------------------------------------------------------------------------
create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  guest_token text,
  status cart_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carts_owner_check check (user_id is not null or guest_token is not null)
);
create unique index idx_carts_active_user on carts (user_id) where status = 'active' and user_id is not null;
create unique index idx_carts_active_guest on carts (guest_token) where status = 'active' and guest_token is not null;

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  price_at_add numeric(10,2) not null,
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create index idx_cart_items_cart on cart_items (cart_id);

-- ---------------------------------------------------------------------------
-- ORDERS + ORDER ITEMS + STATUS HISTORY
-- ---------------------------------------------------------------------------
create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  order_number text unique not null,
  status order_status not null default 'pending',
  subtotal numeric(10,2) not null,
  shipping_cost numeric(10,2) not null default 0,
  tax numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  shipping_address_id uuid references addresses(id),
  shipping_address_snapshot jsonb,
  shipping_method text,
  stripe_payment_intent_id text unique,
  contact_email text,
  loyalty_points_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_orders_user on orders (user_id);
create index idx_orders_status on orders (status);
create index idx_orders_created_at on orders (created_at desc);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  product_title text not null,
  variant_label text,
  sku text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null
);
create index idx_order_items_order on order_items (order_id);

create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  changed_by uuid references users(id),
  note text,
  created_at timestamptz not null default now()
);
create index idx_order_status_history_order on order_status_history (order_id);

-- ---------------------------------------------------------------------------
-- WISHLIST + RECENTLY VIEWED
-- ---------------------------------------------------------------------------
create table wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index idx_wishlists_user on wishlists (user_id);

create table recently_viewed (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  session_token text,
  product_id uuid not null references products(id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create index idx_recently_viewed_user on recently_viewed (user_id, viewed_at desc);
create index idx_recently_viewed_session on recently_viewed (session_token, viewed_at desc);

-- ---------------------------------------------------------------------------
-- ADMIN AUDIT LOG
-- ---------------------------------------------------------------------------
create table admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);
create index idx_admin_audit_log_admin on admin_audit_log (admin_user_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_users_updated_at before update on users for each row execute function set_updated_at();
create trigger trg_products_updated_at before update on products for each row execute function set_updated_at();
create trigger trg_variants_updated_at before update on product_variants for each row execute function set_updated_at();
create trigger trg_collections_updated_at before update on collections for each row execute function set_updated_at();
create trigger trg_carts_updated_at before update on carts for each row execute function set_updated_at();
create trigger trg_orders_updated_at before update on orders for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY (defense in depth — backend uses service role and
-- bypasses these, but they protect against any accidental anon/authenticated
-- key usage)
-- ---------------------------------------------------------------------------
alter table users enable row level security;
alter table refresh_tokens enable row level security;
alter table addresses enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_status_history enable row level security;
alter table wishlists enable row level security;
alter table recently_viewed enable row level security;
alter table admin_audit_log enable row level security;
alter table products enable row level security;
alter table product_variants enable row level security;
alter table collections enable row level security;
alter table categories enable row level security;

-- Public read access for storefront catalog tables (still fine even though
-- the backend is the only real caller — keeps intent explicit if RLS is ever
-- exercised directly).
create policy "public read active products" on products for select using (status = 'active');
create policy "public read variants" on product_variants for select using (true);
create policy "public read collections" on collections for select using (is_active = true);
create policy "public read categories" on categories for select using (true);

-- No general policies are defined for user-owned tables (orders, carts,
-- addresses, wishlists, etc.) — by default all access to those is denied
-- under RLS unless performed via the service role key, which the Node.js
-- backend uses exclusively. This forces all real access through the API.
