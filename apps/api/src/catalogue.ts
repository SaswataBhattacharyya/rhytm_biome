import { Controller, Get, Inject, NotFoundException, Param, Query, Res, SetMetadata, StreamableFile, UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { Pool } from 'pg';
import { z } from 'zod';

export const PUBLIC_ROUTE = Symbol('public route');
export const CATALOGUE_POOL = Symbol('catalogue pool');

type Items = {
  test: components['schemas']['TestType'];
  product: components['schemas']['Product'];
};

// Keep the test discoverable when its linked pilot kit is hidden.
const publicDocument = `case when entry.kind = 'test' then entry.document || jsonb_build_object(
  'kit_available', exists (
    select from rb_private.catalogue_entries kit
    where kit.kind = 'kit' and kit.lookup_key = entry.lookup_key and kit.published
  ) and rb_private.catalogue_has_stock('kit', entry.lookup_key, entry.lookup_key, 1)
) || coalesce((select jsonb_build_object('media', kit.document -> 'media')
  from rb_private.catalogue_entries kit where kit.kind = 'kit' and kit.lookup_key = entry.lookup_key
    and kit.published and jsonb_array_length(coalesce(kit.document -> 'media', '[]'::jsonb)) > 0), '{}')
else entry.document || jsonb_build_object('skus', coalesce((
  select jsonb_agg(sku || jsonb_build_object(
    'available', sku -> 'available' = 'true'::jsonb
      and rb_private.catalogue_has_stock('product', entry.lookup_key, sku ->> 'id', 1)
  ) order by position)
  from jsonb_array_elements(entry.document -> 'skus') with ordinality as variants(sku, position)
), '[]'::jsonb)) end`;

const testKey = z.uuid();
const productKey = z.string().min(1).max(160);
const page = z.object({
  limit: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(1).max(100)).default(100),
  cursor: z.string().min(1).max(160).optional(),
}).strict();

@SetMetadata(PUBLIC_ROUTE, true)
@Controller('v1/catalog')
export class CatalogueController {
  constructor(@Inject(CATALOGUE_POOL) private readonly pool: Pool) {}

  @Get('tests')
  tests(@Query() query: unknown) {
    return this.list('test', query, testKey);
  }

  @Get('tests/:key')
  test(@Param('key') key: string) {
    return this.detail('test', key, testKey);
  }

  @Get('products')
  products(@Query() query: unknown) {
    return this.list('product', query, productKey);
  }

  @Get('products/:key')
  product(@Param('key') key: string) {
    return this.detail('product', key, productKey);
  }

  @Get('media/:id')
  async image(@Param('id') id: string,
    @Res({ passthrough: true }) reply: { header(name: string, value: string): unknown }) {
    if (!z.uuid().safeParse(id).success) throw new NotFoundException('Catalogue image not found.');
    const { rows: [image] } = await this.pool.query<{ bytes: Buffer }>(
      'select bytes from rb_private.catalogue_covers where id = $1', [id],
    );
    if (!image) throw new NotFoundException('Catalogue image not found.');
    reply.header('Cache-Control', 'public, max-age=60, must-revalidate');
    reply.header('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(image.bytes, { type: 'image/jpeg' });
  }

  private async list<K extends keyof Items>(kind: K, query: unknown, keySchema: z.ZodType<string>) {
    const parsed = page.safeParse(query);
    if (!parsed.success || (parsed.data.cursor !== undefined && !keySchema.safeParse(parsed.data.cursor).success)) {
      throw new UnprocessableEntityException('Check the catalogue cursor and limit.');
    }
    const { cursor, limit } = parsed.data;
    const { rows } = await this.pool.query<{ lookup_key: string; document: Items[K] }>(
      `select lookup_key, ${publicDocument} as document from rb_private.catalogue_entries entry
       where kind = $1 and published and ($2::text is null or lookup_key > $2)
       order by lookup_key limit $3`,
      [kind, cursor ?? null, limit + 1],
    );
    const items = rows.slice(0, limit);
    return { data: items.map(row => row.document), meta: { next_cursor: rows.length > limit ? items[limit - 1].lookup_key : null } };
  }

  private async detail<K extends keyof Items>(kind: K, key: string, keySchema: z.ZodType<string>) {
    if (!keySchema.safeParse(key).success) throw new NotFoundException('Catalogue item not found.');
    const { rows: [row] } = await this.pool.query<{ document: Items[K] }>(
      `select ${publicDocument} as document from rb_private.catalogue_entries entry
       where kind = $1 and lookup_key = $2 and published`,
      [kind, key],
    );
    if (!row) throw new NotFoundException('Catalogue item not found.');
    return { data: row.document };
  }
}
