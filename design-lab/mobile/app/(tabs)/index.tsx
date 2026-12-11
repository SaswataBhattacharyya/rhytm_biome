import { MicrobeLoading } from '../../src/components/MicrobeLoading';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { HOME_FIXTURES, HOME_STATES, type HomeState } from '@rb-lab/shared';
import { Icon } from '../../src/components/art';
import { HelpRow, HowItWorksStrip, KitFinderCard, MoodRow } from '../../src/components/home';
import { PopularKitsRow } from '../../src/components/marketplace';
import { SolutionIconRow, SolutionsCarousel, UpdateCards } from '../../src/components/solutions';
import { HOME_STORIES } from '../../src/data/featured';
import { Banner, Button, Card, Screen, StateSwitcher, Txt } from '../../src/components/ui';
import { useDaily } from '../../src/data/DailyProvider';
import { useAppTheme } from '../../src/theme/ThemeProvider';
import type { ScrollViewRef } from '../../src/types/refs';

const isHomeState = (v: unknown): v is HomeState => HOME_STATES.some((st) => st.id === v);

export default function HomeScreen() {
  const { reviewer } = useAppTheme();
  const params = useLocalSearchParams<{ state?: string }>();
  // Reviewer fixture states stay reachable (Reviewer tools link or ?state=);
  // ordinary Home is the customer Home for everyone else.
  return reviewer && isHomeState(params.state) ? <ReviewerHome /> : <CustomerHome />;
}

/**
 * Home, the launch tab (relay/APP_STRUCTURE_PLAN.md). One job: greet, guide
 * and show what to do next. Every journey is listed once, on Solutions.
 *
 * Guest:    solution icons → story carousel (five stories, owner order) →
 *           How are you feeling today? → kit finder → How it works →
 *           Popular kits → Help → Sign in.
 * Customer: next-step card (one verified update) → How are you feeling
 *           today? → icons → carousel → kit finder → How it works →
 *           Popular kits → Help.
 *
 * `?tab=marketplace` (Relay 30 links) still opens the Shop tab.
 */
function CustomerHome() {
  const { reviewer } = useAppTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { ready, session } = useDaily();
  const signedIn = session.status === 'signedIn';
  const scroll = useRef<ScrollViewRef>(null);
  const [y, setY] = useState(0);
  const carouselVisible = y < 900;
  if (params.tab === 'marketplace') return <Redirect href="/marketplace" />;
  return (
    <Screen menu contentStyle={s.screen} scrollRef={scroll} onScroll={setY}>
      {signedIn ? (
        <>
          <UpdateCards limit={1} />
          <MoodRow />
        </>
      ) : null}
      <SolutionIconRow showAll />
      <SolutionsCarousel visible={carouselVisible} scenes={HOME_STORIES} from="home" />
      {signedIn ? null : <MoodRow />}
      <KitFinderCard />
      <HowItWorksStrip />
      <View style={{ gap: 10 }}>
        <Txt variant="title" accessibilityRole="header" style={s.sectionTitle}>Popular kits</Txt>
        <PopularKitsRow />
      </View>
      <HelpRow />
      {ready && !signedIn ? <Button label="Sign in" kind="quiet" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/' } })} /> : null}
      {reviewer ? (
        <Button label="Reviewer · fixture Home states" kind="quiet"
          onPress={() => router.setParams({ state: 'pendingAction' })} />
      ) : null}
    </Screen>
  );
}

function ReviewerHome() {
  const params = useLocalSearchParams<{ state?: string }>();
  const [state, setState] = useState<HomeState>(isHomeState(params.state) ? params.state : 'pendingAction');
  const [note, setNote] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isHomeState(params.state)) setState(params.state);
  }, [params.state]);

  useEffect(() => {
    if (retryTimer.current) clearTimeout(retryTimer.current);
    setRetrying(false);
    setNote(null);
    setRecovered(false);
  }, [state]);

  useEffect(
    () => () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    },
    [],
  );

  const retry = () => {
    setRetrying(true);
    retryTimer.current = setTimeout(() => {
      setRetrying(false);
      setRecovered(true);
    }, 900);
  };

  return (
    <Screen contentStyle={s.screen}>
      <Button label="Back to customer Home" kind="quiet" onPress={() => router.replace('/')} />
      <StateSwitcher states={HOME_STATES} value={state} onChange={setState} />
      {state === 'loading' ? (
        <LoadingHome />
      ) : (
        <HomeBody state={state} note={note} setNote={setNote} retry={retry} retrying={retrying} recovered={recovered} />
      )}
    </Screen>
  );
}

function LoadingHome() {
  return (
    <MicrobeLoading size="large">Loading your home screen…</MicrobeLoading>
  );
}

function HomeBody({
  state,
  note,
  setNote,
  retry,
  retrying,
  recovered,
}: {
  state: Exclude<HomeState, 'loading'>;
  note: string | null;
  setNote: (v: string | null) => void;
  retry: () => void;
  retrying: boolean;
  recovered: boolean;
}) {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const stackShortcuts = width < 320 || fontScale > 1.25;
  const fx = HOME_FIXTURES[state];
  const next = fx.nextAction;
  const mainIsCheckIn = next?.cta === 'Start check-in';
  // Relay 30: the fixture's “Explore tests” shortcut opens the shared Marketplace.
  const ctaLabel = next?.cta === 'Explore tests' ? 'Shop' : next?.cta;
  const onPrimary = () => {
    if (!next) return;
    if (mainIsCheckIn) router.push('/log');
    else if (next.cta === 'Explore tests') router.navigate({ pathname: '/marketplace', params: { filter: 'kits' } });
    else setNote(next.demoNote);
  };
  const activeTest = fx.activeTest === 'error' && recovered ? HOME_FIXTURES.pendingAction.activeTest : fx.activeTest;
  const logged = fx.week ? fx.week.filter((d) => d.coverage !== 'missing').length : 0;

  return (
    <>
      <View style={s.greeting}>
        <Txt variant="title" accessibilityRole="header" style={s.greetingTitle}>
          Hello, {fx.greetingName}
        </Txt>
      </View>

      {next ? (
        <Card style={s.primaryCard}>
          <View style={s.copy}>
            <Txt variant="heading" style={s.cardTitle}>{next.title}</Txt>
            <Txt variant="caption" tone="muted">{next.body}</Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            onPress={onPrimary}
            style={({ pressed }) => [
              s.primaryAction,
              { backgroundColor: colors.action },
              pressed && s.pressed,
            ]}
          >
            <Txt variant="bodyStrong" tone="onAction" style={s.shortcutTitle}>{ctaLabel}</Txt>
            <Chevron onAction />
          </Pressable>
          {note ? <Banner title="Preview only" body={note} /> : null}
          {activeTest && activeTest !== 'error' ? (
            <View style={[s.testStatus, { borderColor: colors.border }]}>
              <View style={[s.testDot, { backgroundColor: colors.warning }]} />
              <View style={s.copy}>
                <Txt variant="label" style={s.shortcutTitle}>{activeTest.title}</Txt>
                <Txt variant="caption" tone="muted">{activeTest.status}</Txt>
              </View>
            </View>
          ) : null}
        </Card>
      ) : null}

      {activeTest === 'error' ? (
        <Banner tone="danger" title="Your test status couldn't load" body="Simulated failure. The rest of Home still works.">
          <Button label="Retry" kind="secondary" onPress={retry} loading={retrying} style={s.retry} />
        </Banner>
      ) : null}

      <View style={[s.shortcuts, stackShortcuts && s.shortcutsStacked]}>
        {!mainIsCheckIn ? (
          <HomeShortcut
            stacked={stackShortcuts}
            title="Check in"
            detail="Mood & routine"
            icon={<Icon name="log" color={colors.textSecondary} size={20} />}
            onPress={() => router.push('/log')}
          />
        ) : null}

        {fx.week ? (
          <HomeShortcut
            stacked={stackShortcuts}
            title="Progress"
            detail={`${logged} of 7 days logged`}
            icon={<Icon name="progress" color={colors.textSecondary} size={20} />}
            onPress={() => router.push('/progress')}
          />
        ) : (
          <HomeShortcut
            stacked={stackShortcuts}
            title="Sample report"
            detail="Preview a report"
            icon={<Icon name="reports" color={colors.textSecondary} size={20} />}
            onPress={() => router.push({ pathname: '/reports', params: { state: 'syntheticLayout' } })}
          />
        )}
      </View>

    </>
  );
}

function HomeShortcut({ title, detail, icon, onPress, stacked }: {
  title: string;
  detail: string;
  icon: ReactNode;
  onPress: () => void;
  stacked: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [s.shortcut, !stacked && s.shortcutColumn, { borderColor: colors.border }, pressed && s.pressed]}
    >
      <View style={s.shortcutHeading}>
        {icon}
        <Txt variant="bodyStrong" style={s.shortcutTitle}>{title}</Txt>
      </View>
      <Txt variant="caption" tone="muted">{detail}</Txt>
    </Pressable>
  );
}

function Chevron({ onAction = false }: { onAction?: boolean }) {
  return (
    <Txt variant="heading" tone={onAction ? 'onAction' : 'muted'} accessible={false} importantForAccessibility="no">
      ›
    </Txt>
  );
}

const s = StyleSheet.create({
  screen: { gap: 18 },
  sectionTitle: { fontSize: 20, lineHeight: 26 },
  greeting: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greetingTitle: { flex: 1, includeFontPadding: false },
  primaryCard: { padding: 14, gap: 8 },
  copy: { flexShrink: 1, gap: 2 },
  cardTitle: { includeFontPadding: false },
  primaryAction: { alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 12, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  pressed: { opacity: 0.78 },
  testStatus: { borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 8, paddingTop: 8 },
  testDot: { width: 6, height: 6, marginTop: 7, borderRadius: 3 },
  retry: { alignSelf: 'flex-start', minHeight: 48, marginTop: 6 },
  shortcuts: { flexDirection: 'row', gap: 8 },
  shortcutsStacked: { flexDirection: 'column' },
  shortcut: { minHeight: 62, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, justifyContent: 'center', gap: 2 },
  shortcutColumn: { flex: 1 },
  shortcutHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shortcutTitle: { flexShrink: 1, fontSize: 15, lineHeight: 20, includeFontPadding: false },
});
