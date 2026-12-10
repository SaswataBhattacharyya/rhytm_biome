import { AccountPage } from '../../../components/AccountPage';
import { AccountLayout } from '../../../components/account/AccountNav';
import { ProgressView } from '../../../components/ProgressView';

export const metadata = { title: 'Your progress — Rhythm Biome' };

export default function Page() {
  return (
    <AccountPage title="Progress & retests">
      <AccountLayout lede="How many days you checked in, for the dates you choose. Kept separate from lab measurements.">
      <ProgressView />
      </AccountLayout>
    </AccountPage>
  );
}
