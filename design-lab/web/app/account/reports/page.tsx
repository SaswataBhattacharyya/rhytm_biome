import Link from 'next/link';
import { AccountPage } from '../../../components/AccountPage';

export const metadata = { title: 'Your reports — Rhythm Biome' };

/** Reports: account section without a connected report service yet (Relay 12 moves it onto the account shell). */
export default function Page() {
  return (
    <AccountPage eyebrow="Your account" title="Reports" lede="Released reports appear here after review, with method and limitations.">
      <div className="notice account-unconnected" role="note">
        <strong>Not connected yet.</strong> No reports can be released in this preview. Sample report layouts are on each test page.
      </div>
      <div className="hero-actions">
        <Link href="/tests" className="btn btn-primary">
          Browse tests
        </Link>
      </div>
    </AccountPage>
  );
}
