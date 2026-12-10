'use client';

/**
 * Address book: one tab per saved address (Home, Work, Other) with a + tab to
 * add another. Used in Profile and in the cart, where the open tab is the
 * delivery address. New addresses take the name and mobile number from the
 * profile, so the form doesn't ask for the phone again.
 */
import { useEffect, useState } from 'react';
import type { Address, CheckoutState } from '@rb-lab/shared';
import { useCart } from '../cart/CartProvider';
import { useDailySession } from '../DailySession';
import { MicrobeLoading } from '../MicrobeLoading';
import { SearchSelect } from '../SearchSelect';
import { IN_STATES } from '../../lib/places';
import { loadProfile } from '../../lib/previewStores';

const KINDS = ['Home', 'Work', 'Other'] as const;
type Kind = (typeof KINDS)[number];
const kindOf = (label: string): Kind => (/^home/i.test(label) ? 'Home' : /^(work|office)/i.test(label) ? 'Work' : 'Other');

export function PlaceIcon({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {kind === 'Home' && <><path d="M4 11.5 12 5l8 6.5" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /></>}
      {kind === 'Work' && <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V5.5h6v2" /><path d="M3.5 12.5h17" /></>}
      {kind === 'Other' && <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>}
    </svg>
  );
}

function oneLine(a: Address) {
  return [a.line1, a.line2, a.landmark ? `near ${a.landmark}` : '', `${a.city}, ${a.state} ${a.postal_code}`].filter(Boolean).join(', ');
}

export function AddressBook({ st, inCart = false }: { st: CheckoutState; inCart?: boolean }) {
  const { checkout } = useCart();
  const daily = useDailySession();
  const userId = daily?.state.userId ?? 'preview';
  const [viewing, setViewing] = useState<string | null>(null);
  useEffect(() => { void checkout?.loadAddresses(); }, [checkout]);

  const ready = st.addressList === 'ready';
  const list = st.addresses;
  const editor = st.addressEditor;
  const openNew = () => {
    const p = loadProfile(userId);
    const used = new Set(list.map((a) => a.label.toLowerCase()));
    const label = !used.has('home') ? 'Home' : !used.has('work') ? 'Work' : 'Other';
    checkout?.openAddressEditor(null, false, {
      label,
      recipient_name: p.fullName,
      phone: p.phone,
      city: p.country === 'India' ? p.city : '',
      state: p.country === 'India' ? p.state : '',
    });
  };

  // In the cart: the first address is chosen for you; with none, the form opens.
  useEffect(() => {
    if (!inCart || !ready || editor) return;
    if (!list.length) openNew();
    else if (!st.addressSelected) void checkout?.selectAddress(list[0]);
  }, [inCart, ready, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // In Profile, a newly added address opens in its tab.
  const [seen, setSeen] = useState(list.length);
  useEffect(() => {
    if (list.length > seen && !inCart) setViewing(list[list.length - 1].id);
    setSeen(list.length);
  }, [list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentId = inCart ? st.addressId : viewing ?? list[0]?.id ?? null;
  const current = list.find((a) => a.id === currentId) ?? null;

  if (st.addressList === 'loading' && !list.length) return <MicrobeLoading>Loading your addresses…</MicrobeLoading>;
  if (st.addressList === 'error') {
    return (
      <div className="daily-banner" role="status">
        <span>Couldn’t load your saved addresses.</span>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void checkout?.loadAddresses()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="address-book">
      {list.length || editor ? (
        <div className="address-tabs" role={inCart ? 'radiogroup' : 'tablist'} aria-label={inCart ? 'Deliver to' : 'Your addresses'}>
          {list.map((a) => {
            const on = !editor && a.id === currentId;
            return (
              <button key={a.id} type="button" className="address-tab" role={inCart ? 'radio' : 'tab'}
                aria-checked={inCart ? on : undefined} aria-selected={inCart ? undefined : on}
                disabled={!!editor}
                onClick={() => (inCart ? void checkout?.selectAddress(a) : setViewing(a.id))}>
                <PlaceIcon kind={kindOf(a.label)} />
                <span>{a.label}</span>
              </button>
            );
          })}
          {list.length < 10 ? (
            <button type="button" className="address-tab address-tab-add" aria-label="Add a new address" title="Add a new address"
              data-on={editor && !editor.original ? 'true' : undefined} disabled={!!editor} onClick={openNew}>
              <span aria-hidden="true">+</span>
              {list.length ? null : <span>Add address</span>}
            </button>
          ) : null}
        </div>
      ) : null}

      {!editor && current ? (
        <div className="address-panel" role={inCart ? undefined : 'tabpanel'}>
          <div className="address-panel-text">
            <p className="address-panel-name">{current.recipient_name}</p>
            <p>{oneLine(current)}</p>
            <p className="address-panel-phone">{current.phone}</p>
          </div>
          <div className="address-panel-actions">
            <button type="button" className="link-button" onClick={() => checkout?.openAddressEditor(current)}>Edit</button>
            <button type="button" className="link-button" onClick={() => checkout?.openAddressEditor(current, true)}>Remove</button>
          </div>
        </div>
      ) : null}

      {!editor && ready && !list.length && !inCart ? (
        <div className="address-empty">
          <p>No saved addresses yet. Add one and it’s filled in for you at checkout.</p>
          <button type="button" className="btn btn-primary" onClick={openNew}>+ Add an address</button>
        </div>
      ) : null}

      {editor ? <AddressForm st={st} onDone={(id) => setViewing(id)} /> : null}
    </div>
  );
}

function AddressForm({ st, onDone }: { st: CheckoutState; onDone: (id: string | null) => void }) {
  const { checkout } = useCart();
  const editor = st.addressEditor!;
  const d = editor.draft;
  const sending = st.addressSave === 'sending';
  const locked = sending || st.addressSave === 'unknown' || st.addressSave === 'stale';
  const [showPhone, setShowPhone] = useState(!d.phone);
  const kind = kindOf(d.label);
  const set = (name: Parameters<NonNullable<typeof checkout>['changeAddressField']>[0], value: string) => checkout?.changeAddressField(name, value);
  const field = (name: 'recipient_name' | 'phone' | 'line1' | 'line2' | 'landmark' | 'city' | 'postal_code', label: string, extra: Record<string, unknown> = {}) => (
    <label className="daily-field">
      {label}
      <input value={d[name] ?? ''} readOnly={locked} onChange={(e) => set(name, e.target.value)} {...extra} />
    </label>
  );

  if (editor.remove) {
    return (
      <form className="address-form-card" onSubmit={async (e) => { e.preventDefault(); await checkout?.saveAddress(); onDone(null); }}>
        <h3>Remove {editor.original?.label}?</h3>
        <p>{editor.original ? oneLine(editor.original) : ''}</p>
        {st.addressMessage ? <p className="field-error" role="alert">{st.addressMessage}</p> : null}
        <div className="cart-actions">
          <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? 'Removing…' : 'Remove address'}</button>
          <button type="button" className="btn btn-secondary" disabled={sending} onClick={() => checkout?.closeAddressEditor()}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <form className="address-form-card" noValidate onSubmit={async (e) => {
      e.preventDefault();
      await checkout?.saveAddress();
    }}>
      <h3>{editor.original ? `Edit ${editor.original.label}` : 'New address'}</h3>
      <div className="address-kind" role="radiogroup" aria-label="Address type">
        {KINDS.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} className="address-kind-chip" disabled={locked}
            onClick={() => set('label', k)}>
            <PlaceIcon kind={k} />{k}
          </button>
        ))}
        {kind === 'Other' ? (
          <input className="address-kind-name" aria-label="Name this address" placeholder="Name it (e.g. Parents’ home)" maxLength={40}
            value={d.label === 'Other' ? '' : d.label} readOnly={locked} onChange={(e) => set('label', e.target.value || 'Other')} />
        ) : null}
      </div>
      <div className="address-grid">
        {field('recipient_name', 'Full name', { autoComplete: 'name', maxLength: 100 })}
        {showPhone ? field('phone', 'Mobile number', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 18 }) : (
          <div className="daily-field address-phone-note">
            Mobile number
            <p>{d.phone} <button type="button" className="link-button" onClick={() => setShowPhone(true)}>Change</button></p>
          </div>
        )}
        <div className="address-wide">{field('line1', 'House / flat, building, street', { autoComplete: 'address-line1', maxLength: 160 })}</div>
        {field('line2', 'Area / locality (optional)', { autoComplete: 'address-line2', maxLength: 160 })}
        {field('landmark', 'Landmark (optional)', { maxLength: 120 })}
        {field('city', 'City', { autoComplete: 'address-level2', maxLength: 80 })}
        <div className="daily-field">
          <span id="addr-state-label">State</span>
          <SearchSelect label="State" value={d.state} options={IN_STATES} onChange={(v) => set('state', v)} placeholder="Choose a state" />
        </div>
        {field('postal_code', 'PIN code', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 6 })}
      </div>
      {st.addressMessage ? <p className="field-error" role="alert">{st.addressMessage}</p> : null}
      <div className="cart-actions">
        <button type="submit" className="btn btn-primary" disabled={sending || st.addressSave === 'stale' || st.addressList === 'loading'}>
          {sending ? 'Saving…' : st.addressSave === 'unknown' ? 'Retry' : 'Save address'}
        </button>
        <button type="button" className="btn btn-secondary" disabled={sending} onClick={() => checkout?.closeAddressEditor()}>
          {st.addressSave === 'unknown' || st.addressSave === 'stale' ? 'Close' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
