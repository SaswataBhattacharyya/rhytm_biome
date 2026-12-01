'use client';

import { useEffect, useState } from 'react';
import { canPrepareTestPayment, readTestPayment, testPaymentMessage, type TestPayment } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { MicrobeLoading } from '../MicrobeLoading';

export function TestPaymentPanel({ id }: { id: string }) {
  const manager = useDailySession()?.manager;
  const [payment, setPayment] = useState<TestPayment>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const apiBase = process.env.NEXT_PUBLIC_RB_CART_API_BASE || process.env.NEXT_PUBLIC_RB_API_BASE;

  useEffect(() => {
    if (!manager || !apiBase) return;
    let active = true;
    void readTestPayment(manager, apiBase, id, 'GET')
      .then(value => { if (active) setPayment(value); })
      .catch(reason => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [manager, apiBase, id]);

  async function sync(method: 'GET' | 'POST') {
    if (!manager || !apiBase || working) return;
    setWorking(true);
    setError('');
    try {
      setPayment(await readTestPayment(manager, apiBase, id, method));
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setWorking(false);
    }
  }

  const checking = working || Boolean(manager && apiBase && !payment && !error);

  return (
    <div>
      <dt>Payment</dt>
      <dd>
        <MicrobeLoading active={checking} payment>
          {checking ? 'Checking payment…' : payment ? testPaymentMessage[payment.status] : 'Payment pending'}
        </MicrobeLoading>
        {error ? <p role="alert">{error}</p> : null}
        <div className="cart-actions">
          {payment?.url && !error ? (
            <a className="btn btn-primary" href={payment.url} target="_blank" rel="noopener noreferrer">Open Razorpay test page (new tab)</a>
          ) : null}
          {canPrepareTestPayment(payment) || error || working ? (
            <button type="button" className="btn btn-secondary" disabled={working} onClick={() => void sync(payment ? 'POST' : 'GET')}>
              {!payment ? 'Retry' : payment.status === 'pending' ? 'Prepare test payment' : 'Check test payment'}
            </button>
          ) : null}
        </div>
      </dd>
    </div>
  );
}
