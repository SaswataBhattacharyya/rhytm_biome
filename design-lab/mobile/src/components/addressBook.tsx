/**
 * App address book (same behaviour as the website): one chip per saved
 * address (Home, Work, Other) with + to add another. In the cart the chosen
 * chip is the delivery address. New addresses take the name and mobile
 * number from the profile.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { IN_STATES, type Address, type CheckoutState } from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { hydratePreviewStores, loadProfile } from '../data/previewStores';
import { useAppTheme } from '../theme/ThemeProvider';
import { MicrobeLoading } from './MicrobeLoading';
import { Field, SearchPicker } from './pickers';
import { Banner, Button, Txt } from './ui';

const KINDS = ['Home', 'Work', 'Other'] as const;
type Kind = (typeof KINDS)[number];
const kindOf = (label: string): Kind => (/^home/i.test(label) ? 'Home' : /^(work|office)/i.test(label) ? 'Work' : 'Other');
const oneLine = (a: Address) => [a.line1, a.line2, a.landmark ? `near ${a.landmark}` : '', `${a.city}, ${a.state} ${a.postal_code}`].filter(Boolean).join(', ');

function PlaceIcon({ kind, color }: { kind: Kind; color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {kind === 'Home' ? <><Path d="M4 11.5 12 5l8 6.5" /><Path d="M6 10v9h12v-9" /><Path d="M10 19v-5h4v5" /></> : null}
      {kind === 'Work' ? <><Rect x={3.5} y={7.5} width={17} height={12} rx={2} /><Path d="M9 7.5V5.5h6v2" /><Path d="M3.5 12.5h17" /></> : null}
      {kind === 'Other' ? <><Path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><Circle cx={12} cy={10} r={2.3} /></> : null}
    </Svg>
  );
}

function Pill({ on, label, kind, onPress, disabled, plus, grow }: { on: boolean; label: string; kind?: Kind; onPress: () => void; disabled?: boolean; plus?: boolean; grow?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on, disabled }} accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, flex: grow ? 1 : undefined, minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: plus ? 12 : 14,
        borderRadius: 22, borderWidth: 1.5, borderStyle: plus && !on ? 'dashed' : 'solid', borderColor: on ? colors.action : colors.border,
        backgroundColor: on ? colors.surfaceRaised : 'transparent', opacity: disabled ? 0.5 : pressed ? 0.85 : 1 })}>
      {kind ? <PlaceIcon kind={kind} color={colors.text} /> : null}
      <Txt variant={on ? 'bodyStrong' : 'body'} style={plus ? { fontSize: 20, lineHeight: 22 } : undefined}>{plus ? '+' : label}</Txt>
    </Pressable>
  );
}

export function AddressBook({ st, inCart = false }: { st: CheckoutState; inCart?: boolean }) {
  const { colors } = useAppTheme();
  const { checkout } = useCart();
  const { session } = useDaily();
  const userId = session.userId ?? 'preview';
  const [viewing, setViewing] = useState<string | null>(null);
  useFocusEffect(useCallback(() => { void hydratePreviewStores().then(() => checkout?.loadAddresses()); }, [checkout]));
  const ready = st.addressList === 'ready';
  const list = st.addresses;
  const editor = st.addressEditor;
  const openNew = () => {
    const p = loadProfile(userId);
    const used = new Set(list.map((a) => a.label.toLowerCase()));
    checkout?.openAddressEditor(null, false, {
      label: !used.has('home') ? 'Home' : !used.has('work') ? 'Work' : 'Other',
      recipient_name: p.fullName, phone: p.phone,
      city: p.country === 'India' ? p.city : '', state: p.country === 'India' ? p.state : '',
    });
  };
  useEffect(() => {
    if (!inCart || !ready || editor) return;
    if (!list.length) openNew();
    else if (!st.addressSelected) void checkout?.selectAddress(list[0]);
  }, [inCart, ready, list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [seen, setSeen] = useState(list.length);
  useEffect(() => {
    if (list.length > seen && !inCart) setViewing(list[list.length - 1].id);
    setSeen(list.length);
  }, [list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentId = inCart ? st.addressId : viewing ?? list[0]?.id ?? null;
  const current = list.find((a) => a.id === currentId) ?? null;
  if (st.addressList === 'loading' && !list.length) return <MicrobeLoading>Loading your addresses…</MicrobeLoading>;
  if (st.addressList === 'error') {
    return (
      <Banner tone="danger" title="Couldn’t load your addresses">
        <Button label="Retry" kind="secondary" onPress={() => void checkout?.loadAddresses()} />
      </Banner>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      {list.length || editor ? (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {list.map((a) => (
            <Pill key={a.id} on={!editor && a.id === currentId} label={a.label} kind={kindOf(a.label)} disabled={!!editor}
              onPress={() => (inCart ? void checkout?.selectAddress(a) : setViewing(a.id))} />
          ))}
          {list.length < 10 ? <Pill plus on={!!editor && !editor.original} label="Add a new address" disabled={!!editor} onPress={openNew} /> : null}
        </View>
      ) : null}
      {!editor && current ? (
        <View style={{ gap: 4, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
          <Txt variant="bodyStrong">{current.recipient_name}</Txt>
          <Txt>{oneLine(current)}</Txt>
          <Txt variant="caption" tone="muted">{current.phone}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Button label="Edit" kind="quiet" onPress={() => checkout?.openAddressEditor(current)} />
            <Button label="Remove" kind="quiet" onPress={() => checkout?.openAddressEditor(current, true)} />
          </View>
        </View>
      ) : null}
      {!editor && ready && !list.length && !inCart ? (
        <View style={{ gap: 8 }}>
          <Txt tone="muted">No saved addresses yet. Add one and it’s filled in for you in the cart.</Txt>
          <Button label="+ Add an address" onPress={openNew} />
        </View>
      ) : null}
      {editor ? <AddressForm st={st} /> : null}
    </View>
  );
}

function AddressForm({ st }: { st: CheckoutState }) {
  const { colors } = useAppTheme();
  const { checkout } = useCart();
  const editor = st.addressEditor!;
  const d = editor.draft;
  const sending = st.addressSave === 'sending';
  const locked = sending || st.addressSave === 'unknown' || st.addressSave === 'stale';
  const [showPhone, setShowPhone] = useState(!d.phone);
  const kind = kindOf(d.label);
  type Name = Parameters<NonNullable<typeof checkout>['changeAddressField']>[0];
  const set = (n: Name, v: string) => checkout?.changeAddressField(n, v);
  if (editor.remove) {
    return (
      <View style={{ gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border }}>
        <Txt variant="bodyStrong">Remove {editor.original?.label}?</Txt>
        <Txt>{editor.original ? oneLine(editor.original) : ''}</Txt>
        {st.addressMessage ? <Txt tone="danger">{st.addressMessage}</Txt> : null}
        <Button label="Remove address" loading={sending} onPress={() => void checkout?.saveAddress()} />
        <Button label="Cancel" kind="secondary" disabled={sending} onPress={() => checkout?.closeAddressEditor()} />
      </View>
    );
  }
  return (
    <View style={{ gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <Txt variant="title" accessibilityRole="header">{editor.original ? `Edit ${editor.original.label}` : 'New address'}</Txt>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6 }}>
        {KINDS.map((k) => <Pill key={k} grow on={kind === k} label={k} kind={k} disabled={locked} onPress={() => set('label', k)} />)}
      </View>
      {kind === 'Other' ? <Field label="Name this address (optional)" value={d.label === 'Other' ? '' : d.label} onChange={(v) => set('label', v || 'Other')} maxLength={40} editable={!locked} placeholder="e.g. Parents’ home" /> : null}
      <Field label="Full name" value={d.recipient_name} onChange={(v) => set('recipient_name', v)} maxLength={100} editable={!locked} autoComplete="name" />
      {showPhone ? (
        <Field label="Mobile number" value={d.phone} onChange={(v) => set('phone', v)} keyboardType="phone-pad" maxLength={18} editable={!locked} autoComplete="tel" />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Txt tone="secondary">Mobile: {d.phone}</Txt>
          <Button label="Change" kind="quiet" onPress={() => setShowPhone(true)} />
        </View>
      )}
      <Field label="House / flat, building, street" value={d.line1} onChange={(v) => set('line1', v)} maxLength={160} editable={!locked} autoComplete="street-address" />
      <Field label="Area / locality (optional)" value={d.line2 ?? ''} onChange={(v) => set('line2', v)} maxLength={160} editable={!locked} />
      <Field label="Landmark (optional)" value={d.landmark ?? ''} onChange={(v) => set('landmark', v)} maxLength={120} editable={!locked} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="City" value={d.city} onChange={(v) => set('city', v)} maxLength={80} editable={!locked} /></View>
        <View style={{ flex: 1 }}><Field label="PIN code" value={d.postal_code} onChange={(v) => set('postal_code', v)} keyboardType="number-pad" maxLength={6} editable={!locked} autoComplete="postal-code" /></View>
      </View>
      <SearchPicker label="State" value={d.state} options={IN_STATES} onChange={(v) => set('state', v)} placeholder="Choose a state" />
      {st.addressMessage ? <Txt tone="danger" accessibilityLiveRegion="polite">{st.addressMessage}</Txt> : null}
      <Button label={st.addressSave === 'unknown' ? 'Retry' : 'Save address'} loading={sending} disabled={st.addressSave === 'stale' || st.addressList === 'loading'} onPress={() => void checkout?.saveAddress()} />
      <Button label={st.addressSave === 'unknown' || st.addressSave === 'stale' ? 'Close' : 'Cancel'} kind="secondary" disabled={sending} onPress={() => checkout?.closeAddressEditor()} />
    </View>
  );
}
