import { createHash, randomUUID } from 'node:crypto';
import {
  Body, ConflictException, Controller, Get, Headers, Inject, NotFoundException, Param, Put,
  StreamableFile, UnprocessableEntityException,
} from '@nestjs/common';
import sharp from 'sharp';
import { z } from 'zod';
import { idempotencyKey } from './daily-contract.js';
import { requirePublisher } from './layout-publication.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';
import type { components } from '@rb/api-client';

type Media = components['schemas']['Media'];
type Cover = components['schemas']['AdminCatalogueCoverResponse']['data'];
const maximumSourceBytes = 768 * 1024;
export const coverBodyLimit = Math.ceil(maximumSourceBytes * 4 / 3) + 4096;
export const coverRoute = '/v1/admin/catalogue/:group/:id/cover';
const groupSchema = z.enum(['kits', 'products']);
const keySchema = z.string().min(1).max(160).refine(value => !value.includes('\0'));
const coverInput = z.strictObject({
  base_revision: z.number().int().min(1).max(2_147_483_646),
  image: z.strictObject({
    base64: z.string().min(4).max(Math.ceil(maximumSourceBytes * 4 / 3)),
    alt_text: z.string().trim().min(1).max(240).refine(value => !value.includes('\0')),
  }).nullable(),
});
const coverFields = `cover_revision as revision, document -> 'media' as media, archived`;
const isUploadedCover = (media: Media) => media.url.startsWith('/v1/catalog/media/');
const imageError = () => new UnprocessableEntityException({
  code: 'COVER_IMAGE_INVALID', message: 'Choose a JPEG, PNG or WebP image up to 768 KB and 16 megapixels.',
});

async function transformCover(encoded: string) {
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.length > maximumSourceBytes || bytes.toString('base64') !== encoded) throw imageError();
  // Reject other input formats before invoking a decoder.
  const jpeg = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!jpeg && !png && !webp) throw imageError();
  try {
    const { data, info } = await sharp(bytes, { limitInputPixels: 16_000_000, failOn: 'warning' })
      .autoOrient().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fff' }).jpeg({ quality: 82 }).toBuffer({ resolveWithObject: true });
    if (data.length > 524288) throw imageError();
    return { bytes: data, width: info.width, height: info.height };
  } catch {
    throw imageError();
  }
}

@Controller('v1/admin/catalogue')
export class AdminCatalogueCoverController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get(':group/:id/cover')
  read(@UserId() user: string, @Param('group') group: string, @Param('id') param: string) {
    const kind = validated(groupSchema, group) === 'kits' ? 'kit' : 'product';
    const id = validated(keySchema, param);
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const { rows: [current] } = await db.query<{ revision: number; media: Media[] | null }>(
        `select ${coverFields} from rb_private.catalogue_entries where kind = $1 and lookup_key = $2`, [kind, id],
      );
      if (!current) throw new NotFoundException('Catalogue item could not be found.');
      return { data: { revision: current.revision, cover: current.media?.find(isUploadedCover) ?? null } };
    });
  }

  @Get(':group/:id/cover/preview')
  preview(@UserId() user: string, @Param('group') group: string, @Param('id') param: string) {
    const kind = validated(groupSchema, group) === 'kits' ? 'kit' : 'product';
    const id = validated(keySchema, param);
    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      const { rows: [cover] } = await db.query<{ bytes: Buffer }>(
        'select bytes from rb_private.catalogue_covers where kind = $1 and lookup_key = $2', [kind, id],
      );
      if (!cover) throw new NotFoundException('Cover image could not be found.');
      return new StreamableFile(cover.bytes, { type: 'image/jpeg' });
    });
  }

  @Put(':group/:id/cover')
  write(@UserId() user: string, @Param('group') group: string, @Param('id') param: string,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const kind = validated(groupSchema, group) === 'kits' ? 'kit' : 'product';
    const id = validated(keySchema, param);
    const key = validated(idempotencyKey, header);
    const input = validated(coverInput, body);
    const fingerprint = createHash('sha256').update(JSON.stringify([kind, id, input.base_revision,
      input.image?.alt_text ?? null, input.image?.base64 ?? null])).digest('hex');

    return this.store.forUser(user, async db => {
      await requirePublisher(db, user);
      await db.query('select pg_advisory_xact_lock(82518, hashtext($1))', [`${user}:${key}`]);
      const { rows: [prior] } = await db.query<{ matches: boolean; result: Cover }>(
        `select operation = 'cover' and previous ->> 'fingerprint' = $3 as matches, result
         from rb_private.catalogue_copy_audit where actor = $1 and idempotency_key = $2`, [user, key, fingerprint],
      );
      if (prior) {
        if (!prior.matches) throw new ConflictException({ code: 'IDEMPOTENCY_CONFLICT', message: 'This save key was already used.' });
        return { data: prior.result };
      }
      const { rows: [current] } = await db.query<{ revision: number; archived: boolean; media: Media[] | null }>(
        `select ${coverFields} from rb_private.catalogue_entries where kind = $1 and lookup_key = $2 for update`, [kind, id],
      );
      if (!current) throw new NotFoundException('Catalogue item could not be found.');
      if (current.archived) throw new ConflictException({ code: 'CATALOGUE_ARCHIVED', message: 'Restore this item before editing its cover.' });
      if (current.revision !== input.base_revision) {
        throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'This item changed. Reload it and review the cover before saving.' });
      }

      let cover: Media | null = null;
      const media = (current.media ?? []).filter(item => !isUploadedCover(item));
      if (input.image) {
        const image = await transformCover(input.image.base64);
        const imageId = randomUUID();
        cover = { id: imageId, url: '/v1/catalog/media/' + imageId, width: image.width,
          height: image.height, alt_text: input.image.alt_text };
        media.unshift(cover);
        await db.query(`
          insert into rb_private.catalogue_covers (kind, lookup_key, id, bytes) values ($1, $2, $3, $4)
          on conflict (kind, lookup_key) do update set id = excluded.id, bytes = excluded.bytes`,
          [kind, id, imageId, image.bytes]);
      } else {
        await db.query('delete from rb_private.catalogue_covers where kind = $1 and lookup_key = $2', [kind, id]);
      }
      await db.query(`update rb_private.catalogue_entries
        set document = jsonb_set(document, '{media}', $3::jsonb), cover_revision = cover_revision + 1
        where kind = $1 and lookup_key = $2`, [kind, id, JSON.stringify(media)]);
      const data: Cover = { revision: current.revision + 1, cover };
      await db.query(`insert into rb_private.catalogue_copy_audit
        (actor, idempotency_key, kind, base_revision, previous, result, operation)
        values ($1, $2, $3, $4, $5, $6, 'cover')`, [user, key, kind, current.revision,
        { fingerprint, cover: current.media?.find(isUploadedCover) ?? null }, data]);
      return { data };
    });
  }
}
