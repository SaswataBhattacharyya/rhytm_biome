/**
 * Relay 31 · Help & information (drawer and Account). Topics:
 * index · how-it-works (`?guide=register|return` scrolls to that video guide)
 * · science · microbes (glossary) · about · support (FAQs & Support).
 * Each screen draws its own back row; a cold link falls back to Our Solutions.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ABOUT_COPY, FAQ_TOPICS, HOW_IT_WORKS_STEPS, SCIENCE_COPY, WALKTHROUGHS } from '@rb-lab/shared';
import { Chevron } from '../../src/components/FeaturedBanner';
import { MeetMicrobes } from '../../src/components/knowledge';
import { Button, Card, Screen, Txt } from '../../src/components/ui';
import { useChrome } from '../../src/navigation/chrome';
import { useAppTheme } from '../../src/theme/ThemeProvider';
import type { ScrollViewRef } from '../../src/types/refs';

const TITLES: Record<string, string> = {
  index: 'Help & information',
  'how-it-works': 'How it works',
  science: 'Science',
  microbes: 'Microbe glossary',
  about: 'About Rhythm Biome',
  support: 'FAQs & Support',
};

function Back() {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} testID="help-back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
      <Chevron dir="left" color={colors.textSecondary} size={18} />
      <Txt variant="bodyStrong" tone="secondary">Back</Txt>
    </Pressable>
  );
}

function TopicRow({ title, detail, onPress }: { title: string; detail?: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}. ${detail}` : title} onPress={onPress}
      style={({ pressed }) => [h.row, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.8 }]}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        {detail ? <Txt variant="caption" tone="muted" style={{ fontSize: 13, lineHeight: 18 }}>{detail}</Txt> : null}
      </View>
      <Chevron dir="right" color={colors.textSecondary} size={16} />
    </Pressable>
  );
}

export default function HelpTopic() {
  const { topic, guide } = useLocalSearchParams<{ topic: string; guide?: string }>();
  const key = TITLES[topic] ? topic : 'index';
  const scroll = useRef<ScrollViewRef>(null);
  return (
    <Screen header={false} scrollRef={scroll}>
      <Back />
      <Txt variant="display" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30 }}>{TITLES[key]}</Txt>
      {key === 'index' ? <HelpIndex /> : null}
      {key === 'how-it-works' ? <HowItWorks guide={guide} scroll={scroll} /> : null}
      {key === 'science' ? <Science /> : null}
      {key === 'microbes' ? <MeetMicrobes /> : null}
      {key === 'about' ? <About /> : null}
      {key === 'support' ? <Support /> : null}
    </Screen>
  );
}

function HelpIndex() {
  const { openSupport } = useChrome();
  const go = (topic: string) => router.push({ pathname: '/help/[topic]', params: { topic } });
  return (
    <View style={{ gap: 8 }}>
      <TopicRow title="Chat with us" detail="WhatsApp or FAQs & Support" onPress={() => openSupport()} />
      <TopicRow title="How it works" detail="Steps and video guides" onPress={() => go('how-it-works')} />
      <TopicRow title="Science" onPress={() => go('science')} />
      <TopicRow title="Microbe glossary" onPress={() => go('microbes')} />
      <TopicRow title="About Rhythm Biome" onPress={() => go('about')} />
      <TopicRow title="FAQs & Support" onPress={() => go('support')} />
    </View>
  );
}

function HowItWorks({ guide, scroll }: { guide?: string; scroll: React.RefObject<ScrollViewRef | null> }) {
  const { colors } = useAppTheme();
  const target = WALKTHROUGHS.find((w) => (w.anchors as readonly string[]).includes(guide ?? ''));
  const [scrolled, setScrolled] = useState(false);
  return (
    <>
      <Txt tone="secondary">From collecting a sample at home to reading your report and deciding on a next step.</Txt>
      <View style={{ gap: 8 }}>
        {HOW_IT_WORKS_STEPS.map((st, i) => (
          <View key={st.title} style={[h.step, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Txt variant="data" tone="secondary">{i + 1}</Txt>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="bodyStrong">{st.title}</Txt>
              <Txt variant="caption" tone="muted" style={{ fontSize: 13, lineHeight: 18 }}>{st.detail}</Txt>
            </View>
          </View>
        ))}
      </View>
      <Txt variant="title" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 26, marginTop: 6 }}>Video guides</Txt>
      {WALKTHROUGHS.map((w) => {
        const focus = target?.id === w.id;
        return (
          <View key={w.id} testID={`guide-slot-${w.id}`}
            onLayout={(e) => {
              if (focus && !scrolled) {
                const y = e.nativeEvent.layout.y;
                setScrolled(true);
                setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 96), animated: false }), 60);
              }
            }}
            style={[h.video, { borderColor: focus ? colors.textSecondary : colors.border, backgroundColor: colors.surface }, focus && { borderWidth: 2 }]}
            accessible accessibilityLabel={`${w.title}. Video placeholder. Captions and transcript to follow.`}>
            <Txt variant="bodyStrong">{w.title}</Txt>
            <View style={[h.frame, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
              <Txt variant="caption" tone="muted">Video placeholder · captions and transcript to follow</Txt>
            </View>
          </View>
        );
      })}
    </>
  );
}

function Science() {
  return (
    <>
      <Txt tone="secondary">{SCIENCE_COPY.lede}</Txt>
      {SCIENCE_COPY.sections.map((sec) => (
        <Card key={sec.title}>
          <Txt variant="heading" accessibilityRole="header">{sec.title}</Txt>
          <Txt>{sec.body}</Txt>
        </Card>
      ))}
      <Button label="Microbe glossary" kind="secondary" onPress={() => router.push({ pathname: '/help/[topic]', params: { topic: 'microbes' } })} />
    </>
  );
}

function About() {
  return (
    <>
      <Txt tone="secondary">{ABOUT_COPY.lede}</Txt>
      <Card>
        <Txt variant="heading" accessibilityRole="header">Vision</Txt>
        <Txt>{ABOUT_COPY.vision}</Txt>
      </Card>
      <Card>
        <Txt variant="heading" accessibilityRole="header">Mission</Txt>
        <Txt>{ABOUT_COPY.mission}</Txt>
      </Card>
    </>
  );
}

function Support() {
  const { openSupport } = useChrome();
  return (
    <>
      {FAQ_TOPICS.map((t) => (
        <View key={t.id} style={{ gap: 8 }}>
          <Txt variant="heading" accessibilityRole="header">{t.title}</Txt>
          {t.questions.map((q) => <Faq key={q.id} question={q.question} answer={q.answer} />)}
        </View>
      ))}
      <Button label="Chat with us" kind="secondary" onPress={() => openSupport()} />
    </>
  );
}

function Faq({ question, answer }: { question: string; answer: string }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={question}
      onPress={() => setOpen((o) => !o)}
      style={[h.faq, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt variant="bodyStrong" style={{ flex: 1 }}>{question}</Txt>
        <Txt tone="muted" accessible={false}>{open ? '−' : '+'}</Txt>
      </View>
      {open ? <Txt tone="secondary">{answer}</Txt> : null}
    </Pressable>
  );
}

const h = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
  step: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 },
  video: { gap: 8, padding: 12, borderRadius: 16, borderWidth: 1 },
  frame: { aspectRatio: 16 / 9, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', padding: 12 },
  faq: { gap: 6, minHeight: 52, padding: 14, borderRadius: 14, borderWidth: 1 },
});
