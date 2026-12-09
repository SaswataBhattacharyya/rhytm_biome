/** Account tab (Relay 31). Old `/account` links open here. */
import { AccountContent } from '../../src/components/account';
import { Screen, Txt } from '../../src/components/ui';

export default function AccountScreen() {
  return (
    <Screen menu cart={false} contentStyle={{ gap: 14 }}>
      <Txt variant="display" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30 }}>Account</Txt>
      <AccountContent />
    </Screen>
  );
}
