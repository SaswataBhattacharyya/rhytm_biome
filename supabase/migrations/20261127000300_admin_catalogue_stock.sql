create table rb_private.catalogue_stock (
  kind text not null check (kind in ('kit', 'product')),
  lookup_key text not null,
  item_id text not null check (kind <> 'kit' or item_id = lookup_key),
  on_hand integer not null check (on_hand between 0 and 1000000),
  revision integer not null check (revision > 1),
  primary key (kind, lookup_key, item_id),
  foreign key (kind, lookup_key) references rb_private.catalogue_entries on delete cascade
);

alter table rb_private.catalogue_stock enable row level security;
alter table rb_private.catalogue_stock force row level security;
grant select, insert on rb_private.catalogue_stock to rb_api;
grant update (on_hand, revision) on rb_private.catalogue_stock to rb_api;

create policy catalogue_stock_staff on rb_private.catalogue_stock to rb_api
using (exists (
  select from rb_private.layout_publishers where user_id = nullif(current_setting('rb.user_id', true), '')::uuid
))
with check (exists (
  select from rb_private.layout_publishers where user_id = nullif(current_setting('rb.user_id', true), '')::uuid
));

alter table rb_private.catalogue_copy_audit
  drop constraint catalogue_copy_audit_operation_check,
  add constraint catalogue_copy_audit_operation_check
    check (operation in ('copy', 'publication', 'create', 'shipping_weight', 'cover', 'stock'));
