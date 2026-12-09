import { AccountPage } from '../../../components/AccountPage';
import { AccountSection } from '../../../components/account/AccountSections';

export const metadata = { title: 'Privacy & consent — Rhythm Biome' };

/** Relay 31 Account section. Signed out, sign-in returns here. */
export default function Page() {
  return (
    <AccountPage title="Privacy & consent" back={{ href: '/account', label: 'Back to Overview' }}>
      <AccountSection section="privacy" />
    </AccountPage>
  );
}
