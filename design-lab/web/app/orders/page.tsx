import { AccountPage } from '../../components/AccountPage';
import { AccountLayout } from '../../components/account/AccountNav';
import { OrdersView } from '../../components/orders/OrdersView';

export const metadata = { title: 'Your orders — Rhythm Biome' };

export default function Page() {
  return (
    <AccountPage title="Orders & deliveries">
      <AccountLayout lede="Track what’s on the way, see past orders and follow returns.">
        <OrdersView />
      </AccountLayout>
    </AccountPage>
  );
}
