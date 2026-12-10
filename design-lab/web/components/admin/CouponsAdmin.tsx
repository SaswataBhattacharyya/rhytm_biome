'use client';

/**
 * Admin Hub → Discount codes. Staff create codes with a % or ₹ discount, an
 * optional cap, minimum order, expiry and usage limit, and switch them on or
 * off. Checkout applies them through the price request.
 *
 * Preview: the list is saved in this browser and used by this browser's
 * checkout. The connected API will store codes and count real uses.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { isValidCodeFormat, normaliseCode, type Coupon, type CouponKind } from '@rb-lab/shared';
import { loadCoupons, saveCoupons } from '../../lib/previewStores';
import { AdminGate } from './AdminGate';
import { AdminShell } from './AdminShell';
import { useVisibilityEditor } from './useVisibilityEditor';

type Draft = { code: string; kind: CouponKind; value: string; cap: string; min: string; expiresOn: string; maxUses: string; note: string };
const EMPTY: Draft = { code: '', kind: 'percent', value: '', cap: '', min: '', expiresOn: '', maxUses: '', note: '' };
const toPaise = (rupees: string) => Math.round((Number(rupees) || 0) * 100);
const rupees = (paise: number) => (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });

function describe(c: Coupon) {
  const off = c.kind === 'percent' ? `${c.value}% off${c.maxDiscountPaise ? ` (max ₹${rupees(c.maxDiscountPaise)})` : ''}` : `₹${rupees(c.value)} off`;
  return `${off}${c.minOrderPaise ? ` · orders over ₹${rupees(c.minOrderPaise)}` : ''}`;
}

export function CouponsAdmin() {
  const { controller, state, sessionStatus } = useVisibilityEditor();
  const [list, setList] = useState<Coupon[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    document.title = 'Discount codes — Admin Hub';
    setList(loadCoupons());
  }, []);
  const commit = (next: Coupon[], note: string) => { setList(next); saveCoupons(next); setMessage(note); };
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = normaliseCode(draft.code);
    const value = draft.kind === 'percent' ? Math.round(Number(draft.value)) : toPaise(draft.value);
    if (!isValidCodeFormat(code)) return setMessage('Use 3–24 letters, numbers, - or _ for the code.');
    if (list.some((c) => normaliseCode(c.code) === code && c.code !== editing)) return setMessage(`${code} already exists.`);
    if (draft.kind === 'percent' ? !(value >= 1 && value <= 100) : !(value > 0)) return setMessage(draft.kind === 'percent' ? 'Enter a percentage from 1 to 100.' : 'Enter an amount above ₹0.');
    const prior = list.find((c) => c.code === editing);
    const coupon: Coupon = {
      code, kind: draft.kind, value,
      maxDiscountPaise: draft.kind === 'percent' ? toPaise(draft.cap) : 0,
      minOrderPaise: toPaise(draft.min), expiresOn: draft.expiresOn, maxUses: Math.max(0, Math.round(Number(draft.maxUses) || 0)),
      uses: prior?.uses ?? 0, active: prior?.active ?? true, note: draft.note.trim(),
    };
    commit(editing ? list.map((c) => (c.code === editing ? coupon : c)) : [coupon, ...list], editing ? `${code} updated.` : `${code} created.`);
    setDraft(EMPTY);
    setEditing(null);
  };

  const edit = (c: Coupon) => {
    setEditing(c.code);
    setDraft({ code: c.code, kind: c.kind, value: c.kind === 'percent' ? String(c.value) : rupees(c.value).replace(/,/g, ''),
      cap: c.maxDiscountPaise ? String(c.maxDiscountPaise / 100) : '', min: c.minOrderPaise ? String(c.minOrderPaise / 100) : '',
      expiresOn: c.expiresOn, maxUses: c.maxUses ? String(c.maxUses) : '', note: c.note });
    setMessage(null);
  };

  return (
    <AdminShell backToHub>
      {state.s !== 'ready' ? (
        <AdminGate state={state} sessionStatus={sessionStatus} path="/admin/coupons" title="Discount codes" onRetry={() => void controller?.load(true)} />
      ) : (
        <>
          <h1>Discount codes</h1>
          <p className="lede">Codes customers can enter at checkout. Discounts apply to the items, before delivery, and prices stay GST-inclusive.</p>
          <p className="sandbox-note"><strong>Preview.</strong> Codes are saved in this browser and work in this browser’s checkout. The connected service will store them for everyone and count real uses.</p>

          <form className="daily-form coupon-admin-form" onSubmit={submit} noValidate>
            <h2 className="admin-h2">{editing ? `Edit ${editing}` : 'New code'}</h2>
            <div className="coupon-grid">
              <label className="daily-field">Code<input value={draft.code} onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value.toUpperCase() }))} maxLength={24} placeholder="DIWALI15" autoComplete="off" /></label>
              <label className="daily-field">Discount type
                <select value={draft.kind} onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value as CouponKind }))}>
                  <option value="percent">Percent off</option>
                  <option value="flat">Fixed ₹ off</option>
                </select>
              </label>
              <label className="daily-field">{draft.kind === 'percent' ? 'Percent (1–100)' : 'Amount (₹)'}<input value={draft.value} onChange={set('value')} inputMode="decimal" /></label>
              {draft.kind === 'percent' ? <label className="daily-field">Max discount ₹ (optional)<input value={draft.cap} onChange={set('cap')} inputMode="decimal" /></label> : null}
              <label className="daily-field">Minimum order ₹ (optional)<input value={draft.min} onChange={set('min')} inputMode="decimal" /></label>
              <label className="daily-field">Expires on (optional)<input type="date" value={draft.expiresOn} onChange={set('expiresOn')} /></label>
              <label className="daily-field">Usage limit (optional)<input value={draft.maxUses} onChange={set('maxUses')} inputMode="numeric" /></label>
              <label className="daily-field">Internal note<input value={draft.note} onChange={set('note')} maxLength={120} placeholder="Festive campaign" /></label>
            </div>
            <div className="admin-actions">
              <button type="submit" className="btn btn-primary">{editing ? 'Save changes' : 'Create code'}</button>
              {editing ? <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setDraft(EMPTY); }}>Cancel</button> : null}
            </div>
            {message ? <p role="status">{message}</p> : null}
          </form>

          <h2 className="admin-h2">All codes ({list.length})</h2>
          <table className="inv-table coupon-table">
            <thead>
              <tr><th scope="col">Code</th><th scope="col">Discount</th><th scope="col">Expires</th><th scope="col">Uses</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.code}>
                  <th scope="row"><span className="coupon-code">{c.code}</span>{c.note ? <span className="am-note"> {c.note}</span> : null}</th>
                  <td>{describe(c)}</td>
                  <td>{c.expiresOn || 'Never'}</td>
                  <td>{c.uses}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                  <td>
                    <button type="button" className="toggle" aria-pressed={c.active} aria-label={`${c.code} active`}
                      onClick={() => commit(list.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x)), `${c.code} ${c.active ? 'switched off' : 'switched on'}.`)}>
                      <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb" /></span>
                      <span>{c.active ? 'On' : 'Off'}</span>
                    </button>
                  </td>
                  <td className="coupon-actions">
                    <button type="button" className="btn btn-quiet btn-small" onClick={() => edit(c)}>Edit</button>
                    <button type="button" className="btn btn-quiet btn-small" onClick={() => { if (window.confirm(`Delete ${c.code}?`)) commit(list.filter((x) => x.code !== c.code), `${c.code} deleted.`); }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </AdminShell>
  );
}
