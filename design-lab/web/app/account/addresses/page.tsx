import { redirect } from 'next/navigation';

/** Addresses now live in Profile; old links open that section. */
export default function Page() {
  redirect('/account/profile#addresses');
}
