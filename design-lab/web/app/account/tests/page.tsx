import Link from 'next/link';
import { AccountPage } from '../../../components/AccountPage';

export const metadata = { title: 'Your tests — Rhythm Biome' };

/** Your tests: registered as an account section; no test-journey service is connected yet (Relay 12). */
export default function Page() {
  return (
    <AccountPage eyebrow="Your account" title="Your tests" lede="After you order a kit, each test’s steps will appear here: questionnaire, collection, return and report.">
      <div className="notice account-unconnected" role="note">
        <strong>Not connected yet.</strong> The test journey arrives in a later step. Your sandbox orders are already in Your orders.
      </div>
      <div className="hero-actions">
        <Link href="/orders" className="btn btn-primary">
          Your orders
        </Link>
      </div>
    </AccountPage>
  );
}
