import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { canPrepareTestPayment, readTestPayment, testPaymentMessage, type TestPayment } from '@rb-lab/shared';
import { useDaily } from '../data/DailyProvider';
import { MicrobeLoading } from './MicrobeLoading';
import { Button, Txt } from './ui';

const apiBase = process.env.EXPO_PUBLIC_RB_CART_API_BASE || process.env.EXPO_PUBLIC_RB_API_BASE;

export function TestPaymentPanel({ id }: { id: string }) {
  const { manager } = useDaily();
  const [payment, setPayment] = useState<TestPayment>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!manager || !apiBase) return;
    let active = true;
    void readTestPayment(manager, apiBase, id, 'GET')
      .then(value => { if (active) setPayment(value); })
      .catch(reason => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [manager, id]);

  async function sync() {
    if (!manager || !apiBase || working) return;
    setWorking(true);
    setError('');
    try {
      setPayment(await readTestPayment(manager, apiBase, id, payment ? 'POST' : 'GET'));
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setWorking(false);
    }
  }

  const checking = working || Boolean(manager && apiBase && !payment && !error);

  return (
    <>
      <MicrobeLoading active={checking} payment>
        {checking ? 'Checking payment…' : payment ? testPaymentMessage[payment.status] : 'Payment pending'}
      </MicrobeLoading>
      {error ? <Txt accessibilityLiveRegion="polite" accessibilityRole="alert">{error}</Txt> : null}
      {payment?.url && !error ? (
        <Button label="Open Razorpay test page" onPress={() => {
          if (payment.url) void Linking.openURL(payment.url).catch(() => setError('Could not open the payment page. Check payment to reload the link.'));
        }} />
      ) : null}
      {canPrepareTestPayment(payment) || error || working ? (
        <Button kind="secondary" disabled={working} onPress={() => void sync()}
          label={!payment ? 'Retry' : payment.status === 'pending' ? 'Prepare test payment' : 'Check test payment'} />
      ) : null}
    </>
  );
}
