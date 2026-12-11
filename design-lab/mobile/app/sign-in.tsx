/**
 * Sign-in (Relay 05; Relay 09 adds Google, recovery and the cart return).
 *
 * Password states: idle · submitting · invalid · offline · unavailable ·
 * session expired · signed in. The password is held only in component state
 * while typing, cleared after every attempt, re-masked on submit and never
 * stored or logged; tokens go to the secure-storage port.
 *
 * The screen scrolls with the keyboard open and at 200 % text. `next` must be
 * an allowlisted internal route (safeReturnTo); a saved cart selection is
 * confirmed on the originating detail screen, never added here.
 *
 * Google and recovery are labelled reviewer fixtures on the fixture backend
 * and hidden in the connected pilot until Codex enables the provider
 * capability (EXPO_PUBLIC_RB_AUTH_GOOGLE / EXPO_PUBLIC_RB_AUTH_RECOVERY plus
 * the connected adapter). Email/password always works.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  FIXTURE_ACCOUNTS,
  FIXTURE_PASSWORD,
  GOOGLE_FIXTURE_EMAIL,
  MIN_NEW_PASSWORD,
  authCapabilities,
  checkNewPassword,
  createProviderFixture,
  isDailyError,
  safeReturnTo,
  type AuthProviderPort,
  type FixtureBackend,
  type GoogleOutcome,
  type RecoveryLinkState,
} from '@rb-lab/shared';
import { useCart } from '../src/data/CartProvider';
import { describeError, useDaily } from '../src/data/DailyProvider';
import { Banner, Button, Card, Txt } from '../src/components/ui';
import { F, useAppTheme } from '../src/theme/ThemeProvider';
import type { TextInputRef } from '../src/types/refs';

type Step = 'signin' | 'request' | 'sent' | 'link' | 'reset' | 'done' | 'link-invalid';
const RESEND_WAIT_S = 30;

let providerFixture: { backend: unknown; port: AuthProviderPort } | null = null;

function useInputStyle() {
  const { colors } = useAppTheme();
  return {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: 14,
    fontFamily: F.regular,
    fontSize: 16,
  } as const;
}

function PasswordInput({
  label,
  nativeID,
  value,
  onChange,
  visible,
  onToggle,
  disabled,
  autoComplete,
  error,
  hint,
  inputRef,
  returnKeyType,
  onSubmit,
}: {
  label: string;
  nativeID: string;
  value: string;
  onChange: (v: string) => void;
  visible: boolean;
  onToggle: () => void;
  disabled?: boolean;
  autoComplete: 'current-password' | 'new-password';
  error?: string | null;
  hint?: string;
  inputRef?: RefObject<TextInputRef | null>;
  returnKeyType: 'go' | 'next' | 'done';
  onSubmit: () => void;
}) {
  const { colors } = useAppTheme();
  const input = useInputStyle();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label" nativeID={nativeID}>
        {label}
      </Txt>
      <View>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          accessibilityLabelledBy={nativeID}
          accessibilityHint={error ?? hint}
          value={value}
          onChangeText={onChange}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete === 'new-password' ? 'new-password' : 'current-password'}
          textContentType={autoComplete === 'new-password' ? 'newPassword' : 'password'}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmit}
          editable={!disabled}
          style={[input, { paddingEnd: 52 }, error ? { borderColor: colors.danger } : null]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          disabled={disabled}
          onPress={onToggle}
          style={{ position: 'absolute', top: 2, bottom: 2, end: 2, width: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" stroke={colors.text} strokeWidth={1.6} strokeLinejoin="round" />
            <Circle cx={12} cy={12} r={2.5} stroke={colors.text} strokeWidth={1.6} />
            {visible && <Path d="M3 3l18 18" stroke={colors.text} strokeWidth={1.6} strokeLinecap="round" />}
          </Svg>
        </Pressable>
      </View>
      {hint && !error ? (
        <Txt variant="caption" tone="muted">
          {hint}
        </Txt>
      ) : null}
      {error ? (
        <Txt variant="caption" tone="danger">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

function ReviewerTag({ text }: { text: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ alignSelf: 'flex-start', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.warning, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Txt variant="caption" tone="secondary">
        {text}
      </Txt>
    </View>
  );
}

export default function SignInScreen() {
  const daily = useDaily();
  const { intents } = useCart();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ next?: string; recovery?: string }>();
  const next = safeReturnTo(typeof params.next === 'string' ? params.next : null, 'native', '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ kind: string; text: string } | null>(null);
  const [step, setStep] = useState<Step>('signin');
  const passwordRef = useRef<TextInputRef>(null);
  const input = useInputStyle();
  const intent = intents.get();

  const caps = authCapabilities({
    dailyMode: daily.backend.mode,
    google: process.env.EXPO_PUBLIC_RB_AUTH_GOOGLE,
    recovery: process.env.EXPO_PUBLIC_RB_AUTH_RECOVERY,
    hasConnectedAdapter: false, // Codex: true once the connected adapter is wired here
  });
  const provider = useMemo(() => {
    if (daily.backend.mode !== 'fixture') return null;
    if (!providerFixture || providerFixture.backend !== daily.backend) {
      providerFixture = { backend: daily.backend, port: createProviderFixture(daily.backend as FixtureBackend) };
    }
    return providerFixture.port;
  }, [daily.backend]);

  // Reviewer fixture deep link standing in for the emailed recovery link.
  useEffect(() => {
    const r = params.recovery;
    if (provider && caps.recovery === 'preview' && (r === 'valid' || r === 'expired' || r === 'used')) setStep('link');
  }, [params.recovery, provider, caps.recovery]);

  const done = () => {
    AccessibilityInfo.announceForAccessibility('Signed in');
    if (router.canGoBack()) router.back();
    else if (next) router.replace(next as never);
    else router.replace('/log');
  };

  const submit = async () => {
    if (busy || !email || !password) return;
    setBusy(true);
    setProblem(null);
    setPasswordVisible(false);
    try {
      await daily.signIn(email.trim(), password);
      setPassword('');
      done();
    } catch (e) {
      setPassword('');
      const d = describeError(e);
      setProblem(d);
      AccessibilityInfo.announceForAccessibility(d.text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <Txt variant="caption" tone="muted">
          {daily.backend.mode === 'connected' ? `Connected · synthetic pilot (${daily.backend.label})` : 'Fixture preview · not connected to an account'}
        </Txt>
        {step !== 'signin' && provider ? (
          <Recovery
            provider={provider}
            step={step}
            setStep={setStep}
            email={email}
            setEmail={setEmail}
            initialLink={params.recovery === 'valid' || params.recovery === 'expired' || params.recovery === 'used' ? params.recovery : null}
            onBack={() => {
              setStep('signin');
              setPassword('');
            }}
          />
        ) : (
          <>
            {daily.session.status === 'expired' ? (
              <Banner tone="warning" title="Your session ended" body={`Sign in again${daily.session.email ? ` as ${daily.session.email}` : ''} to send anything waiting on this device.`} />
            ) : null}
            {intent ? (
              <Banner
                title="Your selection is saved"
                body={`After you sign in, you’ll be asked to confirm adding ${intent.item.option_label ? `${intent.item.title} · ${intent.item.option_label}` : intent.item.title} to your cart.`}
              />
            ) : null}
            {problem ? (
              <Banner
                tone={problem.kind === 'invalid_credentials' ? 'danger' : 'warning'}
                title={problem.kind === 'invalid_credentials' ? 'Sign-in didn’t work' : problem.kind === 'network' ? 'You’re offline' : 'Try again shortly'}
                body={problem.text}
              />
            ) : null}
            <Card>
              <View style={{ gap: 6 }}>
                <Txt variant="label" nativeID="email-label">
                  Email
                </Txt>
                <TextInput
                  accessibilityLabel="Email"
                  accessibilityLabelledBy="email-label"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="username"
                  keyboardType="email-address"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  editable={!busy}
                  style={input}
                />
              </View>
              <PasswordInput
                label="Password"
                nativeID="password-label"
                value={password}
                onChange={setPassword}
                visible={passwordVisible}
                onToggle={() => setPasswordVisible((v) => !v)}
                disabled={busy}
                autoComplete="current-password"
                inputRef={passwordRef}
                returnKeyType="go"
                onSubmit={submit}
              />
              {provider && caps.recovery !== 'off' ? (
                <Pressable accessibilityRole="button" onPress={() => setStep('request')} hitSlop={6} style={{ minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' }}>
                  <Txt variant="bodyStrong" style={{ textDecorationLine: 'underline' }}>
                    Forgot password?
                  </Txt>
                </Pressable>
              ) : null}
              <Button label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} loading={busy} disabled={!email || !password} />
            </Card>
            {provider && caps.google !== 'off' ? (
              <Card>
                {caps.google === 'preview' ? <ReviewerTag text="Reviewer fixture · Google sign-in isn’t connected in this pilot" /> : null}
                <GoogleSignIn provider={provider} disabled={busy} onSignedIn={done} />
              </Card>
            ) : null}
            <Txt variant="caption" tone="muted">
              {daily.backend.mode === 'fixture'
                ? `Fixture preview accounts: ${FIXTURE_ACCOUNTS.map((a) => a.email).join(' or ')} with the public placeholder password “${FIXTURE_PASSWORD}”. They only unlock this in-memory preview.`
                : 'Use a synthetic pilot account. Your session is kept in this device’s secure storage until you sign out.'}
            </Txt>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function GoogleSignIn({ provider, disabled, onSignedIn }: { provider: AuthProviderPort; disabled?: boolean; onSignedIn: () => void }) {
  const daily = useDaily();
  const { colors } = useAppTheme();
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'completing' | 'cancelled' | 'failed'>('idle');
  const finish = async (o: GoogleOutcome) => {
    setPhase('completing');
    try {
      const s = await provider.completeGoogle(o);
      await daily.manager?.adoptSession(s);
      setPhase('idle');
      onSignedIn();
    } catch (e) {
      const cancelled = isDailyError(e) && e.code === 'PROVIDER_CANCELLED';
      setPhase(cancelled ? 'cancelled' : 'failed');
      AccessibilityInfo.announceForAccessibility(cancelled ? 'Google sign-in was cancelled' : 'Google sign-in didn’t complete');
    }
  };
  return (
    <View style={{ gap: 10 }}>
      <Button
        label={phase === 'waiting' ? 'Opening Google…' : phase === 'completing' ? 'Finishing sign-in…' : 'Continue with Google'}
        kind="secondary"
        loading={phase === 'completing'}
        disabled={disabled || phase === 'waiting'}
        onPress={() => setPhase('waiting')}
      />
      {phase === 'cancelled' ? <Banner tone="warning" title="Google sign-in was cancelled" body="Try again, or sign in with your email." /> : null}
      {phase === 'failed' ? (
        <Banner tone="danger" title="Google sign-in didn’t complete" body="Nothing was changed.">
          <Button label="Try again" kind="secondary" onPress={() => setPhase('waiting')} style={{ marginTop: 6 }} />
        </Banner>
      ) : null}
      <Modal visible={phase === 'waiting'} transparent animationType="fade" onRequestClose={() => void finish('cancel')}>
        <View style={{ flex: 1, backgroundColor: 'rgba(10,14,12,0.55)', justifyContent: 'center', padding: 20 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <View accessibilityViewIsModal style={{ backgroundColor: colors.canvas, borderRadius: 20, padding: 20, gap: 12 }}>
              <ReviewerTag text="Reviewer fixture · simulated provider" />
              <Txt variant="title" accessibilityRole="header">
                Google sign-in (simulation)
              </Txt>
              <Txt tone="muted">In the live app this is Google’s own page. Choose what the provider returns. No Google account is contacted.</Txt>
              <Button label={`Continue as ${GOOGLE_FIXTURE_EMAIL}`} onPress={() => void finish('success')} />
              <Button label="Cancel" kind="secondary" onPress={() => void finish('cancel')} />
              <Button label="Simulate a provider error" kind="quiet" onPress={() => void finish('failure')} />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function Recovery({
  provider,
  step,
  setStep,
  email,
  setEmail,
  initialLink,
  onBack,
}: {
  provider: AuthProviderPort;
  step: Step;
  setStep: (v: Step) => void;
  email: string;
  setEmail: (v: string) => void;
  initialLink: RecoveryLinkState | null;
  onBack: () => void;
}) {
  const input = useInputStyle();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [linkProblem, setLinkProblem] = useState<'expired' | 'used'>('expired');
  const [token, setToken] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);
  const [errors, setErrors] = useState<{ password: string | null; confirm: string | null }>({ password: null, confirm: null });
  const confirmRef = useRef<TextInputRef>(null);
  const opened = useRef(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const openLink = async (state: RecoveryLinkState) => {
    setStep('link');
    try {
      const { resetToken } = await provider.openRecoveryLink(state);
      setToken(resetToken);
      setStep('reset');
    } catch (e) {
      setLinkProblem(isDailyError(e) && e.code === 'LINK_USED' ? 'used' : 'expired');
      setStep('link-invalid');
    }
  };
  useEffect(() => {
    if (initialLink && !opened.current) {
      opened.current = true;
      void openLink(initialLink);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLink]);

  const send = async () => {
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem('Enter the email address you sign in with.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await provider.requestRecovery(email.trim());
      setWait(RESEND_WAIT_S);
      setStep('sent');
      AccessibilityInfo.announceForAccessibility('Check your email');
    } catch {
      setProblem('We couldn’t send the email right now. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (busy || !token) return;
    setShow1(false);
    setShow2(false);
    const c = checkNewPassword(pw, confirm, email);
    setErrors({ password: c.password, confirm: c.confirm });
    if (!c.ok) {
      AccessibilityInfo.announceForAccessibility(c.password ?? c.confirm ?? 'Check the form');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await provider.resetPassword(token, pw);
      setPw('');
      setConfirm('');
      setStep('done');
      AccessibilityInfo.announceForAccessibility('Password updated');
    } catch (e) {
      if (isDailyError(e) && e.code === 'LINK_USED') {
        setLinkProblem('used');
        setStep('link-invalid');
      } else setProblem('We couldn’t update your password right now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (step === 'request') {
    return (
      <Card>
        <Txt variant="title" accessibilityRole="header">
          Reset your password
        </Txt>
        <Txt tone="muted">Enter your email. If it belongs to an account, we’ll send a link to choose a new password.</Txt>
        {problem ? <Banner tone="danger" title="Couldn’t send" body={problem} /> : null}
        <View style={{ gap: 6 }}>
          <Txt variant="label" nativeID="recover-email-label">
            Email
          </Txt>
          <TextInput
            accessibilityLabel="Email"
            accessibilityLabelledBy="recover-email-label"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={send}
            editable={!busy}
            style={input}
          />
        </View>
        <Button label={busy ? 'Sending…' : 'Send reset link'} onPress={send} loading={busy} disabled={!email} />
        <Button label="Back to sign in" kind="quiet" onPress={onBack} />
      </Card>
    );
  }
  if (step === 'sent') {
    return (
      <Card>
        <Txt variant="title" accessibilityRole="header">
          Check your email
        </Txt>
        <Txt accessibilityLiveRegion="polite">If an account exists for {email.trim()}, we’ve sent a link to reset its password. The link works once and expires soon.</Txt>
        {problem ? <Banner tone="danger" title="Couldn’t send" body={problem} /> : null}
        <Button label={busy ? 'Sending…' : wait > 0 ? `Resend in ${wait} s` : 'Resend link'} kind="secondary" loading={busy} disabled={wait > 0} onPress={send} />
        <Button label="Use a different email" kind="quiet" onPress={() => setStep('request')} />
        <Button label="Back to sign in" kind="quiet" onPress={onBack} />
        <View style={{ gap: 8, marginTop: 4 }}>
          <ReviewerTag text="Reviewer fixture · emailed link" />
          <Button label="Open valid link" kind="secondary" onPress={() => void openLink('valid')} />
          <Button label="Open expired link" kind="secondary" onPress={() => void openLink('expired')} />
          <Button label="Open used link" kind="secondary" onPress={() => void openLink('used')} />
        </View>
      </Card>
    );
  }
  if (step === 'link') return <Txt tone="muted">Checking your reset link…</Txt>;
  if (step === 'link-invalid') {
    return (
      <Card>
        <Txt variant="title" accessibilityRole="header">
          {linkProblem === 'used' ? 'This link has already been used' : 'This link has expired'}
        </Txt>
        <Txt>Reset links work once and only for a short time. Ask for a new one to continue.</Txt>
        <Button label="Send a new link" onPress={() => setStep('request')} />
        <Button label="Back to sign in" kind="quiet" onPress={onBack} />
      </Card>
    );
  }
  if (step === 'reset') {
    return (
      <Card>
        <Txt variant="title" accessibilityRole="header">
          Choose a new password
        </Txt>
        {problem ? <Banner tone="danger" title="Not saved" body={problem} /> : null}
        <PasswordInput
          label="New password"
          nativeID="new-password-label"
          value={pw}
          onChange={setPw}
          visible={show1}
          onToggle={() => setShow1((v) => !v)}
          disabled={busy}
          autoComplete="new-password"
          error={errors.password}
          hint={`At least ${MIN_NEW_PASSWORD} characters.`}
          returnKeyType="next"
          onSubmit={() => confirmRef.current?.focus()}
        />
        <PasswordInput
          label="Confirm new password"
          nativeID="confirm-password-label"
          value={confirm}
          onChange={setConfirm}
          visible={show2}
          onToggle={() => setShow2((v) => !v)}
          disabled={busy}
          autoComplete="new-password"
          error={errors.confirm}
          inputRef={confirmRef}
          returnKeyType="done"
          onSubmit={save}
        />
        <Button label={busy ? 'Saving…' : 'Save new password'} onPress={save} loading={busy} />
      </Card>
    );
  }
  if (step === 'done') {
    return (
      <Card>
        <Txt variant="title" accessibilityRole="header">
          Password updated
        </Txt>
        <Txt accessibilityLiveRegion="polite">Sign in with your new password to continue.</Txt>
        <Button label="Back to sign in" onPress={onBack} />
      </Card>
    );
  }
  return null;
}
