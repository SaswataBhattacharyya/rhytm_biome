/**
 * Kit finder (relay/APP_STRUCTURE_PLAN.md · phase 2). A full-screen flow
 * outside the tabs: intro → one question per screen with a progress bar →
 * (safety screen when needed) → result. Single-choice answers move on when
 * tapped; multi-choice answers use Next. Back goes to the previous question
 * (header, footer and Android Back); Close leaves the flow.
 *
 * Questions, rules and results come from the versioned definition
 * (shared kitFinder.ts; bundled placeholder, replaced by `GET /v1/kit-finder`
 * when the backend publishes one). Answers live only in this screen's state:
 * nothing is stored or sent. Saving a result to an account is phase 3.
 */
import { router, useFocusEffect, useNavigation, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  findJourney, kitFinderExit, possibleKitFinderQuestionCount, scoreKitFinder, visibleKitFinderQuestions,
  type KitFinderQuestion, type KitFinderResult, type KitFinderTarget,
} from '@rb-lab/shared';
import { dlog } from '@rb-lab/shared/src/debug/logger';
import { Chevron, journeyHref } from '../src/components/FeaturedBanner';
import { Doodle } from '../src/components/kitDoodles';
import { Banner, Button, Txt, mix } from '../src/components/ui';
import { useCatalogRead } from '../src/data/CatalogProvider';
import { COMING_SOON, JOURNEY_ART } from '../src/data/featured';
import { useKitFinderDefinition } from '../src/data/kitFinder';
import { useAppTheme } from '../src/theme/ThemeProvider';
import type { ScrollViewRef } from '../src/types/refs';

type Stage = { kind: 'intro' } | { kind: 'question'; index: number } | { kind: 'safety' } | { kind: 'result' };

export default function KitFinderScreen() {
  const { def } = useKitFinderDefinition();
  const { colors, motionOff } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const [lastPick, setLastPick] = useState<{ q: string; o: string } | null>(null);
  // Questions slide in: from the right going forward, from the left going back.
  const slide = useRef(new Animated.Value(0)).current;
  const order = (x: Stage) => (x.kind === 'intro' ? -1 : x.kind === 'question' ? x.index : x.kind === 'safety' ? 900 : 1000);
  const prevStage = useRef<Stage>({ kind: 'intro' });
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [stage, setStage] = useState<Stage>({ kind: 'intro' });
  const scroll = useRef<ScrollViewRef>(null);

  const questions = useMemo(() => visibleKitFinderQuestions(def, answers), [def, answers]);
  const result = useMemo(() => (stage.kind === 'safety' || stage.kind === 'result' ? scoreKitFinder(def, answers) : null), [def, answers, stage.kind]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    const dir = order(stage) >= order(prevStage.current) ? 1 : -1;
    prevStage.current = stage;
    if (motionOff) return;
    slide.setValue(dir * screenW * 0.6);
    Animated.spring(slide, { toValue: 0, friction: 9, tension: 70, useNativeDriver: true }).start();
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);

  /** Move past question `index` given these answers. */
  const advance = useCallback((index: number, next: Record<string, string[]>) => {
    if (kitFinderExit(def, next)) { setStage({ kind: 'result' }); return; }
    const shown = visibleKitFinderQuestions(def, next);
    if (index + 1 < shown.length) { setStage({ kind: 'question', index: index + 1 }); return; }
    const r = scoreKitFinder(def, next);
    setStage({ kind: r.safetyFlag ? 'safety' : 'result' });
  }, [def]);

  const back = useCallback(() => {
    if (stage.kind === 'intro') { close(); return; }
    if (stage.kind === 'question') { setStage(stage.index === 0 ? { kind: 'intro' } : { kind: 'question', index: stage.index - 1 }); return; }
    if (kitFinderExit(def, answers)) { setStage({ kind: 'question', index: 0 }); return; }
    setStage({ kind: 'question', index: Math.max(0, questions.length - 1) });
  }, [stage, close, def, answers, questions.length]);

  // Every kind of Back (Android Back, the iPhone edge swipe, the header arrow)
  // steps back one question. Only on the intro does Back
  // leave. Deliberate exits (replace/navigate, e.g. "Keep browsing") go through.
  const navigation = useNavigation();
  usePreventRemove(stage.kind !== 'intro', ({ data }) => {
    if (data.action.type === 'GO_BACK' || data.action.type === 'POP') back();
    else navigation.dispatch(data.action);
  });
  // Android Back is handled here first, so it also works when the kit finder
  // was opened by a direct link with no screen underneath (intro → Home).
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [back]));

  useEffect(() => {
    if (stage.kind === 'question' && questions[stage.index]) {
      dlog.debug('kit-finder', 'question-shown', { questionId: questions[stage.index].id, index: stage.index });
    } else if (stage.kind === 'result' && result) {
      dlog.info('kit-finder', 'result', { targetId: result.best.id, type: result.best.type, alternativeId: result.alternative?.id, version: result.version });
    } else {
      dlog.info('kit-finder', stage.kind);
    }
  }, [stage, questions, result]);

  const retake = () => { setAnswers({}); setStage({ kind: 'question', index: 0 }); };

  const q = stage.kind === 'question' ? questions[stage.index] : undefined;
  const total = Math.max(questions.length, possibleKitFinderQuestionCount(def, answers));
  const step = stage.kind === 'question' ? stage.index + 1 : total;

  const choose = (question: KitFinderQuestion, optionId: string) => {
    const option = question.options.find((o) => o.id === optionId)!;
    const prev = answers[question.id] ?? [];
    let picked: string[];
    if (question.type === 'single') picked = [optionId];
    else if (prev.includes(optionId)) picked = prev.filter((x) => x !== optionId);
    else if (option.exclusive) picked = [optionId];
    else {
      const rest = prev.filter((x) => !question.options.find((o) => o.id === x)?.exclusive);
      picked = question.max && rest.length >= question.max ? [...rest.slice(1), optionId] : [...rest, optionId];
    }
    const next = { ...answers, [question.id]: picked };
    setAnswers(next);
    if (picked.includes(optionId)) setLastPick({ q: question.id, o: optionId });
    dlog.info('kit-finder', 'answered', { questionId: question.id, answerIds: picked });
    if (question.type === 'single' && stage.kind === 'question') setTimeout(() => advance(stage.index, next), motionOff ? 160 : 700);
  };

  const title = stage.kind === 'result' ? 'Your suggestion' : 'Kit finder';
  const footer =
    stage.kind === 'intro' ? (
      <Button label="Start" onPress={() => setStage({ kind: 'question', index: 0 })} />
    ) : q ? (
      <View style={st.footerRow}>
        <Button label="Back" kind="secondary" onPress={back} style={{ flex: 1 }} />
        {q.type === 'multi' ? (
          <Button label="Next" onPress={() => stage.kind === 'question' && advance(stage.index, answers)}
            disabled={!(answers[q.id]?.length)} style={{ flex: 1 }} />
        ) : null}
      </View>
    ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={[st.header, { paddingTop: insets.top + 4, backgroundColor: colors.canvas, borderBottomColor: colors.border }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={stage.kind === 'intro' ? 'Close kit finder' : 'Back'} onPress={back} hitSlop={8} style={st.headBtn}>
          <Chevron dir="left" color={colors.text} size={20} />
        </Pressable>
        <Txt variant="bodyStrong" accessibilityRole="header" style={{ flex: 1, fontSize: 16 }}>{title}</Txt>
        {stage.kind === 'result' ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Retake the kit finder" onPress={retake} hitSlop={8} style={st.headText}>
            <Txt variant="label" tone="secondary">Retake</Txt>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Close kit finder" onPress={close} hitSlop={8} style={st.headBtn} testID="kit-finder-close">
          <Svg width={18} height={18} viewBox="0 0 18 18"><Path d="M4 4l10 10M14 4 4 14" stroke={colors.text} strokeWidth={2} strokeLinecap="round" /></Svg>
        </Pressable>
      </View>
      {stage.kind === 'question' ? (
        <View style={st.progress} accessible accessibilityRole="progressbar" accessibilityLabel={`Question ${step}`}
          accessibilityValue={{ min: 0, max: 100, now: Math.round((step / total) * 100) }}>
          <View style={[st.bar, { backgroundColor: colors.border }]}>
            <View style={[st.barFill, { width: `${Math.round((step / total) * 100)}%`, backgroundColor: colors.action }]} />
          </View>
        </View>
      ) : null}
      <ScrollView ref={scroll} contentContainerStyle={[st.body, { paddingBottom: 24 }]} keyboardShouldPersistTaps="handled">
        <Animated.View style={{ gap: 14, opacity: slide.interpolate({ inputRange: [-screenW, 0, screenW], outputRange: [0, 1, 0] }), transform: [{ translateX: slide }] }}>
        {stage.kind === 'intro' ? <Intro title={def.intro.title} body={def.intro.body} note={def.intro.note} /> : null}
        {q && stage.kind === 'question' ? (
          <QuestionView question={q} picked={answers[q.id] ?? []} step={step} onPick={(id) => choose(q, id)}
            doodleOption={lastPick?.q === q.id && (answers[q.id] ?? []).includes(lastPick.o) ? lastPick.o : (answers[q.id] ?? []).at(-1) ?? null} />
        ) : null}
        {stage.kind === 'safety' && def.safety ? (
          <View style={{ gap: 14 }}>
            <Banner tone="warning" title={def.safety.title} body={def.safety.body} />
            <Button label="See my suggestion anyway" kind="secondary" onPress={() => setStage({ kind: 'result' })} />
            <Button label="Keep browsing" kind="quiet" onPress={() => router.replace('/solutions')} />
          </View>
        ) : null}
        {stage.kind === 'result' && result ? <ResultView result={result} onRetake={retake} /> : null}
        </Animated.View>
      </ScrollView>
      {footer ? (
        <View style={[st.footer, { paddingBottom: insets.bottom + 12, backgroundColor: colors.canvas, borderTopColor: colors.border }]}>{footer}</View>
      ) : null}
    </View>
  );
}

function Intro({ title, body, note }: { title: string; body: string; note: string }) {
  return (
    <View style={{ gap: 12, paddingTop: 12 }}>
      <View style={{ alignItems: 'center' }}><Doodle question={null} option={null} size={180} /></View>
      <Txt variant="display" accessibilityRole="header" style={{ fontSize: 28, lineHeight: 34 }}>{title}</Txt>
      <Txt tone="secondary" style={{ fontSize: 17, lineHeight: 25 }}>{body}</Txt>
      <Txt variant="caption" tone="muted">{note}</Txt>
    </View>
  );
}

function QuestionView({ question, picked, step, onPick, doodleOption }: {
  question: KitFinderQuestion; picked: readonly string[]; step: number; onPick: (id: string) => void; doodleOption: string | null;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignItems: 'center', marginBottom: 2 }}><Doodle question={question.id} option={doodleOption} size={150} /></View>
      <Txt variant="caption" tone="muted">Question {step}</Txt>
      <Txt variant="title" accessibilityRole="header" style={{ fontSize: 22, lineHeight: 28 }}>{question.prompt}</Txt>
      {question.help ? <Txt tone="secondary">{question.help}</Txt> : null}
      <View style={{ gap: 10, marginTop: 6 }} accessibilityRole={question.type === 'single' ? 'radiogroup' : undefined}>
        {question.options.map((o) => {
          const on = picked.includes(o.id);
          return (
            <Pressable key={o.id}
              accessibilityRole={question.type === 'single' ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${o.label}${o.soon ? ', coming soon' : ''}`}
              onPress={() => onPick(o.id)}
              style={({ pressed }) => [st.option, {
                borderColor: on ? colors.text : colors.border,
                backgroundColor: on ? mix(colors.action, colors.surface, 0.1) : colors.surface,
              }, on && { borderWidth: 2 }, pressed && { opacity: 0.85 }]}
              testID={`kf-${question.id}-${o.id}`}>
              <View style={[question.type === 'single' ? st.radio : st.check, { borderColor: on ? colors.text : colors.textMuted }, on && { backgroundColor: colors.text }]}>
                {on ? <Svg width={12} height={12} viewBox="0 0 12 12"><Path d="m2.5 6.2 2.3 2.3L9.5 3.6" stroke={colors.surface} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg> : null}
              </View>
              <Txt variant="bodyStrong" style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{o.label}</Txt>
              {o.soon ? <Txt variant="caption" tone="muted">Coming soon</Txt> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ result

function useTargetView() {
  const [products] = useCatalogRead((src) => src.listProducts(), 'products');
  return (t: KitFinderTarget): { title: string; image?: ImageSourcePropType; kind: string; open: () => void; openLabel: string } => {
    if (t.type === 'journey') {
      const j = findJourney(t.id)?.journey;
      return {
        title: j?.title ?? t.id, image: JOURNEY_ART[t.id]?.image, kind: t.soon ? 'Coming soon preview' : 'Journey',
        open: () => router.push(journeyHref(t.id, t.option, 'kit-finder')), openLabel: 'View journey',
      };
    }
    if (t.type === 'soon') {
      const c = COMING_SOON.find((x) => x.key === t.id);
      return {
        title: c?.title ?? 'Coming soon', image: c?.image, kind: 'Coming soon',
        open: () => router.push({ pathname: '/journeys/soon/[kind]', params: { kind: t.id } }), openLabel: 'See what’s coming',
      };
    }
    const p = products.s === 'ok' ? products.data.find((x) => x.slug === t.id) : undefined;
    return {
      title: p?.title ?? t.id.replace(/-/g, ' '), kind: t.type === 'combo' ? 'Combo' : 'Product',
      open: () => router.push({ pathname: '/catalog/product/[slug]', params: { slug: t.id } }), openLabel: t.type === 'combo' ? 'View combo' : 'View product',
    };
  };
}

function ResultView({ result, onRetake }: { result: KitFinderResult; onRetake: () => void }) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const view = useTargetView();
  const best = view(result.best);
  const alt = result.alternative ? view(result.alternative) : null;
  return (
    <View style={{ gap: 14 }} testID="kit-finder-result">
      <View style={[st.hero, { height: Math.round((width - 32) / 1.6), backgroundColor: colors.surfaceRaised }]}>
        {best.image ? <Image source={best.image} style={st.fill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </View>
      <View style={{ gap: 4 }}>
        <Txt variant="caption" tone="muted">{result.exited ? 'Coming soon' : 'Best match'}</Txt>
        <Txt variant="display" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32 }}>{best.title}</Txt>
      </View>
      {result.exited ? (
        <Txt tone="secondary">We don’t have a kit for this yet. Have a look at what’s coming.</Txt>
      ) : result.reasons.length ? (
        <View style={[st.card, { backgroundColor: colors.scene, borderColor: colors.border }]}>
          <Txt variant="bodyStrong">Why we suggest it</Txt>
          {result.reasons.map((r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 8 }}>
              <Txt tone="secondary" accessible={false}>•</Txt>
              <Txt tone="secondary" style={{ flex: 1 }}>{r}</Txt>
            </View>
          ))}
        </View>
      ) : (
        <Txt tone="secondary">A good place to start. You can always retake the kit finder.</Txt>
      )}
      {result.note ? <Banner title={result.note} /> : null}
      {result.plan ? (
        <View style={[st.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Txt variant="caption" tone="muted">Suggested option</Txt>
          <Txt variant="bodyStrong">{result.plan.title}</Txt>
          <Txt variant="caption" tone="secondary">{result.plan.detail}</Txt>
        </View>
      ) : null}
      <Button label={best.openLabel} onPress={best.open} />
      {alt && result.alternative ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`Also worth a look: ${alt.title}`} onPress={alt.open}
          style={({ pressed }) => [st.alt, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.85 }]}
          testID="kit-finder-alternative">
          <View style={[st.altArt, { backgroundColor: colors.surfaceRaised }]}>
            {alt.image ? <Image source={alt.image} style={st.fill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="caption" tone="muted">{result.alternative.label ?? 'Also worth a look'}</Txt>
            <Txt variant="bodyStrong">{alt.title}</Txt>
          </View>
          <Chevron dir="right" color={colors.textSecondary} size={16} />
        </Pressable>
      ) : null}
      <Txt variant="caption" tone="muted">This is a suggestion, not a diagnosis. Placeholder questions ({result.version}) until they’re reviewed.</Txt>
      <Button label="Retake" kind="quiet" onPress={onRetake} />
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  headBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headText: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  progress: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingTop: 10 },
  bar: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  body: { paddingHorizontal: 16, paddingTop: 16 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderWidth: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  footerRow: { flexDirection: 'row', gap: 10 },
  hero: { borderRadius: 20, overflow: 'hidden' },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  alt: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 8, paddingRight: 12 },
  altArt: { width: 64, height: 56, borderRadius: 10, overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
