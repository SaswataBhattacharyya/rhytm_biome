import Link from 'next/link';
import { motionTest, motionTests } from '@rb-lab/shared';
import { AccountPage } from '../../../components/AccountPage';
import { AccountLayout } from '../../../components/account/AccountNav';
import { OrdersView } from '../../../components/orders/OrdersView';
import { CareTestList } from '../../../components/account/CareViews';

export const metadata = { title: 'Kits & samples — Rhythm Biome' };

export default async function Page({ searchParams }: { searchParams: Promise<{ reviewer?: string }> }) {
  const reviewer = (await searchParams).reviewer === '1' && process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE !== 'api';
  return (
    <AccountPage title="Kits & samples" lede="Register a kit, follow your sample and find the kits you’ve ordered.">
      <AccountLayout>
      <CareTestList />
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
      </AccountLayout>
    </AccountPage>
  );
}
