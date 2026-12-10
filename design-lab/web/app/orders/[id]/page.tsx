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
      title={isPlaced ? 'Order placed' : 'Order details'}
      lede={isPlaced ? 'Thank you! We’ll email you when it ships. (Demo: no real payment was taken and nothing ships.)' : undefined}
      back={from === 'tests' ? { href: '/account/tests', label: 'Back to Your tests' } : { href: '/orders', label: 'Back to Your orders' }}
    >
      <OrderDetailView id={id} placed={isPlaced} fromTests={from === 'tests'} />
    </AccountPage>
  );
}
