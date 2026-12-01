import { Body, ConflictException, Controller, Get, Headers, Inject, NotFoundException, Param, Put, UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { idempotencyKey } from './daily-contract.js';
import { requirePublisher } from './layout-publication.js';
import { UserId, validated } from './request.js';
import { lockCatalogueStock } from './stock-reservations.js';
import { DailyStore } from './store.js';

const itemId = z.string().min(1).max(160).refine(value => !value.includes('\0'));
const kindInput = z.enum(['kits', 'products']);
const stockInput = z.strictObject({
  item_id: itemId,
  base_revision: z.number().int().min(1).max(2_147_483_646),
  on_hand: z.number().int().min(0).max(1_000_000),
  reason: z.string().trim().min(1).max(240).refine(value => !value.includes('\0')),
});
type Stock = components['schemas']['AdminCatalogueStockItem'];

async function catalogueEntry(db: PoolClient, kind: string, id: string, lock = false) {
  const { rows: [entry] } = await db.query<{ archived: boolean; document: { skus?: {
    id: string; size_label: string; sku_code: string;
  }[] } }>(
    `select archived, document from rb_private.catalogue_entries
     where kind = $1 and lookup_key = $2 ${lock ? 'for update' : ''}`,
    [kind, id],
  );
  if (!entry) throw new NotFoundException('Catalogue item could not be found.');
  return entry;
}

async function stockForEntry(db: PoolClient, kind: string, id: string, entry: Awaited<ReturnType<typeof catalogueEntry>>) {
  const { rows } = await db.query<Pick<Stock, 'item_id' | 'on_hand' | 'revision'>>(
    'select item_id, on_hand, revision from rb_private.catalogue_stock where kind = $1 and lookup_key = $2',
    [kind, id],
  );
  const stock = new Map(rows.map(row => [row.item_id, row]));
  const items = kind === 'kit' ? [{ id, size_label: 'Kit', sku_code: null }] : entry.document.skus ?? [];
  return items.map(({ id: item_id, size_label: label, sku_code }) => ({
    item_id, label, sku_code,
    on_hand: stock.get(item_id)?.on_hand ?? null,
    revision: stock.get(item_id)?.revision ?? 1,
  }));
}

@Controller('v1/admin/catalogue/:kind/:id/stock')
export class AdminCatalogueStockController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get()
  read(@UserId() user: string, @Param('kind') kindParam: string, @Param('id') idParam: string) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = validated(kindInput, kindParam) === 'kits' ? 'kit' : 'product';
      const id = validated(itemId, idParam);
      const entry = await catalogueEntry(db, kind, id);
      return { data: await stockForEntry(db, kind, id, entry) };
    });
  }

  @Put()
  save(
    @UserId() user: string, @Param('kind') kindParam: string, @Param('id') idParam: string,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown,
  ) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = validated(kindInput, kindParam) === 'kits' ? 'kit' : 'product';
      const id = validated(itemId, idParam);
      const key = validated(idempotencyKey, header);
      const input = validated(stockInput, body);
      await db.query('select pg_advisory_xact_lock(82518, hashtext($1))', [`${user}:${key}`]);
      const { rows: [prior] } = await db.query<{ matches: boolean; result: Stock }>(
        `select operation = 'stock' and kind = $3 and base_revision = $4
            and previous ->> 'lookup_key' = $5 and previous ->> 'reason' = $6
            and result ->> 'item_id' = $7 and result -> 'on_hand' = to_jsonb($8::integer) as matches, result
         from rb_private.catalogue_copy_audit where actor = $1 and idempotency_key = $2`,
        [user, key, kind, input.base_revision, id, input.reason, input.item_id, input.on_hand],
      );
      if (prior) {
        if (!prior.matches) throw new ConflictException({ code: 'IDEMPOTENCY_CONFLICT', message: 'This save key was already used.' });
        return { data: prior.result };
      }

      await lockCatalogueStock(db, [{ kind, lookup_key: id, item_id: input.item_id }]);
      const entry = await catalogueEntry(db, kind, id, true);
      const current = (await stockForEntry(db, kind, id, entry)).find(item => item.item_id === input.item_id);
      if (!current) throw new NotFoundException('Stock item could not be found for this catalogue record.');
      if (entry.archived) {
        throw new ConflictException({ code: 'CATALOGUE_ARCHIVED', message: 'Restore this catalogue record before counting its stock.' });
      }
      if (current.revision !== input.base_revision) {
        throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'The stock count changed. Load the latest count and review your entry.' });
      }
      if (current.on_hand === input.on_hand) throw new UnprocessableEntityException('Enter a different stock count.');

      const data = { ...current, on_hand: input.on_hand, revision: current.revision + 1 };
      await db.query(
        `insert into rb_private.catalogue_stock (kind, lookup_key, item_id, on_hand, revision)
         values ($1, $2, $3, $4, $5)
         on conflict (kind, lookup_key, item_id) do update
         set on_hand = excluded.on_hand, revision = excluded.revision`,
        [kind, id, data.item_id, data.on_hand, data.revision],
      );
      await db.query(
        `insert into rb_private.catalogue_copy_audit
           (actor, idempotency_key, kind, base_revision, previous, result, operation)
         values ($1, $2, $3, $4, $5, $6, 'stock')`,
        [user, key, kind, current.revision, { ...current, lookup_key: id, reason: input.reason }, data],
      );
      return { data };
    });
  }
}
