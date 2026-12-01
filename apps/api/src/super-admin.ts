import {
  Body, ConflictException, Controller, ForbiddenException, Get, Inject, NotFoundException, Put,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { gatewayKeys, sealGatewayCredentials } from './gateway-credentials.js';
import { UserId, validated } from './request.js';
import { DailyStore } from './store.js';

const grantInput = z.strictObject({ email: z.email().max(254) });
const baseRevision = z.number().int().min(0).max(2_147_483_646);
const gatewayInput = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('reset'), base_revision: baseRevision }),
  z.strictObject({
    action: z.literal('replace'), base_revision: baseRevision,
    ...gatewayKeys.shape,
  }),
]);

async function isSuperAdmin(db: PoolClient, user: string) {
  const { rowCount } = await db.query('select 1 from rb_private.super_admin where user_id = $1', [user]);
  return rowCount === 1;
}

const safeGatewayFields = 'revision, sealed_credentials is not null as configured, updated_at';
type GatewayStatus = { revision: number; configured: boolean; updated_at: Date | null };

@Controller('v1/admin')
export class SuperAdminController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get('access')
  access(@UserId() user: string) {
    return this.store.forUser(user, async db => ({ data: { super_admin: await isSuperAdmin(db, user) } }));
  }

  @Put('staff')
  grant(@UserId() user: string, @Body() body: unknown) {
    return this.withSuperAdmin(user, async db => {
      const { email } = validated(grantInput, body);
      const { rows: [account] } = await db.query<{ id: string | null }>(
        'select rb_private.confirmed_staff_account($1) as id', [email],
      );
      if (!account.id) throw new NotFoundException('Ask the staff member to register and verify this email before granting access.');
      await db.query(
        'insert into rb_private.layout_publishers (user_id, granted_by) values ($1, $2) on conflict do nothing',
        [account.id, user],
      );
      return { data: { granted: true } };
    });
  }

  @Get('gateway')
  gateway(@UserId() user: string) {
    return this.withSuperAdmin(user, async db => {
      const { rows: [data] } = await db.query<GatewayStatus>(
        `select ${safeGatewayFields} from rb_private.gateway_settings where singleton`,
      );
      return { data };
    });
  }

  @Put('gateway')
  configureGateway(@UserId() user: string, @Body() body: unknown) {
    return this.withSuperAdmin(user, async db => {
      const input = validated(gatewayInput, body);
      const sealed = input.action === 'replace'
        ? sealGatewayCredentials({ key_id: input.key_id, key_secret: input.key_secret })
        : null;
      const { rows: [data] } = await db.query<GatewayStatus>(
        `update rb_private.gateway_settings set revision = revision + 1, sealed_credentials = $1,
         updated_at = now(), updated_by = $2 where singleton and revision = $3 returning ${safeGatewayFields}`,
        [sealed, user, input.base_revision],
      );
      if (!data) throw new ConflictException('Payment settings changed. Reload the current settings and review before trying again.');
      await db.query('insert into rb_private.gateway_settings_audit (revision, actor, action) values ($1, $2, $3)',
        [data.revision, user, input.action]);
      return { data };
    });
  }

  private withSuperAdmin<T>(user: string, run: (db: PoolClient) => Promise<T>) {
    return this.store.forUser(user, async db => {
      if (!await isSuperAdmin(db, user)) throw new ForbiddenException('Super-admin access is required.');
      return run(db);
    });
  }
}
