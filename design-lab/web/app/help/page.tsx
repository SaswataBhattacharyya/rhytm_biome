import Link from 'next/link';
import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { FAQ_TOPICS } from '@rb-lab/shared';
import { PRIVATE_METADATA } from '../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'FAQs & Support' };

// Relay 31: the FAQ topics are shared with the app's FAQs & Support screen.
const topics = FAQ_TOPICS;

export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <h1>FAQs &amp; Support</h1>
      <nav className="journey-actions" aria-label="Help topics">
        {topics.map(({ id, title }) => <a key={id} className="btn btn-secondary" href={`#${id}`}>{title}</a>)}
      </nav>
      {topics.map(({ id, title, questions }) => (
        <section className="journey-section" key={id} id={id} aria-labelledby={`${id}-title`}>
          <h2 id={`${id}-title`}>{title}</h2>
          <div className="faq">
            {questions.map(({ id, question, answer }) => (
              <details key={id} id={id}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <div className="journey-actions">
        <Link href="/how-it-works" className="btn btn-secondary">How it works</Link>
        <Link href="/account/help" className="btn btn-secondary">Help in your account</Link>
      </div>
    </CatalogShell>
  );
}
