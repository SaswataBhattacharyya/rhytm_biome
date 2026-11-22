create table rb_private.sandbox_quotes (
  id uuid primary key,
  user_id uuid not null references rb_private.profiles,
  cart_id uuid not null references rb_private.sandbox_carts (id),
  document jsonb not null
);

create table rb_private.sandbox_orders (
  id uuid primary key,
  user_id uuid not null references rb_private.profiles,
  quote_id uuid not null unique references rb_private.sandbox_quotes,
  created_at timestamptz not null default now(),
  document jsonb not null
);

create index sandbox_orders_by_account on rb_private.sandbox_orders (user_id, created_at desc, id desc);

alter table rb_private.sandbox_quotes enable row level security;
alter table rb_private.sandbox_quotes force row level security;
alter table rb_private.sandbox_orders enable row level security;
alter table rb_private.sandbox_orders force row level security;

create policy owner_only on rb_private.sandbox_quotes to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);
create policy owner_only on rb_private.sandbox_orders to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);

grant select, insert on rb_private.sandbox_quotes, rb_private.sandbox_orders to rb_api;
