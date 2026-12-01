alter table rb_private.catalogue_entries
  add column cover_revision integer not null default 1 check (cover_revision > 0);
grant update (cover_revision) on rb_private.catalogue_entries to rb_api;

create table rb_private.catalogue_covers (
  kind text not null check (kind in ('kit', 'product')),
  lookup_key text not null,
  id uuid not null unique,
  bytes bytea not null check (octet_length(bytes) between 1 and 524288),
  primary key (kind, lookup_key),
  foreign key (kind, lookup_key) references rb_private.catalogue_entries on delete cascade
);

alter table rb_private.catalogue_covers enable row level security;
alter table rb_private.catalogue_covers force row level security;
grant select, insert, update, delete on rb_private.catalogue_covers to rb_api;

create policy catalogue_cover_public_read on rb_private.catalogue_covers for select to rb_api using (
  exists (select from rb_private.catalogue_entries owner
    where owner.kind = catalogue_covers.kind and owner.lookup_key = catalogue_covers.lookup_key and owner.published)
  and (kind = 'product' or exists (select from rb_private.catalogue_entries parent
    where parent.kind = 'test' and parent.lookup_key = catalogue_covers.lookup_key and parent.published))
);

create policy catalogue_cover_staff on rb_private.catalogue_covers to rb_api using (
  exists (select from rb_private.layout_publishers where user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
) with check (
  exists (select from rb_private.layout_publishers where user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
);

alter table rb_private.catalogue_copy_audit
  drop constraint catalogue_copy_audit_operation_check,
  add constraint catalogue_copy_audit_operation_check
    check (operation in ('copy', 'publication', 'create', 'shipping_weight', 'cover'));
