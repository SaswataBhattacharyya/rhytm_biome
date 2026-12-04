import { AccountPage } from '../../../components/AccountPage';
import { OrderDetailView } from '../../../components/orders/OrderDetailView';

export const metadata = { title: 'Order — Rhythm Biome' };

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string | string[]; from?: string | string[] }>;
}) {
  const [{ id }, { placed, from }] = await Promise.all([params, searchParams]);
  const isPlaced = placed === '1';
  return (
    <AccountPage
      eyebrow="Your orders"
      title={isPlaced ? 'Sandbox order placed' : 'Order details'}
      lede={isPlaced ? 'Thanks — we recorded this test order. Keep the reference for your review notes.' : 'A sandbox test record from your account.'}
      back={from === 'tests' ? { href: '/account/tests', label: 'Back to Your tests' } : { href: '/orders', label: 'Back to Your orders' }}
    >
      <OrderDetailView id={id} placed={isPlaced} fromTests={from === 'tests'} />
    </AccountPage>
  );
}
