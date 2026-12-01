import type { PoolConfig } from 'pg';

export class StartupConfigError extends Error {}

const loopback = ['localhost', '127.0.0.1'];

function parseUrl(value: string | undefined, variable: string) {
  try {
    return new URL(value ?? '');
  } catch {
    throw new StartupConfigError(`${variable} must be a valid URL.`);
  }
}

export function startupConfig(env: NodeJS.ProcessEnv) {
  if (env.RB_SYNTHETIC_PILOT !== '1') throw new StartupConfigError('RB_SYNTHETIC_PILOT=1 is required.');
  const profile = env.RB_API_PROFILE ?? 'local';
  if (profile !== 'local' && profile !== 'staging') throw new StartupConfigError('RB_API_PROFILE must be local or staging.');
  if (!env.DATABASE_URL) throw new StartupConfigError('DATABASE_URL is required.');
  const port = Number(env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new StartupConfigError('PORT must be between 1 and 65535.');

  const issuer = parseUrl(env.SUPABASE_AUTH_ISSUER, 'SUPABASE_AUTH_ISSUER');
  if (issuer.username || issuer.password || issuer.search || issuer.hash) {
    throw new StartupConfigError('SUPABASE_AUTH_ISSUER must contain only the Auth base URL.');
  }
  const database: PoolConfig = { connectionString: env.DATABASE_URL, connectionTimeoutMillis: 5000 };
  if (profile === 'local') {
    if (!['http:', 'https:'].includes(issuer.protocol) || !loopback.includes(issuer.hostname)) {
      throw new StartupConfigError('The local profile requires a loopback Auth issuer.');
    }
    return { profile, issuer, database, webOrigin: env.WEB_ORIGIN, port, host: '127.0.0.1' };
  }

  if (issuer.protocol !== 'https:' || issuer.port || !/^[a-z0-9]+\.supabase\.co$/.test(issuer.hostname) ||
      issuer.pathname.replace(/\/$/, '') !== '/auth/v1') {
    throw new StartupConfigError('The staging profile requires the managed Supabase HTTPS issuer ending in /auth/v1.');
  }
  const origin = parseUrl(env.WEB_ORIGIN, 'WEB_ORIGIN');
  if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/' || origin.username || origin.password ||
      loopback.includes(origin.hostname)) {
    throw new StartupConfigError('WEB_ORIGIN must be a single HTTPS staging site origin.');
  }
  const dbUrl = parseUrl(env.DATABASE_URL, 'DATABASE_URL');
  if (!['postgres:', 'postgresql:'].includes(dbUrl.protocol) || !dbUrl.hostname ||
      [...dbUrl.searchParams.keys()].some(key => /^ssl|^uselibpqcompat$/i.test(key))) {
    throw new StartupConfigError('DATABASE_URL must be a PostgreSQL URL without TLS overrides.');
  }
  database.ssl = env.RB_DATABASE_CA_PEM
    ? { rejectUnauthorized: true, ca: env.RB_DATABASE_CA_PEM }
    : { rejectUnauthorized: true };
  return { profile, issuer, database, webOrigin: origin.origin, port, host: '0.0.0.0' };
}
