alter table rb_private.catalogue_entries
  add column archived boolean not null default false,
  add check (not (archived and published));

grant insert (kind, lookup_key, document, published), update (archived)
  on rb_private.catalogue_entries to rb_api;

create policy catalogue_create_drafts on rb_private.catalogue_entries
  for insert to rb_api with check (
    not published and not archived
    and exists (select from rb_private.layout_publishers
                where user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  );

-- A new test creates its linked kit in the same transaction.
create or replace function rb_private.create_pilot_kit() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  insert into rb_private.catalogue_entries (kind, lookup_key, document, published)
  values ('kit', new.lookup_key, jsonb_build_object('slug', new.lookup_key, 'title',
    coalesce(new.document ->> 'title', new.lookup_key) || ' kit'), new.published);
  return null;
end;
$$;

alter table rb_private.catalogue_copy_audit
  drop constraint catalogue_copy_audit_operation_check,
  add check (operation in ('copy', 'publication', 'create'));
