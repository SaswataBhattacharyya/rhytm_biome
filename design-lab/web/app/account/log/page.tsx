import Link from 'next/link';
import { AccountPage } from '../../../components/AccountPage';
import { AccountLayout } from '../../../components/account/AccountNav';

export const metadata = { title: 'Daily log — Rhythm Biome D0 specimen' };

export default function Page() {
  return (
    <AccountPage title="Daily log">
      <AccountLayout lede="Record how you feel each day in the Rhythm Biome app (Log tab). Sign in with the same account to see your check-ins under Progress.">
      <div className="hero-actions">
        <Link href="/account/progress" className="btn btn-primary">
          View your progress
        </Link>
      </div>
      </AccountLayout>
    </AccountPage>
  );
}
