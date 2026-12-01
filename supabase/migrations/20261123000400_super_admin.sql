create table rb_private.super_admin (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id)
);
alter table rb_private.super_admin enable row level security;
alter table rb_private.super_admin force row level security;
create policy read_own_super_admin on rb_private.super_admin for select to rb_api
  using (user_id = nullif(current_setting('rb.user_id', true), '')::uuid);
grant select on rb_private.super_admin to rb_api;

alter table rb_private.layout_publishers add column granted_by uuid;
create policy super_admin_read_admins on rb_private.layout_publishers for select to rb_api
  using (exists (select from rb_private.super_admin));
create policy super_admin_add_admins on rb_private.layout_publishers for insert to rb_api
  with check (exists (select from rb_private.super_admin where user_id = granted_by));
grant insert on rb_private.layout_publishers to rb_api;

-- Restrict identity lookup to verified email and to the deployment's super admin.
create function rb_private.confirmed_staff_account(address text) returns uuid
language sql stable security definer set search_path = ''
as $$
  select u.id from auth.users u
  where lower(u.email) = lower(address) and u.email_confirmed_at is not null
    and u.deleted_at is null
    and exists (
      select from rb_private.super_admin
      where user_id = nullif(current_setting('rb.user_id', true), '')::uuid
    )
  limit 1
$$;
revoke all on function rb_private.confirmed_staff_account(text) from public;
grant execute on function rb_private.confirmed_staff_account(text) to rb_api;

create table rb_private.gateway_settings (
  singleton boolean primary key default true check (singleton),
  revision integer not null default 0,
  sealed_credentials text,
  updated_at timestamptz,
  updated_by uuid
);
insert into rb_private.gateway_settings default values;
alter table rb_private.gateway_settings enable row level security;
alter table rb_private.gateway_settings force row level security;
create policy super_admin_manage_gateway on rb_private.gateway_settings to rb_api
  using (exists (select from rb_private.super_admin))
  with check (exists (select from rb_private.super_admin where user_id = updated_by));
grant select, update on rb_private.gateway_settings to rb_api;

create table rb_private.gateway_settings_audit (
  revision integer primary key,
  actor uuid not null,
  action text not null check (action in ('replace', 'reset')),
  occurred_at timestamptz not null default now()
);
alter table rb_private.gateway_settings_audit enable row level security;
alter table rb_private.gateway_settings_audit force row level security;
create policy super_admin_audit_gateway on rb_private.gateway_settings_audit for insert to rb_api
  with check (exists (select from rb_private.super_admin where user_id = actor));
grant insert on rb_private.gateway_settings_audit to rb_api;
