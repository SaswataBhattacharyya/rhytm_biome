import { redirect } from 'next/navigation';

/** Checkout now lives on the cart page; old links land there. */
export default function Page() {
  redirect('/cart');
}
