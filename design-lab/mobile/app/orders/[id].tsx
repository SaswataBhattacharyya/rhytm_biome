/**
 * Sandbox order detail and confirmation (Relay 11). `placed=1` marks the
 * visit straight after Place sandbox order; the same screen reopens any
 * order of this account.
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { OrderDetailContent } from '../../src/components/orders';
import { Button, Screen } from '../../src/components/ui';

export default function OrderScreen() {
  const { id, placed, from } = useLocalSearchParams<{ id: string; placed?: string; from?: string }>();
  const isPlaced = placed === '1';
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <Stack.Screen options={{ title: isPlaced ? 'Sandbox order placed' : 'Order details' }} />
      <OrderDetailContent id={String(id ?? '')} placed={isPlaced} fromTests={from === 'tests'} />
      <Button label={from === 'tests' ? 'Back to Your tests' : 'Back to Your orders'} kind="quiet"
        onPress={() => router.dismissTo(from === 'tests' ? '/account-tests' : '/orders')} />
    </Screen>
  );
}
