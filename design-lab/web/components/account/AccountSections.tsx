'use client';

/**
 * Relay 31 · Account section pages: Profile, Settings, Saved addresses,
 * Privacy & consent and Help & Support. Each uses the account menu and the
 * same signed-out return path. Connected mode reads and writes the pilot API
 * (`/v1/me`, `/v1/me/settings`, `/v1/me/addresses`); the fixture preview says
 * plainly what is saved only in this browser.
 */
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { FAQ_TOPICS, guideHref, supportWhatsAppUrl } from '@rb-lab/shared';
import { DisplaySettings } from '../DisplaySettings';
import { MicrobeLoading } from '../MicrobeLoading';
import { useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';
import { SavedAddresses } from '../cart/CheckoutView';
import { AccountLayout } from './AccountNav';
import { AccountSignIn } from './AccountDashboard';

export type AccountSectionKey = 'profile' | 'settings' | 'addresses' | 'privacy' | 'help';

function Guard({ next, children }: { next: string; children: ReactNode }) {
  const daily = useDailySession();
  if (!daily || daily.state.status === 'restoring') return <MicrobeLoading>Checking your session…</MicrobeLoading>;
  if (daily.state.status !== 'signedIn') return <AccountSignIn next={next} expired={daily.state.status === 'expired'} />;
  return <AccountLayout>{children}</AccountLayout>;
}

export function AccountSection({ section }: { section: AccountSectionKey }) {
  return (
    <Guard next={`/account/${section}`}>
      {section === 'profile' ? <Profile /> : null}
      {section === 'settings' ? <Settings /> : null}
      {section === 'addresses' ? <Addresses /> : null}
      {section === 'privacy' ? <Privacy /> : null}
      {section === 'help' ? <Help /> : null}
    </Guard>
  );
}

const API = process.env.NEXT_PUBLIC_RB_API_BASE?.replace(/\/$/, '');

/** Authorized JSON call to the pilot API (connected mode only). */
function useApi() {
  const daily = useDailySession();
  const connected = daily?.backend.mode === 'connected' && !!API;
  return {
    connected,
    async call<T>(method: string, path: string, body?: object): Promise<T> {
      if (!daily || !API) throw new Error('Not connected');
      return daily.manager.authorized(async (token) => {
        const res = await fetch(API + path, {
          method,
          headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...(method === 'GET' ? {} : { 'Idempotency-Key': `web-${path.replace(/\W/g, '')}-${Date.now()}` }) },
          body: body ? JSON.stringify(body) : undefined,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? 'Request temporarily unavailable.');
        return json.data as T;
      });
    },
  };
}

function Profile() {
  const daily = useDailySession();
  const api = useApi();
  const [profile, setProfile] = useState<{ display_name: string | null; timezone: string; revision: number } | null>(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!api.connected) return;
    api.call<{ display_name: string | null; timezone: string; revision: number }>('GET', '/v1/me')
      .then((p) => { setProfile(p); setName(p.display_name ?? ''); }).catch(() => setMessage('Your profile couldn’t load. Try again shortly.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.connected]);
  return (
    <section className="dashboard-group account-section" aria-labelledby="profile-title">
      <h2 id="profile-title">Profile</h2>
      <dl className="account-facts">
        <dt>Email</dt><dd>{daily?.state.email}</dd>
        <dt>Check-in dates</dt><dd>{profile?.timezone ?? 'Asia/Kolkata (profile timezone)'}</dd>
      </dl>
      {api.connected && profile ? (
        <form className="daily-form" onSubmit={async (e) => {
          e.preventDefault();
          try {
            const saved = await api.call<typeof profile>('PATCH', '/v1/me', { base_revision: profile.revision, display_name: name.trim() || null });
            setProfile(saved);
            setMessage('Saved.');
          } catch (err) { setMessage(err instanceof Error ? err.message : 'Not saved.'); }
        }}>
          <label className="daily-field">Display name<input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} /></label>
          <button type="submit" className="btn btn-primary">Save profile</button>
        </form>
      ) : <p className="cart-hint">Fixture preview · your profile name is edited in the connected pilot.</p>}
      {message ? <p role="status">{message}</p> : null}
    </section>
  );
}

type Notifications = { order_updates: boolean; report_ready: boolean; check_in_reminders: boolean };
const NOTICE_LABELS: Record<keyof Notifications, string> = {
  order_updates: 'Order and delivery updates',
  report_ready: 'When a report is ready',
  check_in_reminders: 'Daily check-in reminders',
};

function Settings() {
  const api = useApi();
  const [settings, setSettings] = useState<{ revision: number; theme: string; motion: string; notifications: Notifications } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!api.connected) return;
    api.call<NonNullable<typeof settings>>('GET', '/v1/me/settings').then(setSettings).catch(() => setMessage('Your settings couldn’t load.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.connected]);
  const toggle = async (key: keyof Notifications) => {
    if (!settings) return;
    const { revision, ...rest } = settings;
    try {
      setSettings(await api.call('PUT', '/v1/me/settings', { ...rest, base_revision: revision, notifications: { ...rest.notifications, [key]: !rest.notifications[key] } }));
      setMessage('Saved to your account.');
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Not saved.'); }
  };
  return (
    <>
      <section className="dashboard-group account-section" aria-labelledby="display-title">
        <h2 id="display-title">Display</h2>
        <DisplaySettings />
        <p className="cart-hint">Theme and motion apply to this browser.</p>
      </section>
      <section className="dashboard-group account-section" aria-labelledby="notify-title">
        <h2 id="notify-title">Notifications</h2>
        {settings ? (
          <ul className="account-toggles">
            {(Object.keys(NOTICE_LABELS) as (keyof Notifications)[]).map((key) => (
              <li key={key}>
                <button type="button" className="toggle" aria-pressed={settings.notifications[key]} onClick={() => void toggle(key)}>
                  <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb" /></span>
                  <span>{NOTICE_LABELS[key]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="cart-hint">{api.connected ? 'Loading…' : 'Fixture preview · notification choices are saved to your account in the connected pilot.'}</p>}
        {message ? <p role="status">{message}</p> : null}
      </section>
    </>
  );
}

function Addresses() {
  const { checkout, checkoutState } = useCart();
  return (
    <section className="dashboard-group account-section" aria-labelledby="addresses-title">
      <h2 id="addresses-title">Saved addresses</h2>
      <p>The same addresses you choose from at checkout.</p>
      {checkout?.backend.addresses && checkoutState ? <SavedAddresses st={checkoutState} /> : (
        <p className="cart-hint">Fixture preview · checkout uses the sample delivery address. Saved addresses are managed here in the connected pilot.</p>
      )}
    </section>
  );
}

function Privacy() {
  return (
    <section className="dashboard-group account-section" aria-labelledby="privacy-title">
      <h2 id="privacy-title">Privacy &amp; consent</h2>
      <ul className="account-list">
        <li><strong>Reports</strong> are shown only to the account that ordered the kit, and only after review and release.</li>
        <li><strong>Daily check-ins</strong> are stored only after you allow synthetic daily logging. Change it in <Link href="/account/log">Daily log</Link>.</li>
        <li><strong>Support chat</strong> never sends account or report details.</li>
      </ul>
      <p className="cart-hint">Data export and deletion requests open with the privacy request service in a later release.</p>
    </section>
  );
}

function Help() {
  const whatsapp = supportWhatsAppUrl(process.env.NEXT_PUBLIC_RB_WHATSAPP_NUMBER);
  return (
    <>
      <section className="dashboard-group account-section" aria-labelledby="help-title">
        <h2 id="help-title">Help &amp; Support</h2>
        <div className="journey-actions">
          {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Chat on WhatsApp</a> : null}
          <Link href="/help" className={`btn ${whatsapp ? 'btn-secondary' : 'btn-primary'}`}>FAQs &amp; Support</Link>
          <Link href={guideHref()} className="btn btn-secondary">How it works</Link>
        </div>
        <ul className="account-list">
          <li><Link href={guideHref('register')}>Video guide: register your kit</Link></li>
          <li><Link href={guideHref('return')}>Video guide: send your sample back</Link></li>
          <li><Link href="/science">Science</Link> · <Link href="/science#meet-microbes">Microbe glossary</Link> · <Link href="/about">About Rhythm Biome</Link></li>
        </ul>
      </section>
      <section className="dashboard-group account-section" aria-labelledby="faq-title">
        <h2 id="faq-title">Common questions</h2>
        <div className="faq">
          {FAQ_TOPICS.flatMap((t) => t.questions).slice(0, 4).map((q) => (
            <details key={q.id}><summary>{q.question}</summary><p>{q.answer}</p></details>
          ))}
        </div>
      </section>
    </>
  );
}
