import { HomeContent } from '../components/HomeContent';
import { ComingSoonCards } from '../components/home-b/ComingSoonCards';
import { ScrollFeature } from '../components/home-b/ScrollFeature';
import { PAGE_COPY, publicPage } from '../lib/seo';

export const metadata = publicPage(PAGE_COPY.home);

/**
 * Public homepage · Variant B (Relay 28): the featured scenes open the page,
 * Coming soon cards follow, then Find where to start. Relay 30 removed the
 * brand promise block; the opening feature supplies the H1.
 */
export default function HomePage() {
  return <HomeContent opening={() => <ScrollFeature />} beforeServices={<ComingSoonCards />} promise="none" />;
}
