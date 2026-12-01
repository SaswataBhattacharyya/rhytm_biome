import { motionTest } from '@rb-lab/shared';
import { AccountPage } from '../../../../components/AccountPage';
import { TestMotion } from '../../../../components/TestMotion';

export const metadata = { title: 'Test motion preview — Rhythm Biome', robots: { index: false, follow: false } };

export default async function Page({ params, searchParams }: {
  params: Promise<{ family: string }>;
  searchParams: Promise<{ reviewer?: string }>;
}) {
  const [{ family }, { reviewer }] = await Promise.all([params, searchParams]);
  const artwork = reviewer === '1' && process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE !== 'api' ? motionTest(family) : undefined;
  const back = { href: '/account/tests' + (artwork ? '?reviewer=1' : ''), label: 'Back to Your tests' };
  return (
    <AccountPage eyebrow="Your tests" title={artwork ? `${artwork.name} test` : 'Test unavailable'}
      lede={artwork ? 'Synthetic test for reviewing motion.' : 'Open Your tests to continue.'} back={back} headerArt={artwork && <TestMotion family={family} />} />
  );
}
