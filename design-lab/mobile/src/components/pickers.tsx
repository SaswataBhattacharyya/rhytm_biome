/**
 * Form helpers for the app: a labelled text field, a searchable picker for
 * long lists (countries, states) that opens a full-height sheet, and a row of
 * choice chips.
 */
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, useAppTheme } from '../theme/ThemeProvider';
import { Txt } from './ui';

export function Field({ label, value, onChange, keyboardType, maxLength, editable = true, placeholder, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; keyboardType?: KeyboardTypeOptions; maxLength?: number;
  editable?: boolean; placeholder?: string; autoComplete?: 'name' | 'tel' | 'postal-code' | 'street-address' | 'off';
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 4 }}>
      <Txt variant="label">{label}</Txt>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} keyboardType={keyboardType} maxLength={maxLength}
        editable={editable} placeholder={placeholder} placeholderTextColor={colors.textMuted} autoComplete={autoComplete}
        style={{ minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
          color: colors.text, paddingHorizontal: 12, fontSize: 16, fontFamily: F.regular }} />
    </View>
  );
}

export function SearchPicker({ label, value, options, onChange, placeholder = 'Choose' }: {
  label: string; value: string; options: readonly string[]; onChange: (v: string) => void; placeholder?: string;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return options;
    return [...options.filter((o) => o.toLowerCase().startsWith(t)), ...options.filter((o) => !o.toLowerCase().startsWith(t) && o.toLowerCase().includes(t))];
  }, [options, q]);
  return (
    <View style={{ gap: 4 }}>
      <Txt variant="label">{label}</Txt>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value || 'not chosen'}`} accessibilityHint="Opens a searchable list"
        onPress={() => { setQ(''); setOpen(true); }}
        style={({ pressed }) => ({ minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
          paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: pressed ? 0.85 : 1 })}>
        <Txt tone={value ? 'text' : 'muted'}>{value || placeholder}</Txt>
        <Txt tone="secondary">▾</Txt>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top + 12, paddingBottom: insets.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
            <TextInput autoFocus accessibilityLabel={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`} placeholderTextColor={colors.textMuted}
              value={q} onChangeText={setQ}
              style={{ flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 12, fontSize: 16 }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setOpen(false)} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="bodyStrong">Close</Txt>
            </Pressable>
          </View>
          <FlatList data={shown as string[]} keyExtractor={(o) => o} keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Txt tone="muted" style={{ padding: 16 }}>No matches</Txt>}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="radio" accessibilityState={{ checked: item === value }} onPress={() => { onChange(item); setOpen(false); }}
                style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: item === value ? colors.surfaceRaised : pressed ? colors.surface : 'transparent' })}>
                <Txt variant={item === value ? 'bodyStrong' : 'body'}>{item}</Txt>
              </Pressable>
            )} />
        </View>
      </Modal>
    </View>
  );
}

export function ChoiceChips<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | ''; options: readonly (readonly [T, string])[]; onChange: (v: T | '') => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label">{label}</Txt>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([v, l]) => {
          const on = v === value;
          return (
            <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(on ? '' : v)}
              style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', borderWidth: 1.5,
                borderColor: on ? colors.action : colors.border, backgroundColor: on ? colors.surfaceRaised : 'transparent', opacity: pressed ? 0.85 : 1 })}>
              <Txt variant={on ? 'bodyStrong' : 'body'}>{l}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
