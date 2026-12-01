import Link from 'next/link';
import { motionTest, motionTests } from '@rb-lab/shared';
import { AccountPage } from '../../../components/AccountPage';
import { OrdersView } from '../../../components/orders/OrdersView';

export const metadata = { title: 'Your tests — Rhythm Biome' };

export default async function Page({ searchParams }: { searchParams: Promise<{ reviewer?: string }> }) {
  const reviewer = (await searchParams).reviewer === '1' && process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE !== 'api';
  return (
    <AccountPage title="Your tests" lede="Find the kits you’ve ordered and check their order status.">
      <OrdersView kitsOnly />
      {reviewer && (
        <section className="dashboard-group account-status" aria-labelledby="test-previews">
          <h2 id="test-previews">Test animation previews</h2>
          <p>Sample screens for design review.</p>
          <ul>
            {Object.keys(motionTests).map((family) => {
              const test = motionTest(family);
              return test && (
                <li key={family}>
                  <Link className="dashboard-row" href={`/account/tests/${family}?reviewer=1`}>
                    <span>{test.name} test</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </AccountPage>
  );
}
