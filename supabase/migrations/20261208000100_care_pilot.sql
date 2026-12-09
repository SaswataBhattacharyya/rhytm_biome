-- Relay 31 · first connected care slice (synthetic pilot only).
-- Paid sandbox order → shipment → kit (test booking) → activation → sample
-- return → lab status → reviewed report release → owner-only report access.
-- Customer reads are owner-scoped by row policies. Operations staff are granted
-- through database administration, like layout publishers.

-- Account settings shared by web and native (display and notification choices).
create table rb_private.account_settings (
  user_id uuid primary key references rb_private.profiles on delete cascade,
  revision integer not null default 1 check (revision >= 1),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object')
);

-- Operations staff. `can_release` marks clinical reviewers who may release reports.
create table rb_private.care_operators (
  user_id uuid primary key,
  can_release boolean not null default false
);

create table rb_private.shipments (
  id uuid primary key,
  order_id uuid not null references rb_private.sandbox_orders on delete cascade,
  user_id uuid not null references rb_private.profiles,
  direction text not null check (direction in ('product', 'kit', 'return_sample')),
  status text not null check (status in ('dispatched', 'delivered')),
  awb text,
  eta timestamptz,
  last_event_at timestamptz not null default clock_timestamp(),
  revision integer not null default 1 check (revision >= 1),
  unique (order_id, direction)
);
create index shipments_by_account on rb_private.shipments (user_id, last_event_at desc);

-- One row per physical kit (a Couples kit is two bookings, one per participant).
create table rb_private.test_bookings (
  id uuid primary key,
  user_id uuid not null references rb_private.profiles,
  order_id uuid not null references rb_private.sandbox_orders on delete cascade,
  line_id uuid not null,
  unit smallint not null check (unit >= 1),
  shipment_id uuid not null references rb_private.shipments,
  title text not null,
  domain text not null check (domain in ('gut', 'skin', 'vaginal', 'scalp')),
  participant_key text not null default 'self' check (participant_key in ('self', 'partner')),
  participant_label text not null default 'You',
  kit_code_hash text not null unique,
  status text not null check (status in (
    'dispatched', 'delivered', 'activated', 'sample_sent', 'lab_received', 'processing', 'delayed', 'report_ready'
  )),
  expected_by date,
  updated_at timestamptz not null default clock_timestamp(),
  revision integer not null default 1 check (revision >= 1),
  unique (order_id, line_id, unit)
);
create index test_bookings_by_account on rb_private.test_bookings (user_id, updated_at desc);

create table rb_private.test_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references rb_private.test_bookings on delete cascade,
  user_id uuid not null references rb_private.profiles,
  status text not null,
  source text not null check (source in ('customer', 'operations', 'lab', 'review')),
  occurred_at timestamptz not null default clock_timestamp()
);
create index test_events_by_booking on rb_private.test_events (booking_id, id);

create table rb_private.reports (
  id uuid primary key,
  booking_id uuid not null references rb_private.test_bookings on delete cascade,
  user_id uuid not null references rb_private.profiles,
  version integer not null default 1 check (version >= 1),
  status text not null check (status in ('in_review', 'released', 'superseded')),
  prepared_by uuid not null,
  released_by uuid,
  released_at timestamptz,
  first_viewed_at timestamptz,
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  unique (booking_id, version),
  -- A released report names a reviewer other than the person who prepared it.
  check ((status = 'in_review') = (released_at is null)),
  check (released_by is null or released_by <> prepared_by)
);

do $migration$
declare relation text;
begin
  foreach relation in array array['account_settings', 'care_operators', 'shipments', 'test_bookings', 'test_events', 'reports']
  loop
    execute format('alter table rb_private.%I enable row level security', relation);
    execute format('alter table rb_private.%I force row level security', relation);
  end loop;
end
$migration$;

create policy owner_only on rb_private.account_settings to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);

create policy read_own_operator_grant on rb_private.care_operators for select to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);

-- Customers read their own rows. Operators read and write every row.
create function rb_private.is_care_operator() returns boolean
language sql stable set search_path = ''
as $$ select exists (select from rb_private.care_operators where user_id = nullif(current_setting('rb.user_id', true), '')::uuid) $$;
revoke all on function rb_private.is_care_operator() from public;
grant execute on function rb_private.is_care_operator() to rb_api;

create policy owner_read on rb_private.shipments for select to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid or rb_private.is_care_operator());
create policy operator_write on rb_private.shipments for insert to rb_api with check (rb_private.is_care_operator());
create policy operator_update on rb_private.shipments for update to rb_api using (rb_private.is_care_operator());

create policy owner_read on rb_private.test_bookings for select to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid or rb_private.is_care_operator());
create policy operator_write on rb_private.test_bookings for insert to rb_api with check (rb_private.is_care_operator());
-- Owners advance their own kit (activation, sample handover); the API enforces the allowed transitions.
create policy owner_or_operator_update on rb_private.test_bookings for update to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid or rb_private.is_care_operator())
  with check (user_id = nullif(current_setting('rb.user_id', true), '')::uuid or rb_private.is_care_operator());

create policy owner_read on rb_private.test_events for select to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid or rb_private.is_care_operator());
create policy owner_or_operator_insert on rb_private.test_events for insert to rb_api
  with check (user_id = nullif(current_setting('rb.user_id', true), '')::uuid or rb_private.is_care_operator());

-- Owners see only released or superseded reports; drafts in review stay with operations.
create policy owner_read_released on rb_private.reports for select to rb_api
  using ((user_id = nullif(current_setting('rb.user_id', true), '')::uuid and status <> 'in_review') or rb_private.is_care_operator());
create policy operator_write on rb_private.reports for insert to rb_api with check (rb_private.is_care_operator());
create policy operator_update on rb_private.reports for update to rb_api
  using (rb_private.is_care_operator()) with check (rb_private.is_care_operator());

-- The owner's first read is recorded through this narrow function instead of an update grant.
create function rb_private.mark_report_viewed(report uuid) returns void
language sql security definer set search_path = ''
as $$
  update rb_private.reports set first_viewed_at = clock_timestamp()
  where id = report and first_viewed_at is null and status = 'released'
    and user_id = nullif(current_setting('rb.user_id', true), '')::uuid
$$;
revoke all on function rb_private.mark_report_viewed(uuid) from public;
grant execute on function rb_private.mark_report_viewed(uuid) to rb_api;

-- Operations reads paid orders to dispatch them.
create policy care_operator_read on rb_private.sandbox_orders for select to rb_api using (rb_private.is_care_operator());
create policy care_operator_read on rb_private.sandbox_payments for select to rb_api using (rb_private.is_care_operator());
-- Operators write idempotency receipts under their own identity (mutation_receipts stays owner-only).

grant select, insert, update on rb_private.account_settings to rb_api;
grant select on rb_private.care_operators to rb_api;
grant select, insert, update (status, awb, eta, last_event_at, revision) on rb_private.shipments to rb_api;
grant select, insert, update (status, expected_by, updated_at, revision) on rb_private.test_bookings to rb_api;
grant select, insert on rb_private.test_events to rb_api;
grant select, insert, update (status, released_by, released_at) on rb_private.reports to rb_api;
grant usage on all sequences in schema rb_private to rb_api;
