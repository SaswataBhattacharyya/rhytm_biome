/** Checkout now lives in the cart; old links land there. */
import { Redirect } from 'expo-router';

export default function CheckoutScreen() {
  return <Redirect href="/cart" />;
}
