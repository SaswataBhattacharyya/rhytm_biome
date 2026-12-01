grant update (published) on rb_private.catalogue_entries to rb_api;

alter table rb_private.catalogue_copy_audit
  add column operation text not null default 'copy'
  check (operation in ('copy', 'publication'));
