create table rb_private.product_shipping_weights (
  kind text generated always as ('product'::text) stored,
  product_slug text not null,
  sku_id uuid not null,
  weight_grams integer check (weight_grams between 1 and 100000),
  revision integer not null check (revision > 0),
  primary key (product_slug, sku_id),
  foreign key (kind, product_slug) references rb_private.catalogue_entries on delete cascade
);

alter table rb_private.product_shipping_weights enable row level security;
alter table rb_private.product_shipping_weights force row level security;
grant select, insert on rb_private.product_shipping_weights to rb_api;
grant update (weight_grams, revision) on rb_private.product_shipping_weights to rb_api;

create policy product_shipping_weight_staff on rb_private.product_shipping_weights to rb_api
using (exists (
  select from rb_private.layout_publishers where user_id = nullif(current_setting('rb.user_id', true), '')::uuid
))
with check (exists (
  select from rb_private.layout_publishers where user_id = nullif(current_setting('rb.user_id', true), '')::uuid
));
