import { randomUUID } from 'node:crypto';
import { Body, ConflictException, Controller, Delete, Get, Headers, Inject, NotFoundException, Param, Patch, Post, Query, UnprocessableEntityException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { idempotencyKey } from './daily-contract.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

const uuid = z.uuid();
const revision = z.number().int().min(1).max(2147483647);
const addressInput = z.object({
  label: z.string().trim().min(1).max(40),
  recipient_name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(24).regex(/^\+?[0-9() -]+$/)
    .transform(value => value.replace(/[() -]/g, '')).pipe(z.string().regex(/^\+?[0-9]{10,15}$/)),
  line1: z.string().trim().min(1).max(160),
  line2: z.string().trim().max(160).optional(),
  landmark: z.string().trim().max(100).optional(),
  city: z.string().trim().min(1).max(80),
  state: z.string().trim().min(1).max(80),
  postal_code: z.string().trim().regex(/^[1-9][0-9]{5}$/),
  country: z.literal('IN'),
  location_source: z.literal('manual').optional(),
}).strict();

type AddressRow = { id: string; revision: number; details: z.output<typeof addressInput> };
const toAddress = ({ details, ...identity }: AddressRow) => ({ ...details, ...identity });

export async function readDeliveryAddress(client: PoolClient, user: string, id: string) {
  const { rows: [address] } = await client.query<AddressRow>(
    'select id, revision, details from rb_private.delivery_addresses where user_id = $1 and id = $2', [user, id],
  );
  return address ? toAddress(address) : null;
}

export function deliveryAddressChanged() {
  return new ConflictException({ code: 'ADDRESS_CHANGED', message: 'The delivery address changed. Choose an address and request a new price.' });
}

@Controller('v1/me/addresses')
export class DeliveryAddressController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get()
  async list(@UserId() user: string) {
    return this.store.forUser(user, async client => {
      const { rows } = await client.query<AddressRow>(
        "select id, revision, details from rb_private.delivery_addresses where user_id = $1 order by lower(details ->> 'label'), id", [user],
      );
      return { data: rows.map(toAddress), meta: { next_cursor: null } };
    });
  }

  @Post()
  create(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    return this.save(user, header, validated(addressInput, body));
  }

  @Patch(':id')
  update(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Param('id') id: string, @Body() body: unknown) {
    const { base_revision, ...details } = validated(addressInput.extend({ base_revision: revision }), body);
    return this.save(user, header, details, { id: validated(uuid, id), revision: base_revision });
  }

  @Delete(':id')
  async remove(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Param('id') id: string, @Query() query: unknown) {
    const addressId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    const { base_revision } = validated(z.object({
      base_revision: z.string().regex(/^\d{1,10}$/).transform(Number).pipe(revision),
    }).strict(), query);
    return this.store.forUser(user, async client => {
      const data = await this.store.mutateOnce(client, user, 'delivery_address_delete', key, { addressId, base_revision }, async () => {
        await this.requireRevision(client, user, addressId, base_revision);
        await client.query('delete from rb_private.delivery_addresses where user_id = $1 and id = $2', [user, addressId]);
        return { id: addressId, status: 'removed' };
      });
      return { data };
    });
  }

  private async save(user: string, header: unknown, details: AddressRow['details'], edit?: Pick<AddressRow, 'id' | 'revision'>) {
    const key = validated(idempotencyKey, header);
    return this.store.forUser(user, async client => {
      const id = await this.store.mutateOnce(client, user, 'delivery_address_save', key, { details, edit: edit ?? null }, async () => {
        if (edit) {
          await this.requireRevision(client, user, edit.id, edit.revision);
          await client.query(
            'update rb_private.delivery_addresses set details = $3, revision = revision + 1 where user_id = $1 and id = $2',
            [user, edit.id, details],
          );
          return edit.id;
        }
        const { rows: [count] } = await client.query<{ total: number }>(
          'select count(*)::integer as total from rb_private.delivery_addresses where user_id = $1', [user],
        );
        if (count!.total >= 10) throw new UnprocessableEntityException({ code: 'ADDRESS_LIMIT', message: 'Remove a saved address before adding another. You can save up to 10.' });
        const id = randomUUID();
        await client.query(
          'insert into rb_private.delivery_addresses (user_id, id, details) values ($1, $2, $3)', [user, id, details],
        );
        return id;
      });
      // A retry finds the same ID. The receipt never stores a copy of the address.
      const data = await readDeliveryAddress(client, user, id);
      if (!data) throw new NotFoundException('Delivery address not found.');
      return { data };
    });
  }

  private async requireRevision(client: PoolClient, user: string, id: string, revision: number) {
    const address = await readDeliveryAddress(client, user, id);
    if (!address) throw new NotFoundException('Delivery address not found.');
    if (address.revision !== revision) throw deliveryAddressChanged();
  }
}
