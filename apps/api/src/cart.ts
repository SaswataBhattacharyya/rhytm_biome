import { randomUUID } from 'node:crypto';
import { Body, ConflictException, Controller, Delete, Get, Headers, HttpCode, Inject, NotFoundException, Param, Post, Put, Query, UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { catalogueItemDetails } from './catalogue-purchase.js';
import { idempotencyKey } from './daily-contract.js';
import { deliveryAddressChanged, readDeliveryAddress } from './delivery-addresses.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

type Cart = components['schemas']['Cart'];
type Line = components['schemas']['CartLine'];
type Quote = components['schemas']['Quote'];
const pilotAddressId = 'd0000000-0000-4000-8000-000000000001';
const pilotPostalCode = '560001';
const quoteInput = z.object({
  delivery_address_id: z.uuid(),
  delivery_address_revision: z.number().int().min(1).max(2147483647).optional(),
  cart_revision: z.number().int().min(1).max(2147483647),
  currency: z.literal('INR'),
  coupon_codes: z.array(z.string()).max(0).optional(),
}).strict();
const serviceabilityInput = z.object({
  postal_code: z.string().regex(/^[1-9][0-9]{5}$/),
  cart_id: z.uuid().optional(),
}).strict();
const uuid = z.uuid();
const revision = z.number().int().min(1).max(2147483647);
const removeQuery = z.object({ base_revision: z.string().regex(/^\d{1,10}$/).transform(Number).pipe(revision) }).strict();
const lineInput = z.object({
  kind: z.enum(['test', 'sku']),
  subject_id: uuid,
  quantity: z.number().int().min(1).max(10),
  base_revision: revision,
}).strict();

@Controller('v1')
export class CartController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Post('carts')
  async open(@UserId() user: string, @Headers('idempotency-key') header: unknown) {
    const key = validated(idempotencyKey, header);
    const data = await this.store.forUser(user, client => this.store.mutateOnce(client, user, 'cart_open', key, {}, async () => {
      await client.query(
        'insert into rb_private.sandbox_carts (user_id, id) values ($1, $2) on conflict (user_id) do nothing',
        [user, randomUUID()],
      );
      return this.read(client, user);
    }));
    return { data };
  }

  @Get('carts/:id')
  async get(@UserId() user: string, @Param('id') id: string) {
    const cartId = validated(uuid, id);
    return { data: await this.store.forUser(user, client => this.read(client, user, cartId)) };
  }

  @Post('carts/:id/quote')
  @HttpCode(200)
  async quote(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const cartId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    const input = validated(quoteInput, body);
    const data = await this.store.forUser(user, client => this.store.mutateOnce(
      client, user, 'cart_quote', key, { cartId, ...input }, async (): Promise<Quote> => {
        const cart = await this.read(client, user, cartId);
        this.checkRevision(cart, input.cart_revision);
        const address = input.delivery_address_id === pilotAddressId ? null : await readDeliveryAddress(client, user, input.delivery_address_id);
        if (!address && input.delivery_address_id !== pilotAddressId) {
          throw new NotFoundException({ code: 'ADDRESS_NOT_FOUND', message: 'Choose another delivery address.' });
        }
        if (address && address.revision !== input.delivery_address_revision) throw deliveryAddressChanged();
        if (address && address.postal_code !== pilotPostalCode) {
          throw new UnprocessableEntityException({ code: 'DELIVERY_UNSUPPORTED', message: 'This synthetic preview only supports the sample delivery PIN.' });
        }
        if (!cart.items.length) {
          throw new UnprocessableEntityException({ code: 'EMPTY_CART', message: 'Add an item before requesting a quote.' });
        }
        const prices = await catalogueItemDetails(client, cart.items);
        const allocations = cart.items.map((line, index) => {
          const amount = prices[index]!.unit_price_paise * line.quantity;
          return {
            line_id: line.line_id, component_key: 'item', base_paise: amount,
            discount_paise: 0, tax_paise: 0, final_paise: amount, promotion_refs: [],
          };
        });
        const subtotal = allocations.reduce((sum, line) => sum + line.final_paise, 0);
        const shipping = 9900;
        if (!Number.isSafeInteger(subtotal + shipping)) throw new UnprocessableEntityException('Cart total is out of range.');
        const quote: Quote = {
          id: randomUUID(), cart_revision: cart.revision, revision: 1, currency: 'INR',
          subtotal_paise: subtotal, discount_paise: 0, tax_paise: 0, shipping_paise: shipping,
          total_paise: subtotal + shipping, expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
          allocations, eligible_methods: [], coupon_messages: [],
        };
        await client.query(
          `insert into rb_private.sandbox_quotes (id, user_id, cart_id, document, delivery_address_id, delivery_address_revision)
           values ($1, $2, $3, $4, $5, $6)`,
          [quote.id, user, cartId, JSON.stringify(quote), address?.id ?? null, address?.revision ?? null],
        );
        return quote;
      },
    ));
    return { data };
  }

  @Post('serviceability/check')
  @HttpCode(200)
  async serviceability(@UserId() user: string, @Body() body: unknown) {
    const input = validated(serviceabilityInput, body);
    if (input.cart_id) {
      await this.store.forUser(user, client => this.read(client, user, input.cart_id));
    }
    const serviceable = input.postal_code === pilotPostalCode;
    const data: components['schemas']['Serviceability'] = {
      serviceable, cod_eligible: false, eta_days: serviceable ? 3 : null,
      reason: serviceable ? null : 'This synthetic preview only supports the sample delivery PIN.',
    };
    return { data };
  }

  @Put('carts/:id/items/:lineId')
  put(@UserId() user: string, @Param('id') id: string, @Param('lineId') lineId: string,
    @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const { base_revision, ...input } = validated(lineInput, body);
    return this.change(user, id, lineId, header, base_revision, input);
  }

  @Delete('carts/:id/items/:lineId')
  remove(@UserId() user: string, @Param('id') id: string, @Param('lineId') lineId: string,
    @Headers('idempotency-key') header: unknown, @Query() query: unknown) {
    return this.change(user, id, lineId, header, validated(removeQuery, query).base_revision, null);
  }

  private async read(client: PoolClient, user: string, id?: string) {
    const { rows: [cart] } = await client.query<Cart>(
      `select id, revision, 'INR' as currency, items from rb_private.sandbox_carts
       where user_id = $1 and ($2::uuid is null or id = $2)`, [user, id ?? null],
    );
    if (!cart) throw new NotFoundException('Cart not found.');
    return cart;
  }

  private async change(user: string, id: string, lineId: string, header: unknown, base: number, input: Omit<z.infer<typeof lineInput>, 'base_revision'> | null) {
    const cartId = validated(uuid, id);
    const lineKey = validated(uuid, lineId);
    const key = validated(idempotencyKey, header);
    const data = await this.store.forUser(user, client => this.store.mutateOnce(
      client, user, 'cart_change', key, { cartId, lineKey, base, input }, async () => {
        const cart = await this.read(client, user, cartId);
        this.checkRevision(cart, base);
        const existing = cart.items.find(line => line.line_id === lineKey);
        const items = cart.items.filter(line => line.line_id !== lineKey);
        if (input) {
          if ((existing && (existing.kind !== input.kind || existing.subject_id !== input.subject_id)) ||
              items.some(line => line.kind === input.kind && line.subject_id === input.subject_id)) {
            throw new ConflictException({ code: 'CART_LINE_CONFLICT', message: 'Use the existing cart line for this item.' });
          }
          if (items.length >= 30) throw new UnprocessableEntityException('The cart holds at most 30 distinct items.');
          const [details] = await catalogueItemDetails(client, [input]);
          const line = { line_id: lineKey, ...input, ...details! };
          if (existing) items.splice(cart.items.indexOf(existing), 0, line);
          else items.push(line);
        } else if (!existing) {
          throw new NotFoundException('Cart line not found.');
        }
        const { rows: [updated] } = await client.query<Cart>(
          `update rb_private.sandbox_carts set items = $2, revision = revision + 1
           where user_id = $1 returning id, revision, 'INR' as currency, items`, [user, JSON.stringify(items)],
        );
        return updated;
      },
    ));
    return { data };
  }

  private checkRevision(cart: Cart, base: number) {
    if (cart.revision !== base) {
      throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'Reload the current cart before retrying.' });
    }
  }
}

