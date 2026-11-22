/**
 * Sandbox order detail and confirmation (Relay 11). `placed=1` marks the
 * visit straight after Place sandbox order; the same screen reopens any
 * order of this account.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { OrderDetailContent } from '../../src/components/orders';
import { Screen } from '../../src/components/ui';

export default function OrderScreen() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const isPlaced = placed === '1';
  return (
    <Screen header={false} contentStyle={{ paddingTop: 16 }}>
      <Stack.Screen options={{ title: isPlaced ? 'Sandbox order placed' : 'Order details' }} />
      <OrderDetailContent id={String(id ?? '')} placed={isPlaced} />
    </Screen>
  );
}
