import { AccountPage } from '../../components/AccountPage';
import { OrdersView } from '../../components/orders/OrdersView';

export const metadata = { title: 'Your orders — Rhythm Biome' };

export default function Page() {
  return (
    <AccountPage eyebrow="Your account" title="Your orders" lede="Sandbox orders placed with this account, newest first.">
      <OrdersView />
    </AccountPage>
  );
}
