import { ComingSoonPage } from '../../../components/ComingSoonPage';
import { PRIVATE_METADATA } from '../../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'Baby Health' };

export default function Page() {
  return <ComingSoonPage kind="babies" title="Baby Health" />;
}
