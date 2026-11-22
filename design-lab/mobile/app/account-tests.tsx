/**
 * Your tests (Relay 12): a registered account section with no test-journey
 * service yet. Says so plainly and links back to Account and to Your orders.
 * A cold link's Android Back opens Account.
 */
import { router } from 'expo-router';
import { Banner, Button, Screen, Txt } from '../src/components/ui';

export default function AccountTestsScreen() {
  return (
    <Screen header={false} contentStyle={{ paddingTop: 16 }}>
      <Txt tone="muted">After you order a kit, each test’s steps will appear here: questionnaire, collection, return and report.</Txt>
      <Banner title="Not connected yet" body="The test journey arrives in a later step. Your sandbox orders are already in Your orders." />
      <Button label="Back to Account" onPress={() => router.dismissTo('/account')} />
      <Button label="Your orders" kind="secondary" onPress={() => router.push('/orders')} />
    </Screen>
  );
}
