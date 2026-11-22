/**
 * Cart (Relay 09): one line per kit or selected size, quantity, remove,
 * estimated totals; stops at review. Opened from the header cart button and
 * from "View cart" after an add. Android Back returns to where you were.
 */
import { CartContent } from '../src/components/cart';
import { Screen } from '../src/components/ui';

export default function CartScreen() {
  return (
    <Screen header={false} contentStyle={{ paddingTop: 16 }}>
      <CartContent />
    </Screen>
  );
}
