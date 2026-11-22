/**
 * Sandbox checkout review (Relay 10): sample delivery address and PIN check,
 * the server-priced quote with expiry and refresh. Stops at review; order
 * creation and payment are the next slice. Back returns to the cart.
 */
import { CheckoutContent } from '../src/components/checkout';
import { Screen } from '../src/components/ui';

export default function CheckoutScreen() {
  return (
    <Screen header={false} contentStyle={{ paddingTop: 16 }}>
      <CheckoutContent />
    </Screen>
  );
}
