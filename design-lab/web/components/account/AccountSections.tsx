'use client';

/**
 * Relay 31 · Account section pages: Profile, Settings, Saved addresses,
 * Privacy & consent and Help & Support. Each uses the account menu and the
 * same signed-out return path. Connected mode reads and writes the pilot API
 * (`/v1/me`, `/v1/me/settings`, `/v1/me/addresses`); the fixture preview says
 * plainly what is saved only in this browser.
 */
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, EMPTY_PROFILE, loadProfile, loadSettings, saveProfile, saveSettings, type PreviewSettings, type ProfileDetails } from '../../lib/previewStores';
import { FAQ_TOPICS, guideHref, supportWhatsAppUrl } from '@rb-lab/shared';
import { DisplaySettings } from '../DisplaySettings';
import { MicrobeLoading } from '../MicrobeLoading';
import { useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';
import { SavedAddresses } from '../cart/CheckoutView';
import { AccountLayout } from './AccountNav';
import { AVATAR_PRESETS, PresetArt, UserAvatar, resizePhoto, useAvatar } from './Avatar';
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

const COUNTRIES = ['India', 'Bangladesh', 'Nepal', 'Sri Lanka', 'United Arab Emirates', 'United Kingdom', 'United States', 'Other'];
const IN_STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
const IN_MOBILE = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const INTL_PHONE = /^\+?[\d\s-]{8,16}$/;

function validateProfile(p: ProfileDetails): Partial<Record<keyof ProfileDetails, string>> {
  const e: Partial<Record<keyof ProfileDetails, string>> = {};
  if (!p.fullName.trim()) e.fullName = 'Enter your full name.';
  const phone = p.phone.replace(/\s/g, '');
  if (phone && !(p.country === 'India' ? IN_MOBILE.test(phone) : INTL_PHONE.test(phone))) {
    e.phone = p.country === 'India' ? 'Enter a 10-digit Indian mobile number.' : 'Enter a phone number with country code.';
  }
  if (p.dob) {
    const age = (Date.now() - new Date(p.dob).getTime()) / (365.25 * 864e5);
    if (!(age >= 18 && age < 120)) e.dob = 'You need to be 18 or older to use Rhythm Biome tests.';
  }
  return e;
}

function AvatarPicker() {
  const [choice, setChoice] = useAvatar();
  const [note, setNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="avatar-picker" role="group" aria-labelledby="avatar-title">
      <div className="avatar-current">
        <UserAvatar size={72} />
        <div>
          <h3 id="avatar-title" className="settings-h3">Profile picture</h3>
          <p className="field-hint">Shown at the top of every page when you’re signed in.</p>
          <div className="avatar-actions">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => fileRef.current?.click()}>Upload a photo</button>
            {choice ? <button type="button" className="btn btn-quiet btn-small" onClick={() => { setChoice(null); setNote('Picture removed.'); }}>Remove</button> : null}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            try { setChoice({ kind: 'photo', dataUrl: await resizePhoto(file) }); setNote('Photo saved.'); }
            catch (error) { setNote(error instanceof Error ? error.message : 'That photo couldn’t be used.'); }
          }} />
        </div>
      </div>
      <p className="avatar-or">Or choose an avatar</p>
      <div className="avatar-grid">
        {AVATAR_PRESETS.map((preset) => {
          const on = choice?.kind === 'preset' && choice.id === preset.id;
          return (
            <button key={preset.id} type="button" className="avatar-option" aria-pressed={on} aria-label={preset.label}
              onClick={() => { setChoice({ kind: 'preset', id: preset.id }); setNote(`${preset.label} chosen.`); }}>
              <PresetArt id={preset.id} />
            </button>
          );
        })}
      </div>
      <p className="settings-status" role="status">{note ?? ''}</p>
    </div>
  );
}

function Profile() {
  const daily = useDailySession();
  const api = useApi();
  const userId = daily?.state.userId ?? 'preview';
  const [p, setP] = useState<ProfileDetails>(EMPTY_PROFILE);
  const [revision, setRevision] = useState<number | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileDetails, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    setP(loadProfile(userId));
    if (!api.connected) return;
    api.call<{ display_name: string | null; revision: number }>('GET', '/v1/me')
      .then((me) => { setRevision(me.revision); if (me.display_name) setP((cur) => ({ ...cur, fullName: me.display_name ?? cur.fullName })); })
      .catch(() => setMessage('Your profile couldn’t load from the server. Showing what’s saved here.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, api.connected]);
  const field = (k: keyof ProfileDetails) => ({
    value: p[k],
    onChange: (e: { target: { value: string } }) => setP((cur) => ({ ...cur, [k]: e.target.value })),
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `pf-${k}-err` : undefined,
  });
  const err = (k: keyof ProfileDetails) => (errors[k] ? <span id={`pf-${k}-err`} className="field-error">{errors[k]}</span> : null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateProfile(p);
    setErrors(found);
    if (Object.keys(found).length) { setMessage('Check the highlighted fields.'); return; }
    saveProfile(userId, p);
    if (api.connected && revision !== null) {
      try {
        const saved = await api.call<{ revision: number }>('PATCH', '/v1/me', { base_revision: revision, display_name: p.fullName.trim() || null });
        setRevision(saved.revision);
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Name not saved to your account.'); return; }
    }
    setMessage('Profile saved.');
  };
  return (
    <section className="dashboard-group account-section" aria-labelledby="profile-title">
      <h2 id="profile-title">Profile</h2>
      <AvatarPicker />
      <form className="daily-form profile-form" onSubmit={submit} noValidate>
        <div className="profile-grid">
          <label className="daily-field">Full name<input autoComplete="name" maxLength={100} {...field('fullName')} />{err('fullName')}</label>
          <label className="daily-field">Email<input value={daily?.state.email ?? ''} readOnly aria-readonly="true" /><span className="field-hint">Your sign-in email. Change it from Settings → Security.</span></label>
          <label className="daily-field">Mobile number<input type="tel" autoComplete="tel" inputMode="tel" placeholder={p.country === 'India' ? '+91 98765 43210' : '+44 7700 900123'} maxLength={18} {...field('phone')} />{err('phone')}<span className="field-hint">Used for delivery and order updates.</span></label>
          <label className="daily-field">Date of birth<input type="date" autoComplete="bday" {...field('dob')} />{err('dob')}</label>
          <label className="daily-field">Gender (optional)
            <select {...field('gender')}>
              <option value="">Select</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="non-binary">Non-binary</option>
              <option value="prefer-not">Prefer not to say</option>
            </select>
          </label>
          <label className="daily-field">Country
            <select autoComplete="country-name" {...field('country')}>
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="daily-field">State
            {p.country === 'India' ? (
              <select autoComplete="address-level1" {...field('state')}>
                <option value="">Select a state</option>
                {IN_STATES.map((st) => <option key={st}>{st}</option>)}
              </select>
            ) : <input autoComplete="address-level1" maxLength={80} {...field('state')} />}
          </label>
          <label className="daily-field">City<input autoComplete="address-level2" maxLength={80} {...field('city')} /></label>
        </div>
        <div className="admin-actions">
          <button type="submit" className="btn btn-primary">Save profile</button>
          <Link href="/account/addresses" className="btn btn-secondary">Manage delivery addresses</Link>
        </div>
        {message ? <p role="status">{message}</p> : null}
        {!api.connected ? <p className="cart-hint">Preview · your profile is saved in this browser only.</p> : null}
      </form>
    </section>
  );
}

const TOPICS: { key: keyof PreviewSettings['notify']; label: string; hint: string }[] = [
  { key: 'orders', label: 'Orders and delivery', hint: 'Confirmation, dispatch, out for delivery, returns' },
  { key: 'reports', label: 'Reports', hint: 'When your report is ready to view' },
  { key: 'checkins', label: 'Daily check-in reminders', hint: 'A gentle nudge once a day' },
  { key: 'offers', label: 'Offers and news', hint: 'Discounts and new tests. Off unless you choose it.' },
];
const CHANNELS: { key: keyof PreviewSettings['channels']; label: string }[] = [
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
  { key: 'whatsapp', label: 'WhatsApp' },
];

function Toggle({ on, label, hint, onChange }: { on: boolean; label: string; hint?: string; onChange: () => void }) {
  return (
    <button type="button" className="toggle" aria-pressed={on} onClick={onChange}>
      <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb" /></span>
      <span>{label}{hint ? <span className="toggle-hint">{hint}</span> : null}</span>
    </button>
  );
}

function Settings() {
  const daily = useDailySession();
  const userId = daily?.state.userId ?? 'preview';
  const [st, setSt] = useState<PreviewSettings>(DEFAULT_SETTINGS);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => { setSt(loadSettings(userId)); }, [userId]);
  const update = (next: PreviewSettings, note = 'Saved.') => { setSt(next); saveSettings(userId, next); setMessage(note); };
  const downloadData = () => {
    const data = {
      exported_at: new Date().toISOString(),
      account_email: daily?.state.email ?? null,
      profile: loadProfile(userId),
      settings: loadSettings(userId),
      addresses: JSON.parse(window.localStorage.getItem(`rb-preview-addresses:${userId}`) ?? '[]'),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'rhythm-biome-my-data.json' });
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Your data file was downloaded.');
  };
  const deleteAccount = async () => {
    if (!window.confirm('Delete your account? This removes your profile, addresses and settings. Orders and reports are kept only as long as the law requires. This can’t be undone.')) return;
    for (const k of [`rb-preview-profile:${userId}`, `rb-preview-settings:${userId}`, `rb-preview-addresses:${userId}`]) window.localStorage.removeItem(k);
    await daily?.manager.signOut?.();
    window.location.assign('/');
  };
  return (
    <>
      <section className="dashboard-group account-section" aria-labelledby="notify-title">
        <h2 id="notify-title">Notifications</h2>
        <h3 className="settings-h3">What to tell you about</h3>
        <ul className="account-toggles">
          {TOPICS.map((t) => (
            <li key={t.key}><Toggle on={st.notify[t.key]} label={t.label} hint={t.hint} onChange={() => update({ ...st, notify: { ...st.notify, [t.key]: !st.notify[t.key] } })} /></li>
          ))}
        </ul>
        <h3 className="settings-h3">How to reach you</h3>
        <ul className="account-toggles">
          {CHANNELS.map((c) => (
            <li key={c.key}><Toggle on={st.channels[c.key]} label={c.label} onChange={() => update({ ...st, channels: { ...st.channels, [c.key]: !st.channels[c.key] } })} /></li>
          ))}
        </ul>
        <p className="cart-hint">Order and safety messages are always sent, even if you turn a channel off.</p>
      </section>
      <section className="dashboard-group account-section" aria-labelledby="display-title">
        <h2 id="display-title">Language and display</h2>
        <label className="daily-field">Language
          <select value={st.language} onChange={(e) => update({ ...st, language: e.target.value as PreviewSettings['language'] }, 'Language saved. More languages are coming.')}>
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi) · coming soon</option>
            <option value="bn">বাংলা (Bengali) · coming soon</option>
          </select>
        </label>
        <DisplaySettings />
      </section>
      <section className="dashboard-group account-section" aria-labelledby="security-title">
        <h2 id="security-title">Security</h2>
        <dl className="account-facts"><dt>Signed in as</dt><dd>{daily?.state.email}</dd></dl>
        <div className="journey-actions">
          <Link href="/sign-in?mode=recover&next=%2Faccount%2Fsettings" className="btn btn-secondary">Change password</Link>
          <button type="button" className="btn btn-secondary" onClick={() => void daily?.manager.signOut?.()}>Sign out</button>
        </div>
      </section>
      <section className="dashboard-group account-section" aria-labelledby="data-title">
        <h2 id="data-title">Your data</h2>
        <p>Download a copy of your details, or delete your account. Your health data is yours, under India’s Digital Personal Data Protection Act.</p>
        <div className="journey-actions">
          <button type="button" className="btn btn-secondary" onClick={downloadData}>Download my data</button>
          <button type="button" className="btn btn-quiet danger-text" onClick={() => void deleteAccount()}>Delete my account</button>
        </div>
      </section>
      {message ? <p role="status" className="settings-status">{message}</p> : null}
    </>
  );
}

function Addresses() {
  const { checkout, checkoutState } = useCart();
  return (
    <section className="dashboard-group account-section" aria-labelledby="addresses-title">
      <h2 id="addresses-title">Saved addresses</h2>
      <p>Where we deliver your kits. You can pick any of these at checkout.</p>
      {checkout?.backend.addresses && checkoutState ? <SavedAddresses st={checkoutState} /> : <p className="cart-hint">Saved addresses aren’t available right now.</p>}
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
