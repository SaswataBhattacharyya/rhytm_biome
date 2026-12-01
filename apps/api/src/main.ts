import { Pool } from 'pg';
import { createApp, sessionVerifier } from './app.js';
import { StartupConfigError, startupConfig } from './startup-config.js';

async function main() {
  const config = startupConfig(process.env);
  const pool = new Pool(config.database);
  pool.on('error', () => console.error('Idle database connection lost.'));
  const { rows: [role] } = await pool.query(`
    select not (rolsuper or rolbypassrls or rolcreaterole)
      and pg_has_role(current_user, 'rb_api', 'usage')
      and not pg_has_role(current_user, nspowner, 'member') as restricted
    from pg_roles, pg_namespace where rolname = current_user and nspname = 'rb_private'
  `);
  if (!role?.restricted) throw new StartupConfigError('A restricted API database role is required.');
  const app = await createApp(pool, sessionVerifier(config.issuer), config.webOrigin);
  app.getHttpAdapter().getInstance().get('/healthz', async () => ({ status: 'ok' }));
  await app.listen(config.port, config.host);
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, async () => {
      await app.close();
      await pool.end();
    });
  }
  console.log(`Rhythm Biome synthetic API listening in ${config.profile} mode.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof StartupConfigError
    ? error.message
    : 'Rhythm Biome API failed to start. Check port, database connectivity, TLS and migration state.');
  process.exit(1);
});
