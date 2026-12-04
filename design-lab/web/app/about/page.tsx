import { EditorialIcon } from '../../components/EditorialIcon';
import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { PRIVATE_METADATA } from '../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'About Rhythm Biome' };

const team = [
  { name: 'Varun Aggarwala', role: 'Founder and CEO', focus: 'Strategy, science and partnerships.' },
  { name: 'Science co-founder', focus: 'Formulation, evidence and validation.' },
  { name: 'Technology co-founder', focus: 'The app, website and data systems.' },
];

export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <h1>About Rhythm Biome</h1>
      <p className="lede">We’re building at-home microbiome testing for Indian families, with reviewed reports and a way to follow changes over time.</p>
      <div className="editorial-grid journey-section">
        <section className="editorial-panel" aria-labelledby="vision-title">
          <h2 id="vision-title">Vision</h2>
          <p>A lifelong microbiome relationship for every Indian family.</p>
        </section>
        <section className="editorial-panel" aria-labelledby="mission-title">
          <h2 id="mission-title">Mission</h2>
          <p>Make it easier to collect a sample at home, understand the results and decide what to do next. For people who choose to follow up, check-ins and repeat tests help bring those results together over time.</p>
        </section>
      </div>
      <section className="journey-section" aria-labelledby="team-title">
        <h2 id="team-title">Team</h2>
        <ul className="editorial-grid founder-grid" role="list">
          {team.map(({ name, role, focus }) => (
            <li key={name}>
              <div className="founder-photo" aria-hidden="true"><EditorialIcon name="person" /></div>
              <div className="founder-caption">
                <h3>{name}</h3>
                {role && <p>{role}</p>}
                <p>{focus}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </CatalogShell>
  );
}
