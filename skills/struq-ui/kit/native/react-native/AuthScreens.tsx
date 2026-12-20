// struq-ui native kit (React Native): AuthScreens.tsx
// Implements D-271: sign in (address and password, a passkey, SSO buttons, a magic link), sign up with a password meter, forgotten
// password, "Check je mail" (address in strong, resend with a countdown, change the address, open the mail app), the six box one
// time code (a wrong code clears and names the cause), success, and the failures as one banner above the form. D-273: a wrong field
// gets the danger ground and its message, no shake, and the form keeps every value except a wrong code. D-167 (haptics): success on
// sign in, error on a wrong code. The screens are provider agnostic: they take async handlers, and a handler that fails throws an
// `AuthError` (anything else reads as wrong details, a network error as offline). A Clerk custom flow is a few lines in each handler.

import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Keyboard, StyleSheet, Text, View } from "react-native";
import Animated, { ReduceMotion, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import type { InputRef } from "./a11y";
import { Button } from "./Button";
import { AuthLayout, type AuthMode } from "./AuthLayout";
import { OtpField, AuthField, PasswordField, PasswordMeter } from "./AuthFields";
import { AuthBanner, AuthOr, CheckMailNotice, SsoButtons, openMailApp, toAuthFailure, useCountdown, type AuthFailure, type SsoProvider } from "./AuthParts";
import type { AuthBrand, AuthStageState } from "./AuthStage";
import { authCopy, isEmail } from "./authCopy";
import { haptic } from "./haptics";
import { EASE } from "./motion";
import { useStruqTheme } from "./theme";
import { gap, motion, space } from "./tokens";

// ---------------------------------------------------------------------------
// shared
// ---------------------------------------------------------------------------

export type AuthScreenBase = {
  brand: AuthBrand;
  mode?: AuthMode;
};

/** Runs one async handler: busy while it runs, the failure from a throw, true when it finished. A second call while busy is ignored. */
function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const running = useRef(false);
  const run = useCallback(async (fn: () => Promise<void>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setFailure(null);
    try {
      await fn();
      return true;
    } catch (error) {
      setFailure(toAuthFailure(error));
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, failure, setFailure, run };
}

function stageOf(valid: boolean, sent: boolean): AuthStageState {
  return sent ? "sent" : valid ? "valid" : "idle";
}

export type AuthSuccessKind = "signIn" | "signUp" | "reset";

const MARK = 64;
const RING = 2 * Math.PI * 30;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The success mark: a ring and a tick that draw in 240ms, a success haptic, and the sentence read aloud. */
export function AuthSuccess({ kind = "signIn" }: { kind?: AuthSuccessKind }) {
  const { c, locale, reduceMotion, text } = useStruqTheme();
  const t = authCopy[locale];
  const title = kind === "signUp" ? t.successSignUp : kind === "reset" ? t.successReset : t.successSignIn;
  const draw = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    haptic("success");
    AccessibilityInfo.announceForAccessibility(title);
    if (!reduceMotion) draw.value = withTiming(1, { duration: motion.duration.surface, easing: EASE, reduceMotion: ReduceMotion.Never });
  }, [title, reduceMotion, draw]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - draw.value) }));
  const tick = useAnimatedProps(() => ({ strokeDashoffset: 40 * (1 - draw.value) }));
  return (
    <View style={styles.success} accessible accessibilityRole="alert" accessibilityLabel={`${title}. ${t.successLead}`}>
      <Svg width={MARK} height={MARK} viewBox="0 0 64 64">
        <AnimatedCircle cx={32} cy={32} r={30} fill="none" stroke={c.ok} strokeWidth={2} strokeLinecap="round" strokeDasharray={[RING, RING]} animatedProps={ring} transform="rotate(-90 32 32)" />
        <AnimatedPath d="M20 33 L28 41 L44 24" fill="none" stroke={c.ok} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[40, 40]} animatedProps={tick} />
      </Svg>
      <Text style={text("title")}>{title}</Text>
      <Text style={text("body", { color: c["ink-muted"] })}>{t.successLead}</Text>
    </View>
  );
}

function Link({ lead, label, onPress }: { lead?: string; label: string; onPress(): void }) {
  const { c, text } = useStruqTheme();
  return (
    <View style={styles.link}>
      {lead ? <Text style={text("meta", { color: c["ink-muted"] })}>{lead}</Text> : null}
      <Button label={label} variant="quiet" onPress={onPress} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// sign in
// ---------------------------------------------------------------------------

export type SignInScreenProps = AuthScreenBase & {
  defaultEmail?: string;
  /** Resolves when signed in, throws an AuthError when not. Set the app's `signedIn` here, the reveal starts from it. */
  onSubmit(email: string, password: string): Promise<void>;
  onPasskey?(): Promise<void>;
  /** Sends the sign in link to the address; the app then shows CheckMailScreen. */
  onMagicLink?(email: string): Promise<void>;
  sso?: readonly SsoProvider[];
  onForgot(): void;
  onSignUp(): void;
  /** A failure to show on arrival, such as an expired session: { kind: "expired" }. */
  initialFailure?: AuthFailure;
  /** Show the success mark after a sign in. Default true. */
  showSuccess?: boolean;
};

export function SignInScreen({ brand, mode, defaultEmail = "", onSubmit, onPasskey, onMagicLink, sso, onForgot, onSignUp, initialFailure, showSuccess = true }: SignInScreenProps) {
  const { locale } = useStruqTheme();
  const t = authCopy[locale];
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [done, setDone] = useState(false);
  const { busy, failure, setFailure, run } = useSubmit();
  const passwordRef = useRef<InputRef>(null);
  useEffect(() => {
    if (initialFailure) setFailure(initialFailure);
  }, [initialFailure, setFailure]);

  const check = (needPassword: boolean) => {
    const next: { email?: string; password?: string } = {};
    if (!isEmail(email)) next.email = t.invalidEmail;
    if (needPassword && password.length === 0) next.password = t.requiredField;
    setErrors(next);
    return !next.email && !next.password;
  };
  const submit = async () => {
    if (!check(true)) return;
    Keyboard.dismiss();
    if (await run(() => onSubmit(email.trim(), password))) setDone(showSuccess);
  };
  const magic = async () => {
    if (!onMagicLink || !check(false)) return;
    Keyboard.dismiss();
    await run(() => onMagicLink(email.trim()));
  };

  return (
    <AuthLayout
      brand={brand}
      mode={mode}
      stageState={stageOf(isEmail(email), done)}
      title={done ? undefined : t.signInTitle}
      lead={done ? undefined : t.signInLead}
      banner={done ? null : <AuthBanner failure={failure} />}
      footer={done ? null : <Button label={t.signIn} variant="primary" size="lg" disabled={busy} onPress={() => void submit()} />}
      below={
        done ? null : (
          <View style={styles.below}>
            {onPasskey || sso?.length || onMagicLink ? <AuthOr /> : null}
            {onPasskey ? <Button label={t.passkey} glyph="lock" variant="secondary" disabled={busy} onPress={() => void run(onPasskey).then((ok) => ok && setDone(showSuccess))} /> : null}
            {sso?.length ? <SsoButtons providers={sso} disabled={busy} /> : null}
            {onMagicLink ? <Button label={t.magicLink} glyph="mail" variant="quiet" disabled={busy} onPress={() => void magic()} /> : null}
            <Link lead={t.noAccount} label={t.createAccount} onPress={onSignUp} />
          </View>
        )
      }
    >
      {done ? (
        <AuthSuccess kind="signIn" />
      ) : (
        <>
          <AuthField label={t.email} kind="username" value={email} onChangeText={setEmail} placeholder={t.emailPlaceholder} error={errors.email} autoFocus returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} editable={!busy} />
          <PasswordField label={t.password} value={password} onChangeText={setPassword} error={errors.password} returnKeyType="go" onSubmitEditing={() => void submit()} inputRef={passwordRef} editable={!busy} />
          <View style={styles.forgot}>
            <Button label={t.forgot} variant="quiet" onPress={onForgot} />
          </View>
        </>
      )}
    </AuthLayout>
  );
}

// ---------------------------------------------------------------------------
// sign up
// ---------------------------------------------------------------------------

export type SignUpScreenProps = AuthScreenBase & {
  onSubmit(email: string, password: string): Promise<void>;
  sso?: readonly SsoProvider[];
  onSignIn(): void;
  /** Show the success mark after the account is made. Default true; pass false when the app goes on to CheckMailScreen. */
  showSuccess?: boolean;
};

export function SignUpScreen({ brand, mode, onSubmit, sso, onSignIn, showSuccess = true }: SignUpScreenProps) {
  const { locale } = useStruqTheme();
  const t = authCopy[locale];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [done, setDone] = useState(false);
  const { busy, failure, run } = useSubmit();
  const passwordRef = useRef<InputRef>(null);
  const submit = async () => {
    const next: { email?: string; password?: string } = {};
    if (!isEmail(email)) next.email = t.invalidEmail;
    if (password.length < 12) next.password = t.passwordShort;
    setErrors(next);
    if (next.email || next.password) return;
    Keyboard.dismiss();
    if (await run(() => onSubmit(email.trim(), password))) setDone(showSuccess);
  };
  return (
    <AuthLayout
      brand={brand}
      mode={mode}
      stageState={stageOf(isEmail(email), done)}
      title={done ? undefined : t.signUpTitle}
      lead={done ? undefined : t.signUpLead}
      banner={done ? null : <AuthBanner failure={failure} />}
      footer={done ? null : <Button label={t.signUp} variant="primary" size="lg" disabled={busy} onPress={() => void submit()} />}
      below={
        done ? null : (
          <View style={styles.below}>
            {sso?.length ? <AuthOr /> : null}
            {sso?.length ? <SsoButtons providers={sso} disabled={busy} /> : null}
            <Link lead={t.haveAccount} label={t.signIn} onPress={onSignIn} />
          </View>
        )
      }
    >
      {done ? (
        <AuthSuccess kind="signUp" />
      ) : (
        <>
          <AuthField label={t.email} kind="email" value={email} onChangeText={setEmail} placeholder={t.emailPlaceholder} error={errors.email} autoFocus returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} editable={!busy} />
          <View style={styles.stack}>
            <PasswordField label={t.newPassword} kind="newPassword" value={password} onChangeText={setPassword} error={errors.password} returnKeyType="go" onSubmitEditing={() => void submit()} inputRef={passwordRef} editable={!busy} />
            <PasswordMeter password={password} />
          </View>
        </>
      )}
    </AuthLayout>
  );
}

// ---------------------------------------------------------------------------
// forgotten password
// ---------------------------------------------------------------------------

export type ForgotPasswordScreenProps = AuthScreenBase & {
  defaultEmail?: string;
  /** Sends the link; the app then shows CheckMailScreen with the same address. */
  onSubmit(email: string): Promise<void>;
  onBack(): void;
};

export function ForgotPasswordScreen({ brand, mode, defaultEmail = "", onSubmit, onBack }: ForgotPasswordScreenProps) {
  const { locale } = useStruqTheme();
  const t = authCopy[locale];
  const [email, setEmail] = useState(defaultEmail);
  const [error, setError] = useState<string | undefined>();
  const { busy, failure, run } = useSubmit();
  const submit = async () => {
    if (!isEmail(email)) {
      setError(t.invalidEmail);
      return;
    }
    setError(undefined);
    Keyboard.dismiss();
    await run(() => onSubmit(email.trim()));
  };
  return (
    <AuthLayout
      brand={brand}
      mode={mode}
      stageState={stageOf(isEmail(email), false)}
      title={t.forgotTitle}
      lead={t.forgotLead}
      banner={<AuthBanner failure={failure} />}
      footer={<Button label={t.sendResetLink} variant="primary" size="lg" disabled={busy} onPress={() => void submit()} />}
      below={<Link label={t.backToSignIn} onPress={onBack} />}
    >
      <AuthField label={t.email} kind="email" value={email} onChangeText={setEmail} placeholder={t.emailPlaceholder} error={error} autoFocus returnKeyType="go" onSubmitEditing={() => void submit()} editable={!busy} />
    </AuthLayout>
  );
}

// ---------------------------------------------------------------------------
// check je mail
// ---------------------------------------------------------------------------

export type CheckMailScreenProps = AuthScreenBase & {
  email: string;
  onResend(): void | Promise<void>;
  onChangeAddress(): void;
  /** Default: the mail app (openMailApp). */
  onOpenMail?(): void;
};

export function CheckMailScreen({ brand, mode, email, onResend, onChangeAddress, onOpenMail }: CheckMailScreenProps) {
  const { locale } = useStruqTheme();
  const t = authCopy[locale];
  return (
    <AuthLayout
      brand={brand}
      mode={mode}
      stageState="sent"
      title={t.checkMailTitle}
      footer={<Button label={t.openMail} glyph="mail" variant="primary" size="lg" onPress={() => (onOpenMail ? onOpenMail() : void openMailApp())} />}
    >
      <CheckMailNotice email={email} onResend={onResend} onChangeAddress={onChangeAddress} />
    </AuthLayout>
  );
}

// ---------------------------------------------------------------------------
// one time code
// ---------------------------------------------------------------------------

export type CodeScreenProps = AuthScreenBase & {
  email: string;
  /** Resolves when the code is right; throws AuthError("wrong") for a wrong code, any other AuthError for the banner. */
  onVerify(code: string): Promise<void>;
  onResend(): void | Promise<void>;
  onChangeAddress(): void;
  success?: AuthSuccessKind;
};

export function CodeScreen({ brand, mode, email, onVerify, onResend, onChangeAddress, success = "signIn" }: CodeScreenProps) {
  const { locale } = useStruqTheme();
  const t = authCopy[locale];
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [done, setDone] = useState(false);
  const { busy, failure, run } = useSubmit();
  const { left, restart } = useCountdown(30);
  const verify = async (value: string) => {
    setWrong(false);
    let bad = false;
    const ok = await run(async () => {
      try {
        await onVerify(value);
      } catch (error) {
        if (toAuthFailure(error).kind === "wrong") bad = true;
        throw error;
      }
    });
    if (ok) {
      setDone(true);
    } else if (bad) {
      // A wrong code clears and names the cause. Every other value in the app stays.
      haptic("error");
      setWrong(true);
      setCode("");
    }
  };
  return (
    <AuthLayout
      brand={brand}
      mode={mode}
      stageState={stageOf(true, done)}
      title={done ? undefined : t.codeTitle}
      lead={done ? undefined : `${t.codeLead} ${email}.`}
      banner={done || wrong ? null : <AuthBanner failure={failure} />}
    >
      {done ? (
        <AuthSuccess kind={success} />
      ) : (
        <>
          <OtpField
            value={code}
            onChange={(v) => {
              setCode(v);
              if (wrong) setWrong(false);
            }}
            onComplete={(v) => void verify(v)}
            error={wrong ? t.codeWrong : undefined}
            disabled={busy}
            autoFocus
          />
          <View style={styles.actions}>
            <Button
              label={left > 0 ? t.resendIn(left) : t.resend}
              variant="secondary"
              disabled={left > 0 || busy}
              onPress={() => {
                restart();
                setCode("");
                setWrong(false);
                void onResend();
              }}
            />
            <Button label={t.changeAddress} variant="quiet" onPress={onChangeAddress} />
          </View>
        </>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  success: { gap: gap.row, alignItems: "flex-start", paddingVertical: space[6] },
  below: { gap: gap.panel },
  link: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: gap.tight },
  forgot: { alignItems: "flex-start" },
  stack: { gap: gap.control },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: gap.control, alignItems: "center" },
});
