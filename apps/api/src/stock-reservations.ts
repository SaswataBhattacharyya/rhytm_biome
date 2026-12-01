import type { PoolClient } from 'pg';

export type StockKey = { kind: string; lookup_key: string; item_id: string };

export async function lockCatalogueStock(db: PoolClient, keys: StockKey[]) {
  // Sort by the actual advisory lock ID, including the possibility of a hash collision.
  const { rows } = await db.query<{ lock_id: number }>(
    `select distinct hashtext(jsonb_build_array(kind, lookup_key, item_id)::text) as lock_id
     from jsonb_to_recordset($1::jsonb) as item(kind text, lookup_key text, item_id text)
     order by lock_id`,
    [JSON.stringify(keys)],
  );
  for (const { lock_id } of rows) {
    await db.query('select pg_advisory_xact_lock(82519, $1)', [lock_id]);
  }
}

export async function reserveOrderStock(db: PoolClient, orderId: string, items: (StockKey & { quantity: number })[]) {
  await db.query(
    `insert into rb_private.sandbox_stock_reservations (order_id, kind, lookup_key, item_id, quantity, expires_at)
     select $1, kind, lookup_key, item_id, quantity, statement_timestamp() + interval '15 minutes'
     from jsonb_to_recordset($2::jsonb) as item(kind text, lookup_key text, item_id text, quantity integer)`,
    [orderId, JSON.stringify(items)],
  );
}

export async function lockOrderReservation(db: PoolClient, orderId: string) {
  const { rows } = await db.query<StockKey>(
    'select kind, lookup_key, item_id from rb_private.sandbox_stock_reservations where order_id = $1', [orderId],
  );
  await lockCatalogueStock(db, rows);
}

export async function stockReservationExpired(db: PoolClient, orderId: string) {
  const { rowCount } = await db.query(
    'select 1 from rb_private.sandbox_stock_reservations where order_id = $1 and expires_at <= statement_timestamp() limit 1',
    [orderId],
  );
  return Boolean(rowCount);
}
