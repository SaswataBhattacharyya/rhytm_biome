import { DeliveryAddressController } from './delivery-addresses.js';
import { CareController, CareOperationsController, ShipmentController, listBookings } from './care.js';
import 'reflect-metadata';
import {
  Body, Catch, Controller, Get, Headers, HttpException, Inject, Module, Param, Patch, Put,
  Query, UnauthorizedException,
  type ArgumentsHost, type CanActivate, type ExecutionContext, type ExceptionFilter,
} from '@nestjs/common';
import { APP_GUARD, NestFactory, Reflector } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Pool } from 'pg';
import { z } from 'zod';
import { consentChange, consentQuery, dailyLogInput, date, idempotencyKey, profilePatch, progressQuery } from './daily-contract.js';
import { CatalogueController, CATALOGUE_POOL, PUBLIC_ROUTE } from './catalogue.js';
import { AdminCatalogueController } from './admin-catalogue.js';
import { AdminCatalogueStockController } from './admin-catalogue-stock.js';
import { AdminCatalogueCoverController, coverBodyLimit, coverRoute } from './catalogue-cover.js';
import { SandboxPaymentController } from './sandbox-payment.js';
import { SuperAdminController } from './super-admin.js';
import { DailyStore } from './store.js';
import { CartController } from './cart.js';
import { OrderController } from './orders.js';
import { LayoutPublicationController } from './layout-publication.js';
import { KitFinderController } from './kit-finder.js';
import { UserId, validated, type IdentityRequest } from './request.js';

export function sessionVerifier(issuer: URL, keySet: JWTVerifyGetKey = createRemoteJWKSet(
  new URL(issuer.href.replace(/\/$/, '') + '/.well-known/jwks.json'),
)) {
  return async (authorization: string | undefined) => {
    const token = authorization?.match(/^Bearer ([\w.-]+)$/i)?.[1];
    if (token) {
      try {
        const { payload } = await jwtVerify(token, keySet, {
          issuer: issuer.href.replace(/\/$/, ''),
          audience: 'authenticated',
          algorithms: ['ES256', 'RS256'],
          requiredClaims: ['exp', 'sub'],
        });
        if (payload.role === 'authenticated' && z.uuid().safeParse(payload.sub).success) return payload.sub!;
      } catch {
        // The response never includes the token or signer diagnostics.
      }
    }
    throw new UnauthorizedException('Sign in to continue.');
  };
}

class SessionGuard implements CanActivate {
  private readonly reflector = new Reflector();

  constructor(private readonly verify: ReturnType<typeof sessionVerifier>) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<IdentityRequest>();
    request.userId = await this.verify(request.headers.authorization);
    return true;
  }
}

@Catch()
class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const status = error instanceof HttpException ? error.getStatus() : 503;
    const response = error instanceof HttpException ? error.getResponse() : undefined;
    const details = typeof response === 'object' && response !== null
      ? response as { message?: string; code?: string; diagnostic?: { phase: string; provider_http_status?: number } }
      : {};
    const safePaymentCodes = ['GATEWAY_KEY_UNAVAILABLE', 'TEST_PAYMENTS_DISABLED', 'PAYMENT_PROVIDER_UNAVAILABLE'];
    const publicMessage = status < 500 || (details.code && safePaymentCodes.includes(details.code));
    const request = context.getRequest();
    if (status >= 500) {
      console.error(JSON.stringify({
        event: 'api_request_failed', request_id: request.id, route: request.routeOptions?.url,
        status, code: details.code ?? 'UNAVAILABLE',
        ...(process.env.RB_DEBUG_DIAGNOSTICS === '1' && details.code === 'PAYMENT_PROVIDER_UNAVAILABLE'
          ? { provider: details.diagnostic } : {}),
      }));
    }
    context.getResponse().status(status).send({
      error: {
        code: details.code ?? ({ 400: 'INVALID_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN',
          404: 'NOT_FOUND', 409: 'CONFLICT', 422: 'VALIDATION_FAILED' } as Record<number, string>)[status] ?? 'UNAVAILABLE',
        message: typeof details.message === 'string' && publicMessage ? details.message : 'Request temporarily unavailable.',
        request_id: request.id,
      },
    });
  }
}

@Controller('v1/me')
class MeController {
  constructor(@Inject(DailyStore) private readonly store: DailyStore) {}

  @Get()
  profile(@UserId() user: string) {
    return this.run(user, client => this.store.profile(client, user));
  }

  @Patch()
  updateProfile(@UserId() user: string, @Body() body: unknown) {
    const input = validated(profilePatch, body);
    return this.run(user, client => this.store.updateProfile(client, user, input));
  }

  /** Relay 31: active tests and orders feed the shared launch-update rules on web and Android. */
  @Get('bootstrap')
  bootstrap(@UserId() user: string) {
    return this.run(user, async client => {
      const base = await this.store.bootstrap(client, user);
      const tests = await listBookings(client, user);
      const { rows: orders } = await client.query(
        `select o.document, p.paid_at, s.status as shipment_status from rb_private.sandbox_orders o
         left join rb_private.sandbox_payments p on p.order_id = o.id
         left join lateral (select status from rb_private.shipments where order_id = o.id order by direction limit 1) s on true
         where o.user_id = $1 order by o.created_at desc limit 10`, [user],
      );
      return {
        ...base,
        active_tests: tests.filter(test => test.status !== 'report_ready' || !test.report?.viewed),
        active_orders: orders.map(({ document, paid_at, shipment_status }) => ({
          ...document,
          payment_state: paid_at ? 'paid' : document.payment_state,
          fulfillment_state: shipment_status ?? (paid_at ? 'preparing' : document.fulfillment_state),
        })),
      };
    });
  }

  @Get('consents')
  consents(@UserId() user: string, @Query() query: unknown) {
    const { limit, cursor } = validated(consentQuery, query);
    return this.store.forUser(user, client => this.store.consents(client, user, limit, cursor));
  }

  @Put('consents')
  consent(@UserId() user: string, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const key = validated(idempotencyKey, header);
    const input = validated(consentChange, body);
    return this.run(user, client => this.store.changeConsent(client, user, key, input));
  }

  @Get('logs/:localDate')
  log(@UserId() user: string, @Param('localDate') param: unknown) {
    const localDate = validated(date, param);
    return this.run(user, client => this.store.logForDate(client, user, localDate));
  }

  @Put('logs/:localDate')
  recordLog(@UserId() user: string, @Param('localDate') param: unknown, @Headers('idempotency-key') header: unknown, @Body() body: unknown) {
    const localDate = validated(date, param);
    const key = validated(idempotencyKey, header);
    const input = validated(dailyLogInput, body);
    return this.run(user, client => this.store.recordLog(client, user, localDate, key, input));
  }

  @Get('progress')
  progress(@UserId() user: string, @Query() query: unknown) {
    const { from, to } = validated(progressQuery, query);
    return this.run(user, client => this.store.progress(client, user, from, to));
  }

  private async run<T>(user: string, work: (client: import('pg').PoolClient) => Promise<T>) {
    return { data: await this.store.forUser(user, work) };
  }
}

export async function createApp(pool: Pool, verify: ReturnType<typeof sessionVerifier>, webOrigin?: string) {
  @Module({
    controllers: [MeController, CareController, ShipmentController, CareOperationsController, DeliveryAddressController, CatalogueController, CartController, OrderController, LayoutPublicationController, KitFinderController, AdminCatalogueController, AdminCatalogueStockController, AdminCatalogueCoverController, SuperAdminController, SandboxPaymentController],
    providers: [
      { provide: CATALOGUE_POOL, useValue: pool },
      { provide: DailyStore, useValue: new DailyStore(pool) },
      { provide: APP_GUARD, useValue: new SessionGuard(verify) },
    ],
  })
  class ApiModule {}

  const adapter = new FastifyAdapter({ bodyLimit: 16384 });
  adapter.getInstance().addHook('onRoute', route => {
    if (route.url === coverRoute && route.method === 'PUT') route.bodyLimit = coverBodyLimit;
  });
  adapter.getInstance().addHook('onRequest', (_request, reply, done) => {
    reply.header('Cache-Control', 'private, no-store');
    done();
  });
  const app = await NestFactory.create<NestFastifyApplication>(ApiModule, adapter, { logger: false, abortOnError: false });
  if (webOrigin) app.enableCors({
    origin: webOrigin,
    allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key'],
    exposedHeaders: ['X-Catalogue-Revision'],
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE'],
  });
  app.useGlobalFilters(new ApiErrors());
  return app;
}
