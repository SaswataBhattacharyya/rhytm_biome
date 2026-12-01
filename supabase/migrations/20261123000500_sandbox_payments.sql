-- Used only by the trusted API. The owner-facing endpoint exposes status, never this value.
create function rb_private.active_gateway_credentials() returns table(revision integer, sealed_credentials text)
language sql stable security definer set search_path = ''
as $$
  select revision, sealed_credentials from rb_private.gateway_settings
  where singleton and sealed_credentials is not null
$$;
revoke all on function rb_private.active_gateway_credentials() from public;
grant execute on function rb_private.active_gateway_credentials() to rb_api;

create table rb_private.sandbox_payments (
  order_id uuid primary key references rb_private.sandbox_orders(id) on delete cascade,
  gateway_revision integer not null,
  paid_at timestamptz
);
alter table rb_private.sandbox_payments enable row level security;
alter table rb_private.sandbox_payments force row level security;
create policy order_owner on rb_private.sandbox_payments to rb_api
  using (exists (select from rb_private.sandbox_orders where id = order_id))
  with check (exists (select from rb_private.sandbox_orders where id = order_id));
grant select, insert, update (paid_at) on rb_private.sandbox_payments to rb_api;
