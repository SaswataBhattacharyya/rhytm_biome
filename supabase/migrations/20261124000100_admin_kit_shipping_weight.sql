alter table rb_private.catalogue_entries
  add column shipping_weight_grams integer
    check (shipping_weight_grams is null or (kind = 'kit' and shipping_weight_grams between 1 and 100000)),
  add column shipping_weight_revision integer not null default 1
    check (shipping_weight_revision > 0);

grant update (shipping_weight_grams, shipping_weight_revision) on rb_private.catalogue_entries to rb_api;

alter table rb_private.catalogue_copy_audit
  drop constraint catalogue_copy_audit_operation_check,
  add constraint catalogue_copy_audit_operation_check
    check (operation in ('copy', 'publication', 'create', 'shipping_weight'));
