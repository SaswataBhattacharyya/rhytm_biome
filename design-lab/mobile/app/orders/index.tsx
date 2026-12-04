/**
 * Your orders (Relay 11): this account's sandbox orders, newest first, with
 * Show more. Reached from Settings → Account and from an order confirmation.
 */
import { OrdersContent } from '../../src/components/orders';
import { Screen } from '../../src/components/ui';

export default function OrdersScreen() {
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <OrdersContent />
    </Screen>
  );
}
