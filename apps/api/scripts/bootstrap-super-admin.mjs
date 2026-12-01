import { Pool } from 'pg';

const { RB_SETUP_DATABASE_URL, SUPABASE_AUTH_ISSUER, RB_SETUP_AUTH_KEY,
  RB_SUPER_ADMIN_EMAIL, RB_SUPER_ADMIN_PASSWORD } = process.env;

async function bootstrap() {
  if (!RB_SETUP_DATABASE_URL || !SUPABASE_AUTH_ISSUER || !RB_SETUP_AUTH_KEY ||
      !RB_SUPER_ADMIN_EMAIL || !RB_SUPER_ADMIN_PASSWORD || RB_SUPER_ADMIN_PASSWORD.length < 16) {
    throw new Error('Supply the setup database URL, Auth URL and server key, owner email and a password of at least 16 characters.');
  }
  const issuer = new URL(SUPABASE_AUTH_ISSUER);
  if (issuer.username || issuer.password || issuer.search || issuer.hash ||
      (issuer.protocol !== 'https:' && !(issuer.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(issuer.hostname)))) {
    throw new Error('Use a trusted Auth issuer over HTTPS or local HTTP.');
  }
  const auth = issuer.href.replace(/\/$/, '');
  const headers = { apikey: RB_SETUP_AUTH_KEY, Authorization: `Bearer ${RB_SETUP_AUTH_KEY}`, 'Content-Type': 'application/json' };
  const pool = new Pool({ connectionString: RB_SETUP_DATABASE_URL });
  try {
    const db = await pool.connect();
    try {
      await db.query('begin');
      await db.query('select pg_advisory_xact_lock(82519, 1)');
      const existing = await db.query('select 1 from rb_private.super_admin');
      if (existing.rowCount) throw new Error('A super admin is already set. Initial setup cannot replace the owner.');
      const email = RB_SUPER_ADMIN_EMAIL.trim().toLowerCase();
      const previous = await db.query(
        "select id, raw_app_meta_data ->> 'rhythm_biome_bootstrap' as marker from auth.users where lower(email) = $1 and deleted_at is null",
        [email],
      );
      let userId;
      if (previous.rowCount) {
        if (previous.rowCount !== 1 || previous.rows[0].marker !== 'owner') {
          throw new Error('That email already belongs to an existing account. Use an unused owner email.');
        }
        const response = await fetch(`${auth}/token?grant_type=password`, {
          method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({ email, password: RB_SUPER_ADMIN_PASSWORD }),
        });
        if (!response.ok || (await response.json()).user?.id !== previous.rows[0].id) {
          throw new Error('An unfinished setup exists. Retry with the original setup password.');
        }
        userId = previous.rows[0].id;
      } else {
        const response = await fetch(`${auth}/admin/users`, {
          method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({
            email, password: RB_SUPER_ADMIN_PASSWORD, email_confirm: true,
            app_metadata: { rhythm_biome_bootstrap: 'owner' },
          }),
        });
        if (!response.ok) throw new Error('Auth could not create the owner. Check the setup key and Auth configuration.');
        userId = (await response.json()).id;
      }
      await db.query('insert into rb_private.super_admin (user_id) values ($1)', [userId]);
      await db.query('insert into rb_private.layout_publishers (user_id, granted_by) values ($1, $1) on conflict do nothing', [userId]);
      await db.query('commit');
      console.log('Initial super-admin account created.');
    } catch (error) {
      await db.query('rollback');
      throw error;
    } finally {
      db.release();
    }
  } finally {
    await pool.end();
  }
}

bootstrap().catch(error => {
  // Database and transport error messages can contain configuration details.
  console.error(error?.constructor === Error && /^(Supply|Use |A super|That email|An unfinished|Auth could)/.test(error.message)
    ? error.message : 'Setup failed. Check the Auth endpoint, database permissions and super-admin migration.');
  process.exitCode = 1;
});
