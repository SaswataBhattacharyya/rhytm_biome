create table rb_private.sandbox_stock_reservations (
  order_id uuid not null references rb_private.sandbox_orders(id) on delete cascade,
  kind text not null check (kind in ('kit', 'product')),
  lookup_key text not null,
  item_id text not null,
  quantity integer not null check (quantity > 0),
  expires_at timestamptz not null,
  primary key (order_id, kind, lookup_key, item_id)
);

create index sandbox_stock_reservations_item
  on rb_private.sandbox_stock_reservations (kind, lookup_key, item_id);

alter table rb_private.sandbox_stock_reservations enable row level security;
alter table rb_private.sandbox_stock_reservations force row level security;
create policy order_owner on rb_private.sandbox_stock_reservations to rb_api
  using (exists (select from rb_private.sandbox_orders where id = order_id))
  with check (exists (select from rb_private.sandbox_orders where id = order_id));
grant select, insert on rb_private.sandbox_stock_reservations to rb_api;

alter table rb_private.sandbox_payments
  add column stock_release_status text check (stock_release_status in ('expired', 'cancelled')),
  add constraint sandbox_payment_stock_release_unpaid check (stock_release_status is null or paid_at is null);
grant update (stock_release_status) on rb_private.sandbox_payments to rb_api;

-- The API can check availability across accounts without reading their orders or private counts.
create function rb_private.catalogue_has_stock(text, text, text, integer) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select s.on_hand - coalesce((
      select sum(r.quantity)
      from rb_private.sandbox_stock_reservations r
      left join rb_private.sandbox_payments p on p.order_id = r.order_id
      where r.kind = s.kind and r.lookup_key = s.lookup_key and r.item_id = s.item_id
        and p.stock_release_status is null
        and (r.expires_at > statement_timestamp() or p.order_id is not null)
    ), 0) >= $4
    from rb_private.catalogue_stock s
    where s.kind = $1 and s.lookup_key = $2 and s.item_id = $3
  ), true)
$$;
revoke all on function rb_private.catalogue_has_stock(text, text, text, integer) from public;
grant execute on function rb_private.catalogue_has_stock(text, text, text, integer) to rb_api;
