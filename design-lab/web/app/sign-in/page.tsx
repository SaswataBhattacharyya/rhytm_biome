import { safeReturnTo } from '@rb-lab/shared';
import { AccountPage } from '../../components/AccountPage';
import { SignInForm } from '../../components/SignInForm';

export const metadata = { title: 'Sign in — Rhythm Biome' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const returnTo = safeReturnTo(Array.isArray(next) ? next[0] : next, 'web', '');
  return (
    <AccountPage eyebrow="Account" title="Sign in" lede="Sign in to continue to your account or return to what you were doing." back={null}>
      <SignInForm returnTo={returnTo} />
    </AccountPage>
  );
}
