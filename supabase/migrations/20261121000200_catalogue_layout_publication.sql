-- Grant publishers explicitly through database administration.
create table rb_private.layout_publishers (user_id uuid primary key);
alter table rb_private.layout_publishers enable row level security;
alter table rb_private.layout_publishers force row level security;
create policy read_own_publisher_grant on rb_private.layout_publishers for select to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);
grant select on rb_private.layout_publishers to rb_api;

-- One immutable row per publication. Revision 1 records the existing defaults.
create table rb_private.catalogue_layout_revisions (
  revision integer primary key check (revision > 0),
  hide_test_description boolean not null,
  hide_product_description boolean not null,
  published_at timestamptz not null default clock_timestamp(),
  published_by uuid,
  idempotency_key text,
  base_revision integer,
  unique (published_by, idempotency_key),
  check (
    (revision = 1 and published_by is null and idempotency_key is null and base_revision is null)
    or (revision > 1 and published_by is not null and idempotency_key is not null
      and base_revision is not null and base_revision = revision - 1)
  )
);
insert into rb_private.catalogue_layout_revisions (revision, hide_test_description, hide_product_description)
values (1, false, false);

alter table rb_private.catalogue_layout_revisions enable row level security;
alter table rb_private.catalogue_layout_revisions force row level security;
create policy read_published_layouts on rb_private.catalogue_layout_revisions for select to rb_api using (true);
create policy publish_layout on rb_private.catalogue_layout_revisions for insert to rb_api with check (
  published_by = nullif(current_setting('rb.user_id', true), '')::uuid
  and exists (select from rb_private.layout_publishers where user_id = published_by)
);
grant select, insert on rb_private.catalogue_layout_revisions to rb_api;
