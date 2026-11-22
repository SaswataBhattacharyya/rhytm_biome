import { randomUUID } from 'node:crypto';
import { Body, ConflictException, Controller, Delete, Get, Headers, HttpCode, Inject, NotFoundException, Param, Post, Put, Query, UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { idempotencyKey } from './daily-contract.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

type Cart = components['schemas']['Cart'];
type Line = components['schemas']['CartLine'];
type Quote = components['schemas']['Quote'];
type Details = Pick<Line, 'title' | 'option_label' | 'unit_price_paise'>;
const pilotAddressId = 'd0000000-0000-4000-8000-000000000001';
const pilotPostalCode = '560001';
const quoteInput = z.object({
  delivery_address_id: z.uuid(),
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
        if (input.delivery_address_id !== pilotAddressId) throw new NotFoundException('Sample delivery address not found.');
        if (!cart.items.length) {
          throw new UnprocessableEntityException({ code: 'EMPTY_CART', message: 'Add an item before requesting a quote.' });
        }
        const prices = await this.itemDetails(client, cart.items);
        const allocations = cart.items.map((line, index) => {
          const amount = this.requireDetails(prices[index]).unit_price_paise * line.quantity;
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
          'insert into rb_private.sandbox_quotes (id, user_id, cart_id, document) values ($1, $2, $3, $4)',
          [quote.id, user, cartId, JSON.stringify(quote)],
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
          const [match] = await this.itemDetails(client, [input]);
          const details = this.requireDetails(match);
          const line = { line_id: lineKey, ...input, ...details };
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

  private async itemDetails(client: PoolClient, items: Pick<Line, 'kind' | 'subject_id'>[]) {
    const { rows } = await client.query<Details>(
      `select details.* from jsonb_array_elements($1::jsonb) with ordinality as input(item, position)
       left join lateral (
         select document ->> 'title' as title, null::text as option_label,
                document -> 'price_paise' as unit_price_paise
         from rb_private.catalogue_entries
         where input.item ->> 'kind' = 'test' and kind = 'test' and published
           and lookup_key = input.item ->> 'subject_id'
         union all
         select document ->> 'title', sku ->> 'size_label', sku -> 'price_paise'
         from rb_private.catalogue_entries
         cross join lateral jsonb_array_elements(case when kind = 'product' then document -> 'skus' else '[]'::jsonb end) as sku
         where input.item ->> 'kind' = 'sku' and kind = 'product' and published
           and sku ->> 'id' = input.item ->> 'subject_id' and sku -> 'available' = 'true'::jsonb
         limit 1
       ) details on true order by input.position`,
      [JSON.stringify(items)],
    );
    return rows;
  }

  private requireDetails(details: Details | undefined) {
    if (!details?.title || !Number.isSafeInteger(details.unit_price_paise) || details.unit_price_paise < 0) {
      throw new UnprocessableEntityException({ code: 'ITEM_UNAVAILABLE', message: 'An item is unavailable. Review your cart.' });
    }
    const { option_label, ...required } = details;
    return option_label === null ? required : details;
  }
}

