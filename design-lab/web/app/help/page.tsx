import Link from 'next/link';
import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { PRIVATE_METADATA } from '../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'FAQs & Support' };

const topics = [
  {
    id: 'tests-and-kits',
    title: 'Tests and kits',
    questions: [
      { id: 'testing', question: 'How does testing work?', answer: 'Choose a test, then follow the collection and return instructions included with the kit.' },
      { id: 'find-a-kit', question: 'Where can I see the available kits?', answer: 'Open Marketplace and choose Kits. The kit page has collection details and the current price.' },
    ],
  },
  {
    id: 'orders-and-account',
    title: 'Orders and account',
    questions: [
      { id: 'orders', question: 'Where can I see my orders?', answer: 'Sign in and open Your orders from your dashboard to see your order history and status.' },
      { id: 'report-location', question: 'Where can I find my report?', answer: 'A reviewed report appears under Reports once it has been released.' },
      { id: 'daily-log', question: 'Is the daily log the same as a lab result?', answer: 'The daily log records how you feel. Your lab results appear separately under Reports.' },
    ],
  },
];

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
        <Link href="/account" className="btn btn-secondary">Go to your account</Link>
      </div>
    </CatalogShell>
  );
}
