import { AccountPage } from '../../components/AccountPage';
import { AccountDashboard } from '../../components/account/AccountDashboard';

export const metadata = { title: 'Your account — Rhythm Biome' };

/** Account Overview (Relay 31): next verified action, other updates and the account menu. */
export default function Page() {
  return (
    <AccountPage title="Your account" back={{ href: '/', label: 'Back to home' }}>
      <AccountDashboard />
    </AccountPage>
  );
}
