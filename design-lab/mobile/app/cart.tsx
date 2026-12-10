/**
 * Cart and checkout on one screen (same as the website): delivery address,
 * items, discount code, total incl. GST, terms and Pay. Opened from the
 * header cart button and "View cart"; Android Back returns to where you were.
 */
import { CheckoutContent } from '../src/components/checkout';
import { Screen } from '../src/components/ui';

export default function CartScreen() {
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <CheckoutContent />
    </Screen>
  );
}
