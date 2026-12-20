// struq-ui native kit (React Native): AuthParts.tsx
// Implements D-271: the failures (wrong details, locked with the time to wait, too many tries, offline, session expired) as ONE
// banner above the form that names cause and fix (an account level failure is never a field error), SSO buttons with the provider's
// brand mark as a plain image asset the app supplies, and the "Check je mail" notice: the address in strong, a resend with a
// countdown, change the address, open the mail app. Provider agnostic: a handler that fails throws an `AuthError`.

import { useCallback, useEffect, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { MIN_TARGET, Button } from "./Button";
import { authCopy, type AuthFailureKind } from "./authCopy";
import { Icon } from "./glyphs";
import type { GlyphName } from "./meanings";
import { mix, useStruqTheme } from "./theme";
import { gap, lineWidth, radius, space } from "./tokens";

/** What a failed handler throws. `minutes` is the time to wait for "locked". */
export class AuthError extends Error {
  kind: AuthFailureKind;
  minutes?: number;
  constructor(kind: AuthFailureKind, minutes?: number) {
    super(kind);
    this.name = "AuthError";
    this.kind = kind;
    this.minutes = minutes;
  }
}

export type AuthFailure = { kind: AuthFailureKind; minutes?: number };

/** Maps anything a provider threw to a failure the banner can name. A network error is offline; anything else is wrong details. */
export function toAuthFailure(error: unknown): AuthFailure {
  if (error instanceof AuthError) return { kind: error.kind, minutes: error.minutes };
  if (error instanceof TypeError && /network|fetch|offline/i.test(error.message)) return { kind: "offline" };
  return { kind: "wrong" };
}

const FAILURE_GLYPH: Record<AuthFailureKind, GlyphName> = { wrong: "error", locked: "lock", tooMany: "timer", offline: "offline", expired: "history" };

/** One banner above the form: a glyph, what happened in strong, what to do in meta. */
export function AuthBanner({ failure }: { failure: AuthFailure | null }) {
  const { c, locale, text } = useStruqTheme();
  if (!failure) return null;
  const t = authCopy[locale];
  const tone = failure.kind === "wrong" || failure.kind === "locked" ? c.danger : c.warn;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      accessible
      accessibilityLabel={`${t.failureTitle[failure.kind]}. ${t.failureBody(failure.kind, failure.minutes)}`}
      style={[styles.banner, { backgroundColor: mix(tone, c["surface-1"], 0.88), borderColor: tone }]}
    >
      <View style={styles.bannerGlyph}>
        <Icon glyph={FAILURE_GLYPH[failure.kind]} size="lg" color={tone} />
      </View>
      <View style={styles.bannerText}>
        <Text style={text("strong")}>{t.failureTitle[failure.kind]}</Text>
        <Text style={text("meta", { color: c["ink-muted"] })}>{t.failureBody(failure.kind, failure.minutes)}</Text>
      </View>
    </View>
  );
}

export type SsoProvider = {
  id: string;
  /** "Google", "Apple": printed as "Doorgaan met Google". */
  label: string;
  /** The brand mark as a plain image asset (require("./google.png")) the app supplies in the provider's own artwork. */
  mark: ImageSourcePropType;
  onPress(): void;
};

export function SsoButtons({ providers, disabled }: { providers: readonly SsoProvider[]; disabled?: boolean }) {
  const { c, d, locale, text, ground } = useStruqTheme();
  const t = authCopy[locale];
  return (
    <View style={styles.sso}>
      {providers.map((p) => (
        <Pressable
          key={p.id}
          accessibilityRole="button"
          accessibilityLabel={t.continueWith(p.label)}
          accessibilityState={{ disabled: !!disabled }}
          disabled={disabled}
          onPress={p.onPress}
          style={({ pressed }) => [styles.ssoButton, { minHeight: Math.max(MIN_TARGET, d.control), borderColor: c["line-control"], backgroundColor: pressed ? ground("surface-1", "press") : "transparent" }]}
        >
          <Image source={p.mark} style={styles.mark} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text numberOfLines={1} style={text("strong", { color: disabled ? c["ink-disabled"] : c.ink })}>{t.continueWith(p.label)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A hairline with "of" in the middle, between the form and the other ways in. */
export function AuthOr() {
  const { c, locale, text } = useStruqTheme();
  return (
    <View style={styles.or} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.rule, { backgroundColor: c.line }]} />
      <Text style={text("meta")}>{authCopy[locale].or}</Text>
      <View style={[styles.rule, { backgroundColor: c.line }]} />
    </View>
  );
}

/** Counts down from `seconds` to 0, once a second. `restart()` starts it over. */
export function useCountdown(seconds: number): { left: number; restart(): void } {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  const restart = useCallback(() => setLeft(seconds), [seconds]);
  return { left, restart };
}

/**
 * Opens the mail app. iOS has the `message://` scheme for the inbox; Android has no URL for the inbox, so it opens the default mail
 * app with `mailto:` (an app that wants the exact inbox adds a module such as react-native-email-link and passes its own `onOpenMail`).
 */
export async function openMailApp(): Promise<boolean> {
  try {
    await Linking.openURL(Platform.OS === "ios" ? "message://" : "mailto:");
    return true;
  } catch {
    return false;
  }
}

export type CheckMailNoticeProps = {
  email: string;
  /** Runs when a new mail is asked for; the countdown starts over. */
  onResend(): void | Promise<void>;
  onChangeAddress(): void;
  resendSeconds?: number;
};

/** The body of "Check je mail": the address in strong, what to do next, resend with its countdown and change the address. */
export function CheckMailNotice({ email, onResend, onChangeAddress, resendSeconds = 30 }: CheckMailNoticeProps) {
  const { c, locale, text } = useStruqTheme();
  const t = authCopy[locale];
  const { left, restart } = useCountdown(resendSeconds);
  const [sent, setSent] = useState(false);
  return (
    <View style={styles.notice}>
      <View style={[styles.mail, { backgroundColor: c["muted-fill"] }]}>
        <Icon glyph="mail" size="2xl" color={c.ink} />
      </View>
      <Text style={text("body")}>
        {`${t.checkMailLead} `}
        <Text style={text("strong")}>{email}</Text>
        {"."}
      </Text>
      <Text style={text("meta")}>{t.checkMailNext}</Text>
      <View style={styles.actions}>
        <Button
          label={left > 0 ? t.resendIn(left) : t.resend}
          variant="secondary"
          disabled={left > 0}
          onPress={() => {
            setSent(true);
            restart();
            void onResend();
          }}
        />
        <Button label={t.changeAddress} variant="quiet" onPress={onChangeAddress} />
      </View>
      {sent && left > 0 ? <Text style={text("meta", { color: c.ok })} accessibilityLiveRegion="polite">{t.resent}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", gap: gap.row, padding: space[3], borderRadius: radius.sm, borderWidth: lineWidth.hairline },
  bannerGlyph: { paddingTop: 1 },
  bannerText: { flex: 1, gap: 2 },
  sso: { gap: gap.control },
  ssoButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: gap.row, borderRadius: radius.sm, borderWidth: lineWidth.hairline, paddingHorizontal: space[4] },
  mark: { width: space[5], height: space[5] },
  or: { flexDirection: "row", alignItems: "center", gap: gap.row },
  rule: { flex: 1, height: lineWidth.hairline },
  notice: { gap: gap.row, alignItems: "flex-start" },
  mail: { width: space[12], height: space[12], borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: gap.control, alignItems: "center" },
});
