'use client';

import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminSignInHref, DailyError } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { AdminShell } from './AdminShell';

const apiBase = process.env.NEXT_PUBLIC_RB_API_BASE;
const path = '/admin/settings';
type Gateway = { revision: number; configured: boolean; updated_at: string | null };
type Action = 'staff' | 'replace' | 'reset';

async function send<T>(token: string, endpoint: string, body?: object): Promise<T> {
  if (!apiBase) throw new Error('Connect this preview to the Rhythm Biome API to use owner settings.');
  const response = await fetch(`${apiBase.replace(/\/$/, '')}/v1/admin/${endpoint}`, {
    method: body ? 'PUT' : 'GET',
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  }).catch(() => {
    throw new Error('The server did not respond. Reload the current settings before retrying.');
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = result?.error;
    const message = error?.code === 'GATEWAY_KEY_UNAVAILABLE'
      ? 'Payment storage is unavailable. Ask the server operator to configure the encryption key.'
      : error?.message ?? 'The request failed. Try again.';
    if (response.status === 401) throw new DailyError('unauthorized', message, 401);
    throw new Error(error?.request_id ? `${message} Reference ${error.request_id}.` : message);
  }
  return result.data as T;
}

export function OwnerToolsLink() {
  const daily = useDailySession();
  const manager = daily?.manager;
  const user = daily?.state.status === 'signedIn' ? daily.state.userId : undefined;
  const [owner, setOwner] = useState<string>();
  useEffect(() => {
    if (!manager || !user || !apiBase) return;
    let current = true;
    void manager.authorized(token => send<{ super_admin: boolean }>(token, 'access'))
      .then(data => { if (current && data.super_admin) setOwner(user); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [manager, user]);
  if (!user || user !== owner) return null;
  return <p><Link href={path} className="btn btn-secondary">Staff and payment settings</Link></p>;
}

export function OwnerSettings() {
  const daily = useDailySession();
  return (
    <AdminShell backToHub>
      <h1>Staff and payment settings</h1>
      {daily?.state.status === 'restoring' ? <MicrobeLoading>Checking access…</MicrobeLoading> :
        daily?.state.status === 'signedIn' ? <OwnerForms key={daily.state.userId} manager={daily.manager} /> :
        <Link href={adminSignInHref(path)} className="btn btn-primary">Sign in as super admin</Link>}
    </AdminShell>
  );
}

type SessionManager = NonNullable<ReturnType<typeof useDailySession>>['manager'];

function OwnerForms({ manager }: { manager: SessionManager }) {
  const [gateway, setGateway] = useState<Gateway>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const load = useCallback(async () => {
    setWorking(true);
    setError('');
    try {
      setGateway(await manager.authorized(token => send<Gateway>(token, 'gateway')));
    } catch (e) {
      setGateway(undefined);
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }, [manager]);

  useEffect(() => { void load(); }, [load]);

  async function submit(action: Action, event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (working || !gateway) return;
    const form = event?.currentTarget;
    const fields = form ? new FormData(form) : undefined;
    setWorking(true);
    setError('');
    setNotice('');
    try {
      if (action === 'staff') {
        await manager.authorized(token => send(token, 'staff', { email: String(fields?.get('email')).trim() }));
        setNotice('Staff access granted.');
      } else {
        const body = action === 'replace'
          ? { action, base_revision: gateway.revision, key_id: fields?.get('key_id'),
              key_secret: fields?.get('key_secret') }
          : { action, base_revision: gateway.revision };
        setGateway(await manager.authorized(token => send<Gateway>(token, 'gateway', body)));
        setNotice(action === 'reset' ? 'Saved payment credentials cleared.' : 'Razorpay test credentials saved.');
        setConfirmReset(false);
      }
      form?.reset();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      {error ? <p role="alert">{error}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
      {!gateway && working ? <MicrobeLoading>Checking access…</MicrobeLoading> : null}
      {gateway ? (
        <>
          <h2 className="admin-h2">Staff access</h2>
          <p>Grant catalogue and publishing access to a staff member who has verified their account email.</p>
          <form className="copy-form" onSubmit={e => void submit('staff', e)}>
            <label className="copy-field">Staff email<input name="email" type="email" required maxLength={254} /></label>
            <button type="submit" className="btn btn-primary" disabled={working}>Grant staff access</button>
          </form>
          <h2 className="admin-h2">Razorpay test credentials</h2>
          <p>{gateway.configured ? 'Credentials saved.' : 'No test credentials saved.'} Test payments use Razorpay’s hosted page. Replacing or resetting credentials will stop checks on unpaid orders started with the old settings.</p>
          <form className="copy-form" autoComplete="off" onSubmit={e => void submit('replace', e)}>
            <label className="copy-field">Test key ID<input name="key_id" required pattern="rzp_test_[A-Za-z0-9]{6,64}" /></label>
            <label className="copy-field">Key secret<input name="key_secret" type="password" autoComplete="new-password" required minLength={8} maxLength={256} /></label>
            <button type="submit" className="btn btn-primary" disabled={working}>{gateway.configured ? 'Replace credentials' : 'Save credentials'}</button>
          </form>
          {gateway.configured && !confirmReset ?
            <button type="button" className="btn btn-secondary" disabled={working} onClick={() => setConfirmReset(true)}>Reset credentials</button> : null}
          {confirmReset ? (
            <div className="admin-actions">
              <button type="button" className="btn btn-primary" disabled={working} onClick={() => void submit('reset')}>Confirm reset</button>
              <button type="button" className="btn btn-secondary" disabled={working} onClick={() => setConfirmReset(false)}>Cancel</button>
            </div>
          ) : null}
        </>
      ) : null}
      {error ? <button type="button" className="btn btn-secondary" disabled={working} onClick={() => void load()}>Reload settings</button> : null}
    </>
  );
}
