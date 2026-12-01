import { AccountPage } from '../../components/AccountPage';
import { SignInForm } from '../../components/SignInForm';

export const metadata = { title: 'Sign in — Rhythm Biome' };

export default function Page() {
  return (
    <AccountPage eyebrow="Account" title="Sign in" lede="Sign in to continue to your account or return to what you were doing." back={null}>
      <SignInForm />
    </AccountPage>
  );
}
