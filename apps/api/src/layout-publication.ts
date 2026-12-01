import {
  Body, ConflictException, Controller, ForbiddenException, Get, Headers, Inject, Put, Res, SetMetadata,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import type { Pool } from 'pg';
import { z } from 'zod';
import { CATALOGUE_POOL, PUBLIC_ROUTE } from './catalogue.js';
import { idempotencyKey } from './daily-contract.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

const publishInput = z.strictObject({
  base_revision: z.number().int().min(1).max(2_147_483_646),
  hidden: z.strictObject({
    'test.description': z.boolean(),
    'product.description': z.boolean(),
  }),
});

type Revision = {
  revision: number;
  hide_test_description: boolean;
  hide_product_description: boolean;
  published_at: Date;
  base_revision: number | null;
};

const columns = 'revision, hide_test_description, hide_product_description, published_at, base_revision';
type LayoutQuery = Pick<Pool, 'query'>;

async function latest(db: LayoutQuery) {
  const { rows: [row] } = await db.query<Revision>(
    `select ${columns} from rb_private.catalogue_layout_revisions order by revision desc limit 1`,
  );
  return row;
}

function response(row: Revision) {
  return {
    data: {
      revision: row.revision,
      published_at: row.published_at.toISOString(),
      hidden: {
        'test.description': row.hide_test_description,
        'product.description': row.hide_product_description,
      },
    },
  };
}

export async function requirePublisher(db: LayoutQuery, user: string) {
  const { rowCount } = await db.query('select 1 from rb_private.layout_publishers where user_id = $1', [user]);
  if (!rowCount) throw new ForbiddenException('Publishing access is required.');
}

@Controller('v1')
export class LayoutPublicationController {
  constructor(
    @Inject(CATALOGUE_POOL) private readonly pool: Pool,
    @Inject(DailyStore) private readonly store: DailyStore,
  ) {}

  @Get('app/layouts/catalogue-visibility')
  @SetMetadata(PUBLIC_ROUTE, true)
  async publicLayout(@Res({ passthrough: true }) reply: FastifyReply) {
    const { rows: [row] } = await this.pool.query<Revision & { catalogue_revision: number }>(
      `select ${columns}, (select revision from rb_private.catalogue_read_revision where singleton) as catalogue_revision
       from rb_private.catalogue_layout_revisions order by revision desc limit 1`,
    );
    reply.header('X-Catalogue-Revision', String(row.catalogue_revision));
    return response(row);
  }

  @Get('admin/content/layouts/catalogue-visibility')
  editorLayout(@UserId() user: string) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      return response(await latest(db));
    });
  }

  @Put('admin/content/layouts/catalogue-visibility')
  publish(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const key = validated(idempotencyKey, header);
      const { base_revision: base, hidden } = validated(publishInput, body);
      const hideTest = hidden['test.description'];
      const hideProduct = hidden['product.description'];
      // Serialize writers to this one layout without locking other domains.
      await db.query('select pg_advisory_xact_lock(82517, 1)');
      const { rows: [prior] } = await db.query<Revision>(
        `select ${columns} from rb_private.catalogue_layout_revisions where published_by = $1 and idempotency_key = $2`,
        [user, key],
      );
      if (prior) {
        if (prior.base_revision !== base || prior.hide_test_description !== hideTest || prior.hide_product_description !== hideProduct) {
          throw new ConflictException({ code: 'IDEMPOTENCY_CONFLICT', message: 'This save key was used for different settings.' });
        }
        return response(prior);
      }
      const current = await latest(db);
      if (current.revision !== base) {
        throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'The published layout changed. Reload it before saving.' });
      }
      const { rows: [published] } = await db.query<Revision>(
        `insert into rb_private.catalogue_layout_revisions
           (revision, base_revision, hide_test_description, hide_product_description, published_by, idempotency_key)
         values ($1 + 1, $1, $2, $3, $4, $5) returning ${columns}`,
        [base, hideTest, hideProduct, user, key],
      );
      return response(published);
    });
  }
}
