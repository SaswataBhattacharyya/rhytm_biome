import Link from 'next/link';
import { Suspense } from 'react';
import { AccountPage } from '../../../components/AccountPage';
import { AccountLayout } from '../../../components/account/AccountNav';
import { ReleasedReports } from '../../../components/account/CareViews';

export const metadata = { title: 'Your reports — Rhythm Biome' };

/** Reports (Relay 31): released reports for this account from the shared care data; `?report=<id>` opens one. */
export default function Page() {
  return (
    <AccountPage title="Reports">
      <AccountLayout lede="Your report appears here after your sample is analysed and the results are reviewed and released.">
      <Suspense fallback={null}><ReleasedReports /></Suspense>
      <section className="dashboard-group account-status" aria-labelledby="report-status">
        <h2 id="report-status">Explore a sample report</h2>
        <p>Browse the kits to see which have a sample report.</p>
        <Link href="/marketplace?category=kits" className="btn btn-secondary">Browse kits</Link>
      </section>
      </AccountLayout>
    </AccountPage>
  );
}
