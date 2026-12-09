import { useState } from 'react';
import { AccessibilityInfo, TextInput } from 'react-native';
import { SCALP_REVIEW_CODE, SCALP_REVIEW_NAME, SCALP_REVIEW_STEPS, type ScalpReview } from '@rb-lab/shared';
import { useAppTheme } from '../theme/ThemeProvider';
import { GuideLink } from './guide';
import { Button, Card, Txt } from './ui';

export function ScalpReviewPanel({ review }: { review: ScalpReview }) {
  const { colors } = useAppTheme();
  const { step, advance, reset } = review;
  const current = SCALP_REVIEW_STEPS[step];
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);

  const proceed = () => {
    if (step === 1 && code.trim().toUpperCase() !== SCALP_REVIEW_CODE) {
      setInvalid(true);
      return;
    }
    advance(step);
    setCode('');
    const next = SCALP_REVIEW_STEPS[step + 1];
    if (next) AccessibilityInfo.announceForAccessibility(`${next.title}. ${next.body}`);
  };

  return (
    <Card>
      <Txt variant="caption" tone="muted">Simulation 2 · {SCALP_REVIEW_NAME}</Txt>
      <Txt variant="heading" accessibilityRole="header">{current.title}</Txt>
      <Txt>{current.body}</Txt>
      {SCALP_REVIEW_STEPS.slice(0, step + 1).map((item, index) => (
        <Txt key={item.title} variant={index === step ? 'bodyStrong' : 'body'}
          accessibilityLabel={`${item.date}. ${item.title}${index === step ? ', current step' : ''}`}>
          {item.date} · {item.title}
        </Txt>
      ))}
      {step === 1 && (
        <>
          <Txt variant="bodyStrong">Kit code</Txt>
          <TextInput accessibilityLabel="Kit code" accessibilityHint={`Review code ${SCALP_REVIEW_CODE}`}
            value={code} onChangeText={(value) => { setCode(value); setInvalid(false); }}
            autoCapitalize="characters" autoCorrect={false} onSubmitEditing={proceed} returnKeyType="done"
            style={{ minHeight: 48, color: colors.text, borderColor: colors.textSecondary, borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16 }} />
          <Txt variant="caption" tone="muted">Review code {SCALP_REVIEW_CODE}</Txt>
          {invalid && <Txt tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">That code doesn’t match this kit. Use the review code above.</Txt>}
        </>
      )}
      {/* Relay 31: the matching video guide during registration and sample return. */}
      {step === 1 ? <GuideLink anchor="register" /> : null}
      {step === 2 ? <GuideLink anchor="return" /> : null}
      {current.action && <Button label={current.action} kind={current.reviewer ? 'secondary' : 'primary'} onPress={proceed} />}
      {step > 0 && <Button label="Restart simulation" kind="quiet" onPress={() => {
        setInvalid(false);
        setCode('');
        reset();
        AccessibilityInfo.announceForAccessibility(SCALP_REVIEW_STEPS[0].title);
      }} />}
    </Card>
  );
}
