import Link from 'next/link';
import { AccountPage } from '../../../components/AccountPage';

export const metadata = { title: 'Your reports — Rhythm Biome' };

/** Reports: account section without a connected report service yet (Relay 12 moves it onto the account shell). */
export default function Page() {
  return (
    <AccountPage title="Reports" lede="Your report will appear here after your sample is analysed and the results are reviewed.">
      <section className="dashboard-group account-status" aria-labelledby="report-status">
        <h2 id="report-status">Explore a sample report</h2>
        <p>Personal reports are coming later. Browse the tests to see which have a sample report.</p>
        <Link href="/tests" className="btn btn-primary">Browse tests</Link>
      </section>
    </AccountPage>
  );
}
