import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { KnowledgeProvider } from '../../components/KnowledgeProvider';
import { MeetMicrobes } from '../../components/MeetMicrobes';
import { PRIVATE_METADATA } from '../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'Science' };

export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <h1>Science</h1>
      <p className="lede">Our approach asks which microbes are present in a sample and what their activity can tell us.</p>
      <nav className="journey-actions" aria-label="On this page">
        <a href="#measurements" className="btn btn-secondary">Measurements</a>
        <a href="#publications" className="btn btn-secondary">Publications</a>
        <a href="#meet-microbes" className="btn btn-secondary">Know your microbes</a>
      </nav>
      <section className="journey-section" id="measurements" aria-labelledby="measurements-title">
        <h2 id="measurements-title">Two layers of measurement</h2>
        <div className="editorial-grid">
          <article className="editorial-panel">
            <h3>Which microbes are present</h3>
            <p>Metagenomics reads DNA from many organisms in the same sample. The lab can use those sequences to identify microbes. The sample site matters because different parts of the body are home to different communities.</p>
          </article>
          <article className="editorial-panel">
            <h3>What they make</h3>
            <p>Metabolomics looks at small molecules called metabolites. Where a test includes this measurement, it can give clues about what microbes are producing or changing in the sample.</p>
          </article>
        </div>
      </section>
      <section className="journey-section" aria-labelledby="reports-title">
        <h2 id="reports-title">From sample to report</h2>
        <p>A reviewed report explains what the test found and discusses possible next steps. If you repeat the same test, you can compare it with earlier results to see what has changed.</p>
      </section>
      <section className="journey-section" id="publications" aria-labelledby="publications-title">
        <h2 id="publications-title">Publications</h2>
        <p>Rhythm Biome plans to share findings from groups of participants after review. Individual results are available through your account.</p>
      </section>
      <KnowledgeProvider><MeetMicrobes /></KnowledgeProvider>
    </CatalogShell>
  );
}
