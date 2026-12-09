import { AccountPage } from '../../../components/AccountPage';
import { AccountSection } from '../../../components/account/AccountSections';

export const metadata = { title: 'Settings — Rhythm Biome' };

/** Relay 31 Account section. Signed out, sign-in returns here. */
export default function Page() {
  return (
    <AccountPage title="Settings" back={{ href: '/account', label: 'Back to Overview' }}>
      <AccountSection section="settings" />
    </AccountPage>
  );
}
