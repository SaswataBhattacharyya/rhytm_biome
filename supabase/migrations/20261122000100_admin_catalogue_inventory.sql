-- Staff inventory reads include unpublished records. Public reads still filter
-- explicitly on published, and ordinary callers retain the original RLS policy.
create policy catalogue_inventory_for_publishers on rb_private.catalogue_entries
  for select to rb_api using (
    exists (select from rb_private.layout_publishers
            where user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  );
