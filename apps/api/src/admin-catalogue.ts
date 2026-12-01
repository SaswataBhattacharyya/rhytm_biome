import { randomUUID } from 'node:crypto';
import {
  Body, ConflictException, Controller, Get, Headers, Inject, NotFoundException, Param, Post, Put, Query,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { idempotencyKey } from './daily-contract.js';
import { requirePublisher } from './layout-publication.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

const kindInput = z.enum(['tests', 'kits', 'products']);
const entryKinds = { tests: 'test', kits: 'kit', products: 'product' } as const;
const copyKindInput = z.enum(['tests', 'products']);
const copyIdInput = z.string().min(1).max(160).refine(value => !value.includes('\0'));
const copyText = (max: number) => z.string().trim().refine(
  value => !value.includes('\0') && Array.from(value).length <= max,
);
const baseRevision = z.number().int().min(1).max(2_147_483_646);
const shippingWeightInput = z.strictObject({
  base_revision: baseRevision,
  weight_grams: z.number().int().min(1).max(100_000).nullable(),
});
const copyFields = { title: copyText(120).refine(Boolean), description: copyText(1200) };
const reportFamily = z.enum(['gut', 'skin', 'vaginal', 'infant', 'pet', 'protein']);
const copyInput = z.strictObject({ base_revision: baseRevision, ...copyFields, category: reportFamily.nullable().optional() });
const price = z.number().int().min(0).max(100_000_000);
const newTest = z.strictObject({
  ...copyFields, domain: reportFamily,
  specimen_type: copyText(120).refine(Boolean), eligibility_summary: copyText(1200).refine(Boolean),
  price_paise: price,
});
const newProduct = z.strictObject({
  ...copyFields, slug: z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  format: copyText(80).refine(Boolean), size_label: copyText(80).refine(Boolean), price_paise: price,
});
const statusInput = z.enum(['published', 'unpublished', 'archived']);
const publicationInput = z.strictObject({
  base_revision: baseRevision,
  status: statusInput,
});
const pageInput = z.strictObject({
  limit: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(1).max(100)).default(50),
  cursor: z.string().min(1).max(160).optional(),
  search: z.string().trim().max(100).optional(),
  status: statusInput.optional(),
});
type Item = components['schemas']['AdminCatalogueInventoryItem'];
type Copy = components['schemas']['AdminCatalogueCopyResponse']['data'];
type ShippingWeight = components['schemas']['AdminKitShippingWeightResponse']['data'];

const statusColumn = `case when archived then 'archived' when published then 'published' else 'unpublished' end`;
const copyColumns = `lookup_key as id, coalesce(document ->> 'title', lookup_key) as title,
  coalesce(document ->> 'description', '') as description,
  ${statusColumn} as status, copy_revision as revision`;
const categorizedCopyColumns = `${copyColumns}, document ->> 'category' as category`;
type CopyRow = Omit<Copy, 'category'> & { category: Copy['category'] | null };

function toCopyRecord({ category, ...copy }: CopyRow): Copy {
  return category === null ? copy : { ...copy, category };
}
const kitWeightColumns = `lookup_key as id, shipping_weight_revision as revision, shipping_weight_grams as weight_grams`;

type VariantWeight = components['schemas']['AdminProductShippingWeightsResponse']['data'][number];

async function readVariantWeights(db: PoolClient, product: string, sku?: string) {
  const { rows } = await db.query<VariantWeight>(
    `select sku.item ->> 'id' as id, sku.item ->> 'sku_code' as sku_code, sku.item ->> 'size_label' as size_label,
        coalesce(weight.revision, 1) as revision, weight.weight_grams
     from rb_private.catalogue_entries product
     cross join lateral jsonb_array_elements(product.document -> 'skus') with ordinality as sku(item, position)
     left join rb_private.product_shipping_weights weight
       on weight.product_slug = product.lookup_key and weight.sku_id::text = sku.item ->> 'id'
     where product.kind = 'product' and product.lookup_key = $1
       and ($2::text is null or sku.item ->> 'id' = $2)
     order by sku.position`,
    [product, sku ?? null],
  );
  return rows;
}

function toShippingWeight({ id, revision, weight_grams }: VariantWeight): ShippingWeight {
  return { id, revision, weight_grams };
}

@Controller('v1/admin/catalogue')
export class AdminCatalogueController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get('kits/:id/shipping-weight')
  readKitWeight(@UserId() user: string, @Param('id') idParam: string) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const id = validated(copyIdInput, idParam);
      const { rows: [data] } = await db.query<ShippingWeight>(
        `select ${kitWeightColumns} from rb_private.catalogue_entries where kind = 'kit' and lookup_key = $1`,
        [id],
      );
      if (!data) throw new NotFoundException('Kit could not be found.');
      return { data };
    });
  }

  @Get('products/:id/shipping-weights')
  readProductWeights(@UserId() user: string, @Param('id') idParam: string) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const id = validated(copyIdInput, idParam);
      const { rowCount } = await db.query(
        "select 1 from rb_private.catalogue_entries where kind = 'product' and lookup_key = $1", [id],
      );
      if (!rowCount) throw new NotFoundException('Product could not be found.');
      return { data: await readVariantWeights(db, id) };
    });
  }

  @Get('products/:id/skus/:sku/shipping-weight')
  readProductWeight(@UserId() user: string, @Param('id') idParam: string, @Param('sku') skuParam: string) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const [variant] = await readVariantWeights(db, validated(copyIdInput, idParam), validated(z.uuid(), skuParam).toLowerCase());
      if (!variant) throw new NotFoundException('Product variant could not be found.');
      return { data: toShippingWeight(variant) };
    });
  }

  @Put(['kits/:id/shipping-weight', 'products/:id/skus/:sku/shipping-weight'])
  saveShippingWeight(
    @UserId() user: string, @Param('id') idParam: string, @Param('sku') skuParam: string | undefined,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown,
  ) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const id = validated(copyIdInput, idParam);
      const sku = skuParam === undefined ? null : validated(z.uuid(), skuParam).toLowerCase();
      const kind = sku ? 'product' : 'kit';
      const label = sku ? 'product variant' : 'kit';
      const key = validated(idempotencyKey, header);
      const input = validated(shippingWeightInput, body);
      await db.query('select pg_advisory_xact_lock(82518, hashtext($1))', [`${user}:${key}`]);
      const { rows: [prior] } = await db.query<{ matches: boolean; result: ShippingWeight }>(
        `select operation = 'shipping_weight' and kind = $3 and base_revision = $4
            and result ->> 'id' = $5 and result -> 'weight_grams' = $6::jsonb
            and (previous ->> 'product_slug') is not distinct from $7::text as matches, result
         from rb_private.catalogue_copy_audit where actor = $1 and idempotency_key = $2`,
        [user, key, kind, input.base_revision, sku ?? id, JSON.stringify(input.weight_grams), sku ? id : null],
      );
      if (prior) {
        if (!prior.matches) throw new ConflictException({ code: 'IDEMPOTENCY_CONFLICT', message: 'This save key was already used.' });
        return { data: prior.result };
      }
      const { rows: [entry] } = await db.query<ShippingWeight & { archived: boolean }>(
        `select ${kitWeightColumns}, archived from rb_private.catalogue_entries
         where kind = $1 and lookup_key = $2 for update`,
        [kind, id],
      );
      if (!entry) throw new NotFoundException(sku ? 'Product could not be found.' : 'Kit could not be found.');
      const [variant] = sku ? await readVariantWeights(db, id, sku) : [];
      if (sku && !variant) throw new NotFoundException('Product variant could not be found.');
      const current = variant ? toShippingWeight(variant) : entry;
      if (current.revision !== input.base_revision) {
        throw new ConflictException({ code: 'REVISION_CONFLICT', message: `This ${label} changed. Reload it and review the weight before saving.` });
      }
      if (entry.archived) {
        throw new ConflictException({ code: 'CATALOGUE_ARCHIVED', message: `Restore this ${kind} before changing its shipping weight.` });
      }
      const { rows: [data] } = sku
        ? await db.query<ShippingWeight>(
          `insert into rb_private.product_shipping_weights (product_slug, sku_id, weight_grams, revision)
           values ($1, $2, $3, 2)
           on conflict (product_slug, sku_id) do update
           set weight_grams = excluded.weight_grams, revision = product_shipping_weights.revision + 1
           returning sku_id as id, revision, weight_grams`,
          [id, sku, input.weight_grams],
        )
        : await db.query<ShippingWeight>(
          `update rb_private.catalogue_entries
           set shipping_weight_grams = $2, shipping_weight_revision = shipping_weight_revision + 1
           where kind = 'kit' and lookup_key = $1 returning ${kitWeightColumns}`,
          [id, input.weight_grams],
        );
      await db.query(
        `insert into rb_private.catalogue_copy_audit
           (actor, idempotency_key, kind, base_revision, previous, result, operation)
         values ($1, $2, $3, $4, $5, $6, 'shipping_weight')`,
        [user, key, kind, input.base_revision, sku ? { ...current, product_slug: id } : current, data],
      );
      return { data };
    });
  }

  @Post(':kind')
  create(
    @UserId() user: string, @Param('kind') kindParam: string,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown,
  ) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = entryKinds[validated(copyKindInput, kindParam)];
      const key = validated(idempotencyKey, header);
      const input = kind === 'test' ? validated(newTest, body) : validated(newProduct, body);
      await db.query('select pg_advisory_xact_lock(82518, hashtext($1))', [`${user}:${key}`]);
      const { rows: [prior] } = await db.query<{ matches: boolean; result: Copy }>(
        `select operation = 'create' and kind = $3 and previous = $4::jsonb as matches, result
         from rb_private.catalogue_copy_audit where actor = $1 and idempotency_key = $2`,
        [user, key, kind, input],
      );
      if (prior) {
        if (!prior.matches) throw new ConflictException({ code: 'IDEMPOTENCY_CONFLICT', message: 'This save key was already used.' });
        return { data: prior.result };
      }
      const id = randomUUID();
      const lookup = 'slug' in input ? input.slug : id;
      const document = 'slug' in input
        ? {
            id, slug: input.slug, title: input.title, description: input.description, version: 1, media: [],
            skus: [{
              id: randomUUID(), sku_code: `${input.slug}-standard`, format: input.format,
              size_label: input.size_label, price_paise: input.price_paise, currency: 'INR', available: true,
            }],
          }
        : { ...input, id, version_id: randomUUID(), currency: 'INR' };
      const { rows: [data] } = await db.query<Copy>(
        `insert into rb_private.catalogue_entries (kind, lookup_key, document)
         values ($1, $2, $3) on conflict (kind, lookup_key) do nothing returning ${copyColumns}`,
        [kind, lookup, document],
      );
      if (!data) throw new ConflictException({ code: 'CATALOGUE_ID_IN_USE', message: 'This product URL is already in use.' });
      await db.query(
        `insert into rb_private.catalogue_copy_audit
         (actor, idempotency_key, kind, base_revision, previous, result, operation)
         values ($1, $2, $3, 0, $4, $5, 'create')`,
        [user, key, kind, input, data],
      );
      return { data };
    });
  }

  @Get(':kind/:id/copy')
  readCopy(@UserId() user: string, @Param('kind') kindParam: string, @Param('id') idParam: string) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = entryKinds[validated(kindInput, kindParam)];
      const id = validated(copyIdInput, idParam);
      const { rows: [data] } = await db.query<CopyRow>(
        `select ${categorizedCopyColumns} from rb_private.catalogue_entries where kind = $1 and lookup_key = $2`,
        [kind, id],
      );
      if (!data) throw new NotFoundException('Catalogue record could not be found.');
      return { data: toCopyRecord(data) };
    });
  }

  @Put(':kind/:id/copy')
  saveCopy(
    @UserId() user: string, @Param('kind') kindParam: string, @Param('id') idParam: string,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown,
  ) {
    return this.mutate(user, kindParam, idParam, header, body, 'copy');
  }

  @Put(':kind/:id/publication')
  savePublication(
    @UserId() user: string, @Param('kind') kindParam: string, @Param('id') idParam: string,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown,
  ) {
    return this.mutate(user, kindParam, idParam, header, body, 'publication');
  }

  private mutate(
    user: string, kindParam: string, idParam: string, header: unknown, body: unknown,
    operation: 'copy' | 'publication',
  ) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = entryKinds[validated(operation === 'copy' ? copyKindInput : kindInput, kindParam)];
      const id = validated(copyIdInput, idParam);
      const key = validated(idempotencyKey, header);
      const input = operation === 'copy' ? validated(copyInput, body) : validated(publicationInput, body);
      const categoryEdit = 'category' in input ? input.category : undefined;
      if (categoryEdit !== undefined && kind !== 'product') {
        throw new UnprocessableEntityException('Categories apply to products only.');
      }
      const base = input.base_revision;
      await db.query('select pg_advisory_xact_lock(82518, hashtext($1))', [`${user}:${key}`]);
      const { rows: [prior] } = await db.query<{ kind: string; base_revision: number; result: Copy; operation: string; previous: { requested_category?: typeof categoryEdit } }>(
        `select kind, base_revision, result, operation, previous from rb_private.catalogue_copy_audit
         where actor = $1 and idempotency_key = $2`,
        [user, key],
      );
      if (prior) {
        const { result } = prior;
        const matches = 'status' in input ? input.status === result.status
          : result.title === input.title && result.description === input.description &&
            prior.previous?.requested_category === categoryEdit;
        if (prior.operation !== operation || prior.kind !== kind || result.id !== id || prior.base_revision !== base || !matches) {
          throw new ConflictException({ code: 'IDEMPOTENCY_CONFLICT', message: 'This save key was already used.' });
        }
        return { data: result };
      }
      const { rows: [current] } = await db.query<CopyRow>(
        `select ${categorizedCopyColumns} from rb_private.catalogue_entries
         where kind = $1 and lookup_key = $2 for update`,
        [kind, id],
      );
      if (!current) throw new NotFoundException('Catalogue record could not be found.');
      if (current.revision !== base) {
        throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'This record changed. Reload it before saving.' });
      }
      if (current.status === 'archived' && (!('status' in input) || input.status === 'published')) {
        throw new ConflictException({ code: 'CATALOGUE_ARCHIVED', message: 'Restore this record to unpublished before editing or publishing it.' });
      }
      const saved = 'status' in input
        ? input.status === current.status ? current : (await db.query<CopyRow>(
          `update rb_private.catalogue_entries set published = $3, archived = $4, copy_revision = copy_revision + 1
           where kind = $1 and lookup_key = $2 returning ${categorizedCopyColumns}`,
          [kind, id, input.status === 'published', input.status === 'archived'],
        )).rows[0]
        : (await db.query<CopyRow>(
          `update rb_private.catalogue_entries
           set document = (case when $4::boolean then document - 'category' else document end) || $3::jsonb,
               copy_revision = copy_revision + 1
           where kind = $1 and lookup_key = $2 returning ${categorizedCopyColumns}`,
          [kind, id, { title: input.title, description: input.description, category: categoryEdit ?? undefined }, categoryEdit === null],
        )).rows[0];
      const data = toCopyRecord(saved);
      await db.query(
        `insert into rb_private.catalogue_copy_audit
           (actor, idempotency_key, kind, base_revision, previous, result, operation)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [user, key, kind, base, { ...toCopyRecord(current), requested_category: categoryEdit }, data, operation],
      );
      return { data };
    });
  }

  @Get(':kind')
  list(@UserId() user: string, @Param('kind') kindParam: string, @Query() query: unknown) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = validated(kindInput, kindParam);
      const { cursor, limit, search, status } = validated(pageInput, query);
      const { rows } = await db.query<Item>(
        `select lookup_key as id, coalesce(document ->> 'title', lookup_key) as title,
           ${statusColumn} as status,
           case when kind = 'kit' then lookup_key else null end as linked_test_id
         from rb_private.catalogue_entries
         where kind = $1
           and ($2::text is null or lookup_key > $2)
           and ($3::text is null or ${statusColumn} = $3)
           and ($4::text is null or strpos(lower(coalesce(document ->> 'title', '')), lower($4)) > 0
             or strpos(lower(lookup_key), lower($4)) > 0)
         order by lookup_key
         limit $5`,
        [entryKinds[kind], cursor ?? null, status ?? null, search ?? null, limit + 1],
      );
      const data = rows.slice(0, limit);
      return { data, meta: { next_cursor: rows.length > limit ? data[limit - 1].id : null } };
    });
  }
}
