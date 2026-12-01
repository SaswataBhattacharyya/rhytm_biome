import { useLocalSearchParams } from 'expo-router';
import { motionTest } from '@rb-lab/shared';
import { TestMotion } from '../src/components/TestMotion';
import { Screen, Button, Txt } from '../src/components/ui';
import { useCatalog } from '../src/data/CatalogProvider';
import { backOrReplace } from '../src/navigation/back';
import { useAppTheme } from '../src/theme/ThemeProvider';

export default function AccountTestPreview() {
  const { family } = useLocalSearchParams<{ family?: string }>();
  const { reviewer } = useAppTheme();
  const { publishedMode } = useCatalog();
  const artwork = reviewer && publishedMode === 'fixture' ? motionTest(family) : undefined;
  const back = () => backOrReplace('/account-tests');
  return <TestMotion family={artwork ? family : undefined} renderPage={(tile) => (
    <Screen>
      <Txt accessibilityRole="header" variant="title">{artwork ? `${artwork.name} test` : 'Test unavailable'}</Txt>
      {tile}
      <Txt>{artwork ? 'Synthetic test for reviewing motion.' : 'Open Your tests to continue.'}</Txt>
      <Button label="Back to Your tests" onPress={back} />
    </Screen>
  )} />;
}
