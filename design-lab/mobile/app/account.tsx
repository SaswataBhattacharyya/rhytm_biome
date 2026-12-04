/** Account (Dashboard), opened from the header avatar (Relay 12). Android Back returns; a cold link falls back to Home. */
import { AccountContent } from '../src/components/account';
import { Screen } from '../src/components/ui';

export default function AccountScreen() {
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <AccountContent />
    </Screen>
  );
}
