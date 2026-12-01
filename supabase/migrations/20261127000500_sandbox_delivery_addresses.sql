create table rb_private.delivery_addresses (
  id uuid primary key,
  user_id uuid not null references rb_private.profiles on delete cascade,
  revision integer not null default 1 check (revision >= 1),
  details jsonb not null check (jsonb_typeof(details) = 'object')
);
create index delivery_addresses_user_id on rb_private.delivery_addresses (user_id, id);
alter table rb_private.delivery_addresses enable row level security;
alter table rb_private.delivery_addresses force row level security;
create policy owner_only on rb_private.delivery_addresses to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);
grant select, insert, update, delete on rb_private.delivery_addresses to rb_api;

-- Keep the quote bound to a revision without copying the address into commerce records.
alter table rb_private.sandbox_quotes
  add column delivery_address_id uuid,
  add column delivery_address_revision integer check (delivery_address_revision > 0),
  add check ((delivery_address_id is null) = (delivery_address_revision is null));
