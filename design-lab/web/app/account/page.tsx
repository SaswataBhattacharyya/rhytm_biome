import { AccountPage } from '../../components/AccountPage';
import { AccountDashboard } from '../../components/account/AccountDashboard';

export const metadata = { title: 'Your account — Rhythm Biome' };

/** Dashboard: the signed-in Account landing (Relay 12). */
export default function Page() {
  return (
    <AccountPage eyebrow="Your account" title="Dashboard" lede="Your orders, tests and check-ins in one place." back={{ href: '/', label: 'Back to home' }}>
      <AccountDashboard />
    </AccountPage>
  );
}
