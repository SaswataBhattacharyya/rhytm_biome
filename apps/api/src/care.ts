/**
 * Relay 31 · first connected care slice (synthetic pilot).
 *
 * Customer routes reuse the starter contract paths in 18_OPENAPI.yaml:
 * `/v1/me/tests`, `/v1/me/tests/{id}`, `/v1/me/tests/{id}/kit-activation`,
 * `/v1/me/tests/{id}/pickups`, `/v1/me/tests/{id}/timeline`,
 * `/v1/me/reports`, `/v1/me/reports/{id}` and `/v1/orders/{id}/shipments`,
 * plus `/v1/me/settings`. Rows are owner-scoped by database policies, so
 * another account's test, report or order reads as not found.
 *
 * `/v1/operations/*` are pilot-only staff routes (not in the starter
 * contract) for dispatch, delivery, lab status, report preparation and
 * reviewed release. Release requires a reviewer other than the preparer.
 * Every write takes an Idempotency-Key; repeating a completed step returns
 * the current record instead of failing.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  Body, ConflictException, Controller, ForbiddenException, Get, Headers, HttpCode, Inject, NotFoundException,
  Param, Post, Put, UnprocessableEntityException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { idempotencyKey } from './daily-contract.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

const uuid = z.uuid();
const revision = z.number().int().min(1).max(2147483647);

export type TestStatus = 'dispatched' | 'delivered' | 'activated' | 'sample_sent' | 'lab_received' | 'processing' | 'delayed' | 'report_ready';
type Domain = 'gut' | 'skin' | 'vaginal' | 'scalp';

type BookingRow = {
  id: string; order_id: string; order_number: string; title: string; domain: Domain;
  participant_key: 'self' | 'partner'; participant_label: string; status: TestStatus;
  expected_by: string | null; updated_at: Date; revision: number;
  report_id: string | null; report_version: number | null; released_at: Date | null; first_viewed_at: Date | null;
};

const bookingSelect = `
  select b.id, b.order_id, o.document ->> 'order_number' as order_number, b.title, b.domain,
    b.participant_key, b.participant_label, b.status, to_char(b.expected_by, 'YYYY-MM-DD') as expected_by,
    b.updated_at, b.revision, r.id as report_id, r.version as report_version, r.released_at, r.first_viewed_at
  from rb_private.test_bookings b
  join rb_private.sandbox_orders o on o.id = b.order_id
  left join lateral (
    select id, version, released_at, first_viewed_at from rb_private.reports
    where booking_id = b.id and status = 'released' order by version desc limit 1
  ) r on true`;

/** TestBooking (starter contract) plus the fields the account surfaces need. */
function toBooking(row: BookingRow) {
  return {
    id: row.id,
    domain: row.domain,
    status: row.status,
    questionnaire_state: 'not_required',
    revision: row.revision,
    title: row.title,
    participant: { key: row.participant_key, label: row.participant_label },
    order_id: row.order_id,
    order_number: row.order_number,
    expected_by: row.expected_by,
    updated_at: row.updated_at.toISOString(),
    report: row.report_id ? {
      id: row.report_id, test_id: row.id, domain: row.domain, version: row.report_version!,
      released_at: row.released_at!.toISOString(), status: 'released' as const,
      viewed: row.first_viewed_at !== null,
    } : null,
  };
}
export type Booking = ReturnType<typeof toBooking>;

async function readBooking(db: PoolClient, id: string, owner?: string) {
  const { rows: [row] } = await db.query<BookingRow>(
    `${bookingSelect} where b.id = $1 and ($2::uuid is null or b.user_id = $2)`, [id, owner ?? null],
  );
  if (!row) throw new NotFoundException('Test not found.');
  return row;
}

export async function listBookings(db: PoolClient, user: string) {
  const { rows } = await db.query<BookingRow>(`${bookingSelect} where b.user_id = $1 order by b.updated_at desc, b.id`, [user]);
  return rows.map(toBooking);
}

async function moveBooking(db: PoolClient, booking: BookingRow, status: TestStatus, source: 'customer' | 'operations' | 'lab' | 'review',
  expectedBy?: string | null) {
  await db.query(
    `update rb_private.test_bookings set status = $2, expected_by = coalesce($3::date, expected_by),
       updated_at = clock_timestamp(), revision = revision + 1 where id = $1`,
    [booking.id, status, expectedBy ?? null],
  );
  await db.query(
    `insert into rb_private.test_events (booking_id, user_id, status, source)
     select id, user_id, $2, $3 from rb_private.test_bookings where id = $1`,
    [booking.id, status, source],
  );
}

const hashCode = (code: string) => createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
/** Printed kit code: RB- plus 8 characters without look-alikes (0/O, 1/I). */
function newKitCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'RB-' + [...randomBytes(8)].map(byte => alphabet[byte % alphabet.length]).join('');
}

function domainOf(title: string): Domain | null {
  const t = title.toLowerCase();
  if (t.includes('gut')) return 'gut';
  if (t.includes('skin')) return 'skin';
  if (t.includes('scalp')) return 'scalp';
  if (t.includes('vaginal') || t.includes('intimate')) return 'vaginal';
  return null;
}

// ------------------------------------------------------------------ settings

export const settingsInput = z.strictObject({
  base_revision: revision,
  theme: z.enum(['system', 'light', 'dark']),
  motion: z.enum(['system', 'paused']),
  notifications: z.strictObject({
    order_updates: z.boolean(),
    report_ready: z.boolean(),
    check_in_reminders: z.boolean(),
  }),
});
const DEFAULT_SETTINGS = {
  theme: 'system', motion: 'system',
  notifications: { order_updates: true, report_ready: true, check_in_reminders: false },
};

// ------------------------------------------------------------------ customer

@Controller('v1/me')
export class CareController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get('settings')
  settings(@UserId() user: string) {
    return this.store.forUser(user, async db => ({ data: await this.readSettings(db, user) }));
  }

  @Put('settings')
  saveSettings(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const key = validated(idempotencyKey, header);
    const { base_revision, ...settings } = validated(settingsInput, body);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'account_settings', key, { base_revision, settings }, async () => {
        const current = await this.readSettings(db, user, true);
        if (current.revision !== base_revision) {
          throw new ConflictException({ code: 'REVISION_CONFLICT', message: 'Your settings changed on another device. Review them and try again.' });
        }
        await db.query(
          `insert into rb_private.account_settings (user_id, revision, settings) values ($1, 2, $2)
           on conflict (user_id) do update set settings = excluded.settings, revision = account_settings.revision + 1`,
          [user, settings],
        );
        return this.readSettings(db, user);
      }),
    }));
  }

  @Get('tests')
  async tests(@UserId() user: string) {
    return this.store.forUser(user, async db => ({ data: await listBookings(db, user), meta: { next_cursor: null } }));
  }

  @Get('tests/:id')
  test(@UserId() user: string, @Param('id') id: string) {
    const testId = validated(uuid, id);
    return this.store.forUser(user, async db => ({ data: toBooking(await readBooking(db, testId, user)) }));
  }

  @Get('tests/:id/timeline')
  timeline(@UserId() user: string, @Param('id') id: string) {
    const testId = validated(uuid, id);
    return this.store.forUser(user, async db => {
      await readBooking(db, testId, user);
      const { rows } = await db.query(
        `select status, occurred_at, source from rb_private.test_events where booking_id = $1 and user_id = $2 order by id`,
        [testId, user],
      );
      return { data: rows, meta: { next_cursor: null } };
    });
  }

  /** Register the kit in hand with the code printed inside the box. */
  @Post('tests/:id/kit-activation')
  @HttpCode(200)
  activate(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const testId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    const input = validated(z.strictObject({ kit_code: z.string().trim().min(6).max(24) }), body);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'kit_activation', key, { testId, code: hashCode(input.kit_code) }, async () => {
        const booking = await readBooking(db, testId, user);
        const { rows: [stored] } = await db.query<{ kit_code_hash: string }>(
          'select kit_code_hash from rb_private.test_bookings where id = $1 for update', [testId],
        );
        if (stored!.kit_code_hash !== hashCode(input.kit_code)) {
          throw new UnprocessableEntityException({ code: 'KIT_CODE_MISMATCH', message: 'That code doesn’t match this kit. Check the code printed inside the box.' });
        }
        if (booking.status === 'dispatched' || booking.status === 'delivered') await moveBooking(db, booking, 'activated', 'customer');
        // Already registered: repeating the step is safe and returns the current kit.
        return toBooking(await readBooking(db, testId, user));
      }),
    }));
  }

  /** The customer confirms they handed over or posted the sample. */
  @Post('tests/:id/pickups')
  @HttpCode(200)
  sampleSent(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown) {
    const testId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'sample_return', key, { testId }, async () => {
        const booking = await readBooking(db, testId, user);
        if (booking.status === 'dispatched' || booking.status === 'delivered') {
          throw new ConflictException({ code: 'KIT_NOT_REGISTERED', message: 'Register your kit before sending the sample.' });
        }
        if (booking.status === 'activated') await moveBooking(db, booking, 'sample_sent', 'customer');
        return toBooking(await readBooking(db, testId, user));
      }),
    }));
  }

  @Get('reports')
  reports(@UserId() user: string) {
    return this.store.forUser(user, async db => {
      const { rows } = await db.query(
        `select r.id, r.booking_id as test_id, b.domain, r.version, r.released_at, r.status,
           b.title, b.participant_label as participant
         from rb_private.reports r join rb_private.test_bookings b on b.id = r.booking_id
         where r.user_id = $1 and r.status <> 'in_review' order by r.released_at desc`, [user],
      );
      return { data: rows, meta: { next_cursor: null } };
    });
  }

  /** Released reports only, for their owner. The first read is recorded so the launch update can settle. */
  @Get('reports/:id')
  report(@UserId() user: string, @Param('id') id: string) {
    const reportId = validated(uuid, id);
    return this.store.forUser(user, async db => {
      const { rows: [row] } = await db.query(
        `select r.id, r.booking_id as test_id, b.domain, r.version, r.released_at, r.status, r.document,
           b.participant_label, b.title
         from rb_private.reports r join rb_private.test_bookings b on b.id = r.booking_id
         where r.id = $1 and r.user_id = $2 and r.status <> 'in_review'`, [reportId, user],
      );
      if (!row) throw new NotFoundException('Report not found.');
      await db.query('select rb_private.mark_report_viewed($1)', [reportId]);
      const { document, participant_label, title, ...summary } = row;
      return {
        data: {
          summary, participant: participant_label, title,
          sections: document.sections ?? [], metrics: [], limitations: document.limitations ?? [], specimen_type: document.specimen_type ?? 'swab',
        },
      };
    });
  }

  private async readSettings(db: PoolClient, user: string, lock = false) {
    const { rows: [row] } = await db.query<{ revision: number; settings: typeof DEFAULT_SETTINGS }>(
      'select revision, settings from rb_private.account_settings where user_id = $1' + (lock ? ' for update' : ''), [user],
    );
    return { ...DEFAULT_SETTINGS, ...(row?.settings ?? {}), revision: row?.revision ?? 1 };
  }
}

@Controller('v1/orders/:id/shipments')
export class ShipmentController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get()
  list(@UserId() user: string, @Param('id') id: string) {
    const orderId = validated(uuid, id);
    return this.store.forUser(user, async db => {
      const owned = await db.query('select 1 from rb_private.sandbox_orders where id = $1 and user_id = $2', [orderId, user]);
      if (!owned.rowCount) throw new NotFoundException('Order not found.');
      const { rows } = await db.query(
        `select id, status, direction, awb, eta, last_event_at, '[]'::jsonb as events
         from rb_private.shipments where order_id = $1 and user_id = $2 order by direction`, [orderId, user],
      );
      return { data: rows, meta: { next_cursor: null } };
    });
  }
}

// ------------------------------------------------------------------ operations (pilot staff)

async function requireOperator(db: PoolClient, user: string, release = false) {
  const { rows: [grant] } = await db.query<{ can_release: boolean }>(
    'select can_release from rb_private.care_operators where user_id = $1', [user],
  );
  if (!grant || (release && !grant.can_release)) throw new ForbiddenException(release ? 'Clinical review access is required.' : 'Operations access is required.');
}

const labInput = z.strictObject({
  status: z.enum(['lab_received', 'processing', 'delayed']),
  expected_by: z.iso.date().optional(),
});
const reportInput = z.strictObject({
  summary: z.string().trim().min(1).max(2000),
  limitations: z.array(z.string().trim().min(1).max(500)).min(1).max(10),
  specimen_type: z.enum(['stool', 'swab']),
});
const LAB_FROM: Record<z.infer<typeof labInput>['status'], TestStatus[]> = {
  lab_received: ['sample_sent'],
  processing: ['lab_received', 'delayed'],
  delayed: ['lab_received', 'processing'],
};

@Controller('v1/operations')
export class CareOperationsController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  /** Dispatch a paid order: one shipment per direction and one test booking per kit (Couples: one per participant). */
  @Post('orders/:id/dispatch')
  @HttpCode(200)
  dispatch(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const orderId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    const { awb } = validated(z.strictObject({ awb: z.string().trim().min(4).max(40) }), body);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'operations_dispatch', key, { orderId, awb }, async () => {
        await requireOperator(db, user);
        const { rows: [order] } = await db.query<{ user_id: string; document: { items: { line_id: string; kind?: string; title: string; option_label?: string; quantity: number }[] }; paid_at: Date | null }>(
          `select o.user_id, o.document, p.paid_at from rb_private.sandbox_orders o
           left join rb_private.sandbox_payments p on p.order_id = o.id where o.id = $1`, [orderId],
        );
        if (!order) throw new NotFoundException('Order not found.');
        if (!order.paid_at) throw new ConflictException({ code: 'PAYMENT_REQUIRED', message: 'Only orders with a confirmed payment can be dispatched.' });
        const existing = await db.query('select 1 from rb_private.shipments where order_id = $1', [orderId]);
        if (existing.rowCount) throw new ConflictException({ code: 'ALREADY_DISPATCHED', message: 'This order was already dispatched.' });
        const eta = new Date(Date.now() + 2 * 86400000).toISOString();
        const kits: { id: string; title: string; participant: string; kit_code: string }[] = [];
        const directions = new Set(order.document.items.map(line => (line.kind === 'test' ? 'kit' : 'product')));
        const shipments: Record<string, string> = {};
        for (const direction of directions) {
          shipments[direction] = randomUUID();
          await db.query(
            `insert into rb_private.shipments (id, order_id, user_id, direction, status, awb, eta)
             values ($1, $2, $3, $4, 'dispatched', $5, $6)`,
            [shipments[direction], orderId, order.user_id, direction, `${awb}-${direction.toUpperCase()}`, eta],
          );
        }
        for (const line of order.document.items.filter(item => item.kind === 'test')) {
          const domain = domainOf(line.title);
          if (!domain) throw new UnprocessableEntityException('This kit has no test domain.');
          const couples = /couples/i.test(line.title);
          const units = line.quantity * (couples ? 2 : 1);
          for (let unit = 1; unit <= units; unit += 1) {
            const partner = couples && unit % 2 === 0;
            const code = newKitCode();
            const bookingId = randomUUID();
            await db.query(
              `insert into rb_private.test_bookings
                 (id, user_id, order_id, line_id, unit, shipment_id, title, domain, participant_key, participant_label, kit_code_hash, status)
               values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'dispatched')`,
              [bookingId, order.user_id, orderId, line.line_id, unit, shipments.kit, line.title, domain,
                partner ? 'partner' : 'self', partner ? 'Partner' : 'You', hashCode(code)],
            );
            await db.query(
              `insert into rb_private.test_events (booking_id, user_id, status, source) values ($1, $2, 'dispatched', 'operations')`,
              [bookingId, order.user_id],
            );
            kits.push({ id: bookingId, title: line.title, participant: partner ? 'Partner' : 'You', kit_code: code });
          }
        }
        // Synthetic pilot: the printed codes are returned to the operator once (they would be on the kit label).
        return { order_id: orderId, shipments: Object.keys(shipments), kits };
      }),
    }));
  }

  @Post('orders/:id/delivered')
  @HttpCode(200)
  delivered(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown) {
    const orderId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'operations_delivered', key, { orderId }, async () => {
        await requireOperator(db, user);
        const { rowCount } = await db.query(
          `update rb_private.shipments set status = 'delivered', last_event_at = clock_timestamp(), revision = revision + 1
           where order_id = $1 and direction in ('kit', 'product')`, [orderId],
        );
        if (!rowCount) throw new NotFoundException('No shipment for this order.');
        const { rows } = await db.query<BookingRow>(`${bookingSelect} where b.order_id = $1 and b.status = 'dispatched'`, [orderId]);
        for (const booking of rows) await moveBooking(db, booking, 'delivered', 'operations');
        return { order_id: orderId, status: 'delivered' };
      }),
    }));
  }

  @Post('tests/:id/lab')
  @HttpCode(200)
  lab(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const testId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    const input = validated(labInput, body);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'operations_lab', key, { testId, ...input }, async () => {
        await requireOperator(db, user);
        const booking = await readBooking(db, testId);
        if (booking.status !== input.status) {
          if (!LAB_FROM[input.status].includes(booking.status)) {
            throw new ConflictException({ code: 'STATE_CONFLICT', message: `A test in ${booking.status} cannot move to ${input.status}.` });
          }
          await moveBooking(db, booking, input.status, 'lab', input.expected_by);
        }
        return toBooking(await readBooking(db, testId));
      }),
    }));
  }

  /** Prepare a report for review. It stays invisible to the customer until a reviewer releases it. */
  @Post('tests/:id/report')
  @HttpCode(200)
  prepare(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const testId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    const input = validated(reportInput, body);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'operations_report', key, { testId, ...input }, async () => {
        await requireOperator(db, user);
        const booking = await readBooking(db, testId);
        if (!['lab_received', 'processing', 'delayed', 'report_ready'].includes(booking.status)) {
          throw new ConflictException({ code: 'STATE_CONFLICT', message: 'The lab has not received this sample yet.' });
        }
        const { rows: [latest] } = await db.query<{ version: number }>(
          'select coalesce(max(version), 0) as version from rb_private.reports where booking_id = $1', [testId],
        );
        const reportId = randomUUID();
        await db.query(
          `insert into rb_private.reports (id, booking_id, user_id, version, status, prepared_by, document)
           select $1, id, user_id, $3, 'in_review', $4, $5 from rb_private.test_bookings where id = $2`,
          [reportId, testId, latest!.version + 1, user, {
            sections: [{ type: 'text', key: 'summary', title: 'Summary', body: input.summary }],
            limitations: input.limitations, specimen_type: input.specimen_type,
          }],
        );
        return { id: reportId, test_id: testId, version: latest!.version + 1, status: 'in_review' };
      }),
    }));
  }

  /** Clinical release by a second person. Earlier released versions become superseded. */
  @Post('reports/:id/release')
  @HttpCode(200)
  release(@UserId() user: string, @Param('id') id: string, @Headers('idempotency-key') header: unknown) {
    const reportId = validated(uuid, id);
    const key = validated(idempotencyKey, header);
    return this.store.forUser(user, async db => ({
      data: await this.store.mutateOnce(db, user, 'operations_release', key, { reportId }, async () => {
        await requireOperator(db, user, true);
        const { rows: [report] } = await db.query<{ booking_id: string; status: string; prepared_by: string; version: number }>(
          'select booking_id, status, prepared_by, version from rb_private.reports where id = $1 for update', [reportId],
        );
        if (!report) throw new NotFoundException('Report not found.');
        if (report.status === 'in_review') {
          if (report.prepared_by === user) throw new ForbiddenException('A second reviewer must release this report.');
          await db.query(
            `update rb_private.reports set status = 'superseded' where booking_id = $1 and status = 'released' and version < $2`,
            [report.booking_id, report.version],
          );
          await db.query(
            `update rb_private.reports set status = 'released', released_by = $2, released_at = clock_timestamp() where id = $1`,
            [reportId, user],
          );
          const booking = await readBooking(db, report.booking_id);
          if (booking.status !== 'report_ready') await moveBooking(db, booking, 'report_ready', 'review');
          else await db.query(`update rb_private.test_bookings set updated_at = clock_timestamp(), revision = revision + 1 where id = $1`, [booking.id]);
        }
        return { id: reportId, status: 'released' };
      }),
    }));
  }
}
