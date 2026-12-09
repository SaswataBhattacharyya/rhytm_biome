import Link from 'next/link';
import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import type { EditorialIconName } from '../../components/EditorialIcon';
import { ProcessCycle } from '../../components/catalog/ProcessCycle';
import { WalkthroughVideos } from '../../components/catalog/WalkthroughVideo';
import { PRIVATE_METADATA } from '../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'How it works' };

const steps: { icon: EditorialIconName; title: string; detail: string }[] = [
  { icon: 'test', title: 'Test', detail: 'Choose your kit, collect the sample at home and return it using the kit instructions. Depending on the test, the lab looks at which microbes are present and what they produce.' },
  { icon: 'decide', title: 'Decide', detail: 'Open your reviewed report to see what was found and the suggested next step.' },
  { icon: 'restore', title: 'Restore', detail: 'If your report includes a Restore option, review what it includes, how to use it and the price before deciding.' },
  { icon: 'engage', title: 'Engage', detail: 'If you choose to check in, record how you feel and what has changed. Your programme may also include reminders or coaching.' },
  { icon: 'retest', title: 'Retest', detail: 'If your programme includes a follow-up test, use its schedule to see when you’re due. Use the next reviewed report to compare with your earlier results.' },
];

const outcomes = [
  { title: 'Yes', detail: 'You may receive a Restore offer.' },
  { title: 'No', detail: 'You receive your results with no product recommendation.' },
  { title: 'Refer', detail: 'Your report may suggest speaking with a health professional.' },
];

export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <h1>How it works</h1>
      <p className="lede">From collecting a sample at home to reading your report and deciding on a next step.</p>
      <section className="journey-section process" id="testing-loop" aria-label="The testing cycle">
        <ProcessCycle steps={steps} outcomes={outcomes} />
      </section>
      <WalkthroughVideos />
      <div className="journey-actions">
        <Link className="btn btn-primary" href="/journeys">Our Solutions</Link>
        <Link className="btn btn-secondary" href="/science">Science</Link>
      </div>
    </CatalogShell>
  );
}
