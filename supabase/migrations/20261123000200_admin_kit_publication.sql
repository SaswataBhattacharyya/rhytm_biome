-- Give existing pilot offers independent publication without changing cart IDs.
alter table rb_private.catalogue_entries
  drop constraint catalogue_entries_kind_check,
  add check (kind in ('test', 'product', 'kit')),
  add column kit_parent_kind text generated always as
    (case when kind = 'kit' then 'test'::text end) stored,
  add foreign key (kit_parent_kind, lookup_key)
    references rb_private.catalogue_entries (kind, lookup_key) on delete cascade;

alter table rb_private.catalogue_copy_audit
  drop constraint catalogue_copy_audit_kind_check,
  add check (kind in ('test', 'product', 'kit'));

-- Offers inherit their existing effective visibility from the parent test.
-- Their own status starts published even for currently unpublished tests.
insert into rb_private.catalogue_entries (kind, lookup_key, document, published)
select 'kit', lookup_key, jsonb_build_object('slug', lookup_key, 'title',
  coalesce(document ->> 'title', lookup_key) || ' kit'), true
from rb_private.catalogue_entries where kind = 'test';

create function rb_private.create_pilot_kit() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  insert into rb_private.catalogue_entries (kind, lookup_key, document, published)
  values ('kit', new.lookup_key, jsonb_build_object('slug', new.lookup_key, 'title',
    coalesce(new.document ->> 'title', new.lookup_key) || ' kit'), true);
  return null;
end;
$$;

revoke all on function rb_private.create_pilot_kit() from public;
create trigger create_pilot_kit
after insert on rb_private.catalogue_entries
for each row when (new.kind = 'test') execute function rb_private.create_pilot_kit();
