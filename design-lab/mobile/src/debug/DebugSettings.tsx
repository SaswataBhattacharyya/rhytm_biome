/** Settings → Reviewer tools → Debug logging. Only bundled in debug builds. */
import { View } from 'react-native';
import { DEBUG_AREAS, type DebugSetting } from '@rb-lab/shared/src/debug/logger';
import { Chip, Txt } from '../components/ui';
import { useDebugSettings } from './setup';

const LEVELS: { id: DebugSetting; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'error', label: 'Errors' },
  { id: 'info', label: 'Info' },
  { id: 'debug', label: 'Everything' },
];

export function DebugSettings() {
  const { level, mutedAreas, update, collector } = useDebugSettings();
  return (
    <View style={{ gap: 8 }}>
      <Txt variant="label">Debug logging</Txt>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {LEVELS.map((l) => (
          <Chip key={l.id} label={l.label} selected={level === l.id} onPress={() => update({ level: l.id, mutedAreas })} />
        ))}
      </View>
      {level !== 'off' && (
        <>
          <Txt variant="caption" tone="muted">Areas (tap to mute or unmute)</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DEBUG_AREAS.map((a) => {
              const on = !mutedAreas.includes(a);
              return (
                <Chip key={a} label={a} selected={on} accessibilityRole="checkbox"
                  onPress={() => update({ level, mutedAreas: on ? [...mutedAreas, a] : mutedAreas.filter((x) => x !== a) })} />
              );
            })}
          </View>
        </>
      )}
      <Txt variant="caption" tone="muted">
        Debug builds only; store builds contain no debug code. Personal data is removed before anything is logged. Live feed: {collector}
      </Txt>
    </View>
  );
}
