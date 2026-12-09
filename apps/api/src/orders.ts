import { deliveryAddressChanged, readDeliveryAddress } from './delivery-addresses.js';
import { randomUUID } from 'node:crypto';
import { Body, ConflictException, Controller, Get, Headers, Inject, NotFoundException, Param, Post, Query, UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@rb/api-client';
import { z } from 'zod';
import { lockOrderStock } from './catalogue-purchase.js';
import { idempotencyKey } from './daily-contract.js';
import { UserId, validated } from './request.js';
import { reserveOrderStock } from './stock-reservations.js';
import { DailyStore } from './store.js';

type Order = components['schemas']['Order'];
type Quote = components['schemas']['Quote'];
type Cart = components['schemas']['Cart'];

function orderWithPayment(row: { document: Order; paid_at: Date | null; shipment_status?: string | null }): Order {
  const { document, paid_at, shipment_status } = row;
  // Relay 31: a dispatched or delivered shipment replaces the sandbox fulfilment placeholder.
  const shipped = shipment_status ? { fulfillment_state: shipment_status } : {};
  return paid_at ? { ...document, payment_state: 'paid', revision: document.revision + 1, ...shipped } : document;
}
const shipmentStatus = `(select status from rb_private.shipments where order_id = o.id order by direction limit 1) as shipment_status`;

const uuid = z.uuid();
const orderInput = z.object({
  quote_id: uuid,
  quote_revision: z.number().int().min(1).max(2147483647),
  payment_method: z.literal('online'),
}).strict();
const orderQuery = z.object({
  cursor: uuid.optional(),
  limit: z.string().regex(/^[1-9][0-9]{0,2}$/).transform(Number).pipe(z.number().max(100)).optional(),
}).strict();

@Controller('v1/orders')
export class OrderController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Post()
  async create(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const key = validated(idempotencyKey, header);
    const input = validated(orderInput, body);
    const data = await this.store.forUser(user, client => this.store.mutateOnce(
      client, user, 'order_create', key, input, async (): Promise<Order> => {
        const { rows: [source] } = await client.query<{ cart_id: string; document: Quote; delivery_address_id: string | null; delivery_address_revision: number | null }>(
          'select cart_id, document, delivery_address_id, delivery_address_revision from rb_private.sandbox_quotes where user_id = $1 and id = $2',
          [user, input.quote_id],
        );
        if (!source) throw new NotFoundException({ code: 'QUOTE_NOT_FOUND', message: 'Request a new checkout quote.' });
        const { document: quote, cart_id: cartId } = source;
        if (input.quote_revision !== quote.revision) {
          throw new ConflictException({ code: 'QUOTE_REVISION_CONFLICT', message: 'Review a new checkout quote.' });
        }
        const { rows: [prior] } = await client.query<{ document: Order }>(
          'select document from rb_private.sandbox_orders where user_id = $1 and quote_id = $2',
          [user, quote.id],
        );
        if (prior) return prior.document;
        if (Date.parse(quote.expires_at) <= Date.now()) {
          throw new ConflictException({ code: 'QUOTE_EXPIRED', message: 'Request a new price before placing the order.' });
        }
        if (source.delivery_address_id) {
          const address = await readDeliveryAddress(client, user, source.delivery_address_id);
          if (!address || address.revision !== source.delivery_address_revision) throw deliveryAddressChanged();
        }
        const { rows: [cart] } = await client.query<Pick<Cart, 'revision' | 'items'>>(
          'select revision, items from rb_private.sandbox_carts where user_id = $1 and id = $2',
          [user, cartId],
        );
        if (!cart || cart.revision !== quote.cart_revision || cart.items.length === 0) {
          throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'Review the latest cart before placing the order.' });
        }
        // The quote holds prices, while the catalogue still controls whether each item can be sold.
        const stock = await lockOrderStock(client, cart.items);

        const createdAt = new Date().toISOString();
        const id = randomUUID();
        const items = cart.items.map(({ line_id, kind, title, option_label, quantity }) => {
          const allocation = quote.allocations.find(item => item.line_id === line_id);
          if (!allocation) throw new Error('Missing quote allocation.');
          return { line_id, kind, title, option_label, quantity, final_paise: allocation.final_paise };
        });
        const order: Order = {
          id, order_number: 'SB-' + id.toUpperCase(), created_at: createdAt,
          total_paise: quote.total_paise, currency: quote.currency, payment_state: 'pending',
          fulfillment_state: 'sandbox_only', revision: 1, items,
        };
        await client.query(
          'insert into rb_private.sandbox_orders (id, user_id, quote_id, created_at, document) values ($1, $2, $3, $4, $5)',
          [id, user, quote.id, createdAt, JSON.stringify(order)],
        );
        await reserveOrderStock(client, id, stock);
        await client.query(
          "update rb_private.sandbox_carts set items = '[]'::jsonb, revision = revision + 1 where user_id = $1 and id = $2",
          [user, cartId],
        );
        return order;
      },
    ));
    return { data };
  }

  @Get()
  async list(@UserId() user: string, @Query() query: unknown) {
    const { cursor, limit = 25 } = validated(orderQuery, query);
    return this.store.forUser(user, async client => {
      if (cursor) {
        const marker = await client.query('select id from rb_private.sandbox_orders where user_id = $1 and id = $2', [user, cursor]);
        if (!marker.rowCount) throw new UnprocessableEntityException('Invalid order history cursor.');
      }
      const { rows } = await client.query<{ id: string; document: Order; paid_at: Date | null }>(
        `select o.id, o.document, p.paid_at, ${shipmentStatus} from rb_private.sandbox_orders o
         left join rb_private.sandbox_payments p on p.order_id = o.id
         where o.user_id = $1 and ($2::uuid is null or (o.created_at, o.id) < (
           select created_at, id from rb_private.sandbox_orders where user_id = $1 and id = $2
         )) order by o.created_at desc, o.id desc limit $3`,
        [user, cursor ?? null, limit + 1],
      );
      return {
        data: rows.slice(0, limit).map(orderWithPayment),
        meta: { next_cursor: rows.length > limit ? rows[limit - 1]!.id : null },
      };
    });
  }

  @Get(':id')
  async get(@UserId() user: string, @Param('id') id: string) {
    const orderId = validated(uuid, id);
    return this.store.forUser(user, async client => {
      const { rows: [order] } = await client.query<{ document: Order; paid_at: Date | null }>(
        `select o.document, p.paid_at, ${shipmentStatus} from rb_private.sandbox_orders o
         left join rb_private.sandbox_payments p on p.order_id = o.id
         where o.user_id = $1 and o.id = $2`, [user, orderId],
      );
      if (!order) throw new NotFoundException('Order not found.');
      return { data: orderWithPayment(order) };
    });
  }
}
