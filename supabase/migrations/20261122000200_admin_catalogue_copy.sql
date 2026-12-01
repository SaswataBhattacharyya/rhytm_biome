alter table rb_private.catalogue_entries
  add column copy_revision integer not null default 1 check (copy_revision >= 1);

grant update (document, copy_revision) on rb_private.catalogue_entries to rb_api;

create policy catalogue_copy_for_publishers on rb_private.catalogue_entries
  for update to rb_api using (
    exists (select from rb_private.layout_publishers
            where user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  ) with check (
    exists (select from rb_private.layout_publishers
            where user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  );

create table rb_private.catalogue_copy_audit (
  actor uuid not null,
  idempotency_key text not null,
  kind text not null check (kind in ('test', 'product')),
  base_revision integer not null,
  previous jsonb not null,
  result jsonb not null,
  saved_at timestamptz not null default now(),
  primary key (actor, idempotency_key)
);

alter table rb_private.catalogue_copy_audit enable row level security;
alter table rb_private.catalogue_copy_audit force row level security;
grant select, insert on rb_private.catalogue_copy_audit to rb_api;

create policy catalogue_copy_audit_read on rb_private.catalogue_copy_audit
  for select to rb_api using (
    actor = nullif(current_setting('rb.user_id', true), '')::uuid
    and exists (select from rb_private.layout_publishers where user_id = actor)
  );

create policy catalogue_copy_audit_append on rb_private.catalogue_copy_audit
  for insert to rb_api with check (
    actor = nullif(current_setting('rb.user_id', true), '')::uuid
    and exists (select from rb_private.layout_publishers where user_id = actor)
  );
