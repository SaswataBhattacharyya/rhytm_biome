/**
 * Profile (same as the website's Account → Profile): avatar, personal
 * details with searchable country and state, saved addresses as Home / Work /
 * Other chips with + to add, check-in timezone, consent and sign-out.
 * Guests are sent to sign in and return here.
 */
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AVATAR_PRESETS, COUNTRY_NAMES, IN_STATES } from '@rb-lab/shared';
import { AddressBook } from '../src/components/addressBook';
import { PresetArt, UserAvatar } from '../src/components/avatar';
import { ChoiceChips, Field, SearchPicker } from '../src/components/pickers';
import { Banner, Button, Card, Screen, Txt } from '../src/components/ui';
import { useCart } from '../src/data/CartProvider';
import { useDaily } from '../src/data/DailyProvider';
import { loadProfile, saveProfile, useProfile, type ProfileDetails } from '../src/data/previewStores';
import { useAppTheme } from '../src/theme/ThemeProvider';

const GENDERS = [['female', 'Female'], ['male', 'Male'], ['non-binary', 'Non-binary'], ['prefer-not', 'Prefer not to say']] as const;

export default function Profile() {
  const daily = useDaily();
  const { colors } = useAppTheme();
  const { checkoutState } = useCart();
  const { session, meta, queue, backend } = daily;
  const userId = session.status === 'signedIn' ? session.userId : null;
  const stored = useProfile(userId);
  const [draft, setDraft] = useState<ProfileDetails>(stored);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const pickPhoto = async () => {
    if (!userId) return;
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.35, base64: true });
      const asset = r.canceled ? null : r.assets[0];
      if (!asset?.base64) return;
      saveProfile(userId, { ...loadProfile(userId), photo: `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}` });
      setNote('Photo saved.');
    } catch {
      setNote('That photo couldn’t be used. Try another one.');
    }
  };
  useEffect(() => { if (userId) setDraft(loadProfile(userId)); }, [userId, stored.fullName, stored.phone, stored.state]); // eslint-disable-line react-hooks/exhaustive-deps
  if (session.status !== 'signedIn' || !userId) {
    return (
      <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
        <Card>
          <Txt>Sign in to see your profile.</Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/profile' } })} />
        </Card>
      </Screen>
    );
  }
  const set = <K extends keyof ProfileDetails>(k: K, v: ProfileDetails[K]) => { setSaved(false); setDraft((d) => ({ ...d, [k]: v })); };
  const india = draft.country === 'India';
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <UserAvatar size={72} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title" accessibilityRole="header">Profile picture</Txt>
            <Txt variant="caption" tone="muted">Shown at the top of the app when you’re signed in.</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <Button label="Upload a photo" kind="secondary" onPress={() => void pickPhoto()} />
              {stored.photo || stored.avatar ? <Button label="Remove" kind="quiet" onPress={() => { saveProfile(userId, { ...loadProfile(userId), photo: null, avatar: null }); setNote('Picture removed.'); }} /> : null}
            </View>
          </View>
        </View>
        <Txt variant="label" tone="secondary">Or choose an avatar</Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {AVATAR_PRESETS.map((p) => {
            const on = !stored.photo && stored.avatar === p.id;
            return (
              <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p.label}
                onPress={() => { saveProfile(userId, { ...loadProfile(userId), photo: null, avatar: p.id }); setNote(`${p.label} chosen.`); }}
                style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: on ? 3 : 0, borderColor: colors.action }}>
                <PresetArt id={p.id} size={56} />
              </Pressable>
            );
          })}
        </ScrollView>
        {note ? <Txt variant="caption" tone="success" accessibilityLiveRegion="polite">{note}</Txt> : null}
      </Card>
      <Card>
        <Txt variant="title" accessibilityRole="header">Personal details</Txt>
        <Field label="Full name" value={draft.fullName} onChange={(v) => set('fullName', v)} maxLength={100} autoComplete="name" />
        <Field label="Mobile number" value={draft.phone} onChange={(v) => set('phone', v)} keyboardType="phone-pad" maxLength={18} autoComplete="tel" />
        <Field label="Date of birth" value={draft.dob} onChange={(v) => set('dob', v)} maxLength={10} placeholder="YYYY-MM-DD" />
        <ChoiceChips label="Gender" value={draft.gender} options={GENDERS} onChange={(v) => set('gender', v)} />
        <SearchPicker label="Country" value={draft.country} options={COUNTRY_NAMES} onChange={(v) => { set('country', v); if (v !== 'India') set('state', ''); }} />
        {india ? (
          <SearchPicker label="State" value={draft.state} options={IN_STATES} onChange={(v) => set('state', v)} placeholder="Choose a state" />
        ) : (
          <Field label="State / region" value={draft.state} onChange={(v) => set('state', v)} maxLength={80} />
        )}
        <Field label="City" value={draft.city} onChange={(v) => set('city', v)} maxLength={80} />
        <Button label="Save details" onPress={() => { saveProfile(userId, { ...draft, avatar: loadProfile(userId).avatar, photo: loadProfile(userId).photo }); setSaved(true); }} />
        {saved ? <Txt tone="success" accessibilityLiveRegion="polite">Saved. New addresses use this name and number.</Txt> : null}
      </Card>
      <Card>
        <Txt variant="title" accessibilityRole="header">Saved addresses</Txt>
        {checkoutState ? <AddressBook st={checkoutState} /> : <Txt tone="muted">Addresses aren’t available right now.</Txt>}
      </Card>
      <Card>
        <Txt variant="title" accessibilityRole="header">Check-ins and privacy</Txt>
        <Txt>{meta.timezone ? `Your check-ins use ${meta.timezone}.` : 'Your profile timezone hasn’t loaded yet.'}</Txt>
        <Txt>{meta.consent === 'granted' ? 'Daily logging is on.' : 'Daily logging is off. Turn it on in Log.'}</Txt>
        <Txt variant="caption" tone="muted">Reports are shown only to the account that ordered the kit. {backend.mode === 'connected' ? '' : 'This is a preview account.'}</Txt>
      </Card>
      {queue.length ? <Banner tone="warning" title="Check-ins waiting to sync" body="Signing out removes check-ins that haven’t synced from this phone." /> : null}
      <Button label="Sign out" kind="secondary" loading={busy} onPress={async () => {
        setBusy(true);
        try { await daily.signOut(); router.replace('/'); } finally { setBusy(false); }
      }} />
    </Screen>
  );
}
