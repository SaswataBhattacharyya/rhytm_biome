import {
  ConflictException, Controller, Get, HttpCode, Inject, NotFoundException, Param, Post, ServiceUnavailableException,
} from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { openGatewayCredentials, type GatewayKeys } from './gateway-credentials.js';
import { UserId, validated } from './request.js';
import { lockOrderReservation, stockReservationExpired } from './stock-reservations.js';
import { DailyStore } from './store.js';

type Order = components['schemas']['Order'];
type Gateway = { revision: number; sealed_credentials: string };
type Receipt = { gateway_revision: number; paid_at: Date | null; stock_release_status: 'expired' | 'cancelled' | null };

const providerLink = z.object({
  reference_id: z.string(),
  amount: z.number().int(),
  amount_paid: z.number().int(),
  currency: z.string(),
  status: z.enum(['created', 'paid', 'partially_paid', 'expired', 'cancelled']),
  short_url: z.string().regex(/^https:\/\/rzp\.(io|in)\/[\x21-\x7e]+$/),
});

function unavailable(code: string, message: string): never {
  throw new ServiceUnavailableException({ code, message });
}

async function providerRequest(keys: GatewayKeys, path: string, body?: object) {
  return fetch(`https://api.razorpay.com/v1/payment_links${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${keys.key_id}:${keys.key_secret}`).toString('base64'),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  });
}

export async function getOrCreatePaymentLink(order: Order, keys: GatewayKeys) {
  let phase = 'lookup';
  let providerStatus: number | undefined;
  // A unique provider reference makes retry safe even when the initial response is lost.
  const find = async () => {
    const response = await providerRequest(keys, `/?reference_id=${order.id}`);
    providerStatus = response.status;
    if (!response.ok) throw new Error();
    const { payment_links: links } = z.object({ payment_links: z.array(z.unknown()) }).parse(await response.json());
    if (links.length > 1) throw new Error();
    return links[0];
  };
  try {
    let record = await find();
    if (!record) {
      phase = 'create';
      try {
        const response = await providerRequest(keys, '/', {
          amount: order.total_paise, currency: 'INR', reference_id: order.id,
          accept_partial: false, description: 'Rhythm Biome sandbox order',
          notify: { sms: false, email: false }, reminder_enable: false,
          expire_by: Math.floor(Date.now() / 1000) + 3600,
        });
        providerStatus = response.status;
        if (response.ok) record = await response.json();
      } catch {
        // Lookup again after a timeout before reporting that payment could not be prepared.
      }
      if (!record) {
        phase = 'retry_lookup';
        record = await find();
      }
    }
    phase = 'verify_payload';
    const link = providerLink.parse(record);
    if (link.reference_id !== order.id || link.amount !== order.total_paise || link.currency !== order.currency) throw new Error();
    if (link.status === 'paid' && link.amount_paid !== order.total_paise) throw new Error();
    return link;
  } catch {
    throw new ServiceUnavailableException({
      code: 'PAYMENT_PROVIDER_UNAVAILABLE',
      message: 'Razorpay could not confirm the test payment. Try again. The same order will be checked.',
      diagnostic: { phase, provider_http_status: providerStatus },
    });
  }
}

async function ownedOrder(db: PoolClient, user: string, id: string) {
  const { rows: [order] } = await db.query<{ document: Order }>(
    'select document from rb_private.sandbox_orders where id = $1 and user_id = $2', [id, user],
  );
  if (!order) throw new NotFoundException('Order not found.');
  return order.document;
}

async function paymentReceipt(db: PoolClient, id: string) {
  const { rows: [receipt] } = await db.query<Receipt>(
    'select gateway_revision, paid_at, stock_release_status from rb_private.sandbox_payments where order_id = $1', [id],
  );
  return receipt;
}

async function terminalStatus(db: PoolClient, orderId: string, receipt: Receipt | undefined) {
  if (receipt?.paid_at) return 'paid';
  if (receipt) return receipt.stock_release_status;
  return await stockReservationExpired(db, orderId) ? 'expired' : null;
}

async function activeGateway(db: PoolClient) {
  const { rows: [gateway] } = await db.query<Gateway>('select * from rb_private.active_gateway_credentials()');
  return gateway;
}

@Controller('v1/orders/:id/test-payment')
export class SandboxPaymentController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get()
  read(@UserId() user: string, @Param('id') id: string) {
    const orderId = validated(z.uuid(), id);
    return this.store.forUser(user, async db => {
      await ownedOrder(db, user, orderId);
      const receipt = await paymentReceipt(db, orderId);
      const terminal = await terminalStatus(db, orderId, receipt);
      if (terminal) return { data: { status: terminal, url: null } };
      const gateway = process.env.RB_RAZORPAY_TEST_ENABLED === '1' ? await activeGateway(db) : undefined;
      const status = !gateway ? 'disabled' : receipt && receipt.gateway_revision !== gateway.revision ? 'configuration_changed' : 'pending';
      return { data: { status, url: null } };
    });
  }

  @Post()
  @HttpCode(200)
  async sync(@UserId() user: string, @Param('id') id: string) {
    const orderId = validated(z.uuid(), id);
    const prepared = await this.store.forUser(user, async db => {
      const order = await ownedOrder(db, user, orderId);
      await lockOrderReservation(db, orderId);
      const prior = await paymentReceipt(db, orderId);
      const terminal = await terminalStatus(db, orderId, prior);
      if (terminal) return { terminal };
      const gateway = process.env.RB_RAZORPAY_TEST_ENABLED === '1' ? await activeGateway(db) : undefined;
      if (!gateway) unavailable('TEST_PAYMENTS_DISABLED', 'Test payments are unavailable.');
      if (order.currency !== 'INR' || order.total_paise < 100) throw new ConflictException('This order cannot be used for a test payment.');
      const keys = openGatewayCredentials(gateway.sealed_credentials);
      await db.query(
        'insert into rb_private.sandbox_payments (order_id, gateway_revision) values ($1, $2) on conflict do nothing',
        [orderId, gateway.revision],
      );
      const receipt = await paymentReceipt(db, orderId);
      if (receipt?.paid_at) return { terminal: 'paid' as const };
      if (receipt?.stock_release_status) return { terminal: receipt.stock_release_status };
      if (receipt?.gateway_revision !== gateway.revision) {
        throw new ConflictException('Payment settings changed. Start a new sandbox order to test the replacement credentials.');
      }
      return { order, keys, revision: gateway.revision };
    });
    if (!prepared.order) return { data: { status: prepared.terminal, url: null } };

    const link = await getOrCreatePaymentLink(prepared.order, prepared.keys);
    return this.store.forUser(user, async db => {
      if (link.status === 'paid') {
        await db.query(
          `update rb_private.sandbox_payments set paid_at = now()
           where order_id = $1 and paid_at is null and stock_release_status is null`, [orderId],
        );
      } else if ((link.status === 'expired' || link.status === 'cancelled') && link.amount_paid === 0) {
        await db.query(
          `update rb_private.sandbox_payments set stock_release_status = $2
           where order_id = $1 and paid_at is null and stock_release_status is null`, [orderId, link.status],
        );
      }
      const receipt = await paymentReceipt(db, orderId);
      const terminal = await terminalStatus(db, orderId, receipt);
      if (terminal) return { data: { status: terminal, url: null } };
      const gateway = await activeGateway(db);
      if (gateway?.revision !== prepared.revision) {
        throw new ConflictException('Payment settings changed. Start a new sandbox order to test the replacement credentials.');
      }
      const status = (link.status === 'expired' || link.status === 'cancelled') && link.amount_paid > 0
        ? 'partially_paid' : link.status;
      return { data: { status, url: status === 'created' ? link.short_url : null } };
    });
  }
}
