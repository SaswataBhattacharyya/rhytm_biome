/**
 * Relay 31 · Explore is no longer a tab. Old links resolve to their specific
 * destination: personas / wellness → those lists, marketplace / kits / tests /
 * catalogue / products / combos → the Marketplace tab with that filter,
 * learn → Microbe glossary, and the bare /explore root → the Solutions tab.
 */
import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

function exploreDestination(section: string | undefined): Href {
  switch (section) {
    case 'personas':
    case 'wellness':
      return { pathname: '/discover/[section]', params: { section } };
    case 'marketplace':
      return '/marketplace';
    case 'kits':
    case 'tests':
    case 'catalogue':
      return { pathname: '/marketplace', params: { filter: 'kits' } };
    case 'products':
    case 'combos':
      return { pathname: '/marketplace', params: { filter: section } };
    case 'learn':
      return { pathname: '/help/[topic]', params: { topic: 'microbes' } };
    default:
      return '/solutions';
  }
}

export default function ExploreRedirect() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  return <Redirect href={exploreDestination(section)} />;
}
