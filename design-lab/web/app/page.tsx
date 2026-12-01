import { HomeContent } from '../components/HomeContent';
import { PAGE_COPY, publicPage } from '../lib/seo';

export const metadata = publicPage(PAGE_COPY.home);

/** Public homepage specimen. The microscope island is client-only and lazy. */
export default function HomePage() {
  return <HomeContent />;
}
