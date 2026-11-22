import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import type { components } from '@rb/api-client';
import { z } from 'zod';
import { requirePublisher } from './layout-publication.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

const kindInput = z.enum(['tests', 'kits', 'products']);
const pageInput = z.strictObject({
  limit: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(1).max(100)).default(50),
  cursor: z.string().min(1).max(160).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['published', 'unpublished']).optional(),
});
type Item = components['schemas']['AdminCatalogueInventoryItem'];

@Controller('v1/admin/catalogue')
export class AdminCatalogueController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get(':kind')
  list(@UserId() user: string, @Param('kind') kindParam: string, @Query() query: unknown) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const kind = validated(kindInput, kindParam);
      const { cursor, limit, search, status } = validated(pageInput, query);
      // The pilot sells a test's embedded offer. Until kits have their own records,
      // use the existing cart lookup key and expose that this is a linked offer.
      const { rows } = await db.query<Item>(
        `select lookup_key as id, coalesce(document ->> 'title', lookup_key) as title,
           case when published then 'published' else 'unpublished' end as status,
           case when $1 = 'kits' then lookup_key else null end as linked_test_id
         from rb_private.catalogue_entries
         where kind = case when $1 = 'products' then 'product' else 'test' end
           and ($2::text is null or lookup_key > $2)
           and ($3::boolean is null or published = $3)
           and ($4::text is null or strpos(lower(coalesce(document ->> 'title', '')), lower($4)) > 0
             or strpos(lower(lookup_key), lower($4)) > 0)
         order by lookup_key
         limit $5`,
        [kind, cursor ?? null, status ? status === 'published' : null, search ?? null, limit + 1],
      );
      const data = rows.slice(0, limit);
      return { data, meta: { next_cursor: rows.length > limit ? data[limit - 1].id : null } };
    });
  }
}
