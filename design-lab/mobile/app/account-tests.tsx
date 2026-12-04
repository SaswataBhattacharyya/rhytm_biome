import { router } from 'expo-router';
import { motionTest, motionTests } from '@rb-lab/shared';
import { useAppTheme } from '../src/theme/ThemeProvider';
import { useCatalog } from '../src/data/CatalogProvider';
import { OrdersContent } from '../src/components/orders';
import { Button, Card, Screen, Txt } from '../src/components/ui';

export default function AccountTestsScreen() {
  const { reviewer } = useAppTheme();
  const { publishedMode } = useCatalog();
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <OrdersContent kitsOnly />
      {reviewer && publishedMode === 'fixture' && (
        <Card>
          <Txt variant="heading" accessibilityRole="header">Test animation previews</Txt>
          {Object.keys(motionTests).map((family) => {
            const test = motionTest(family);
            return test && (
              <Button key={family} kind="quiet" label={`${test.name} test`}
                onPress={() => router.push({ pathname: '/account-test-preview', params: { family } })} />
            );
          })}
        </Card>
      )}
      <Button label="Back to Account" kind="quiet" onPress={() => router.dismissTo('/account')} />
    </Screen>
  );
}
