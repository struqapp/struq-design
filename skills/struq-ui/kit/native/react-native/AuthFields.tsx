// struq-ui native kit (React Native): AuthFields.tsx
// Implements D-271 (fields carry the right autofill: username, current password, new password, one time code; the first field has
// focus; errors sit under their field and name cause and fix; a wrong field gets the danger ground and its message; the form keeps
// every value except a wrong code; the password meter shows strength as segments plus the word, never colour alone; the six box
// code field takes a paste into all boxes and completes on the sixth digit) and D-273 (no shake on a wrong field). Text is 16 on a
// touch screen so iOS never zooms (typeFieldCoarseSize). One hidden input sits under the six code boxes: that is what makes a
// paste, the iOS one time code suggestion and the Android SMS suggestion fill every box at once.

import { useRef, useState, type ReactNode, type Ref } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type ReturnKeyTypeOptions } from "react-native";
import type { InputRef } from "./a11y";
import { MIN_TARGET } from "./Button";
import { authCopy, passwordLevel } from "./authCopy";
import { Icon } from "./glyphs";
import { mix, useStruqTheme } from "./theme";
import { gap, lineWidth, radius, space, typeFieldCoarseSize } from "./tokens";

export type AuthFieldKind = "username" | "email" | "password" | "newPassword";

/** The platform autofill hints of each kind: textContentType on iOS, autoComplete (autofill hints) on Android. */
const KINDS = {
  username: { textContentType: "username", autoComplete: "username", keyboardType: "email-address" },
  email: { textContentType: "emailAddress", autoComplete: "email", keyboardType: "email-address" },
  password: { textContentType: "password", autoComplete: "current-password", keyboardType: "default" },
  newPassword: { textContentType: "newPassword", autoComplete: "new-password", keyboardType: "default" },
} as const;

export type AuthFieldProps = {
  label: string;
  value: string;
  onChangeText(value: string): void;
  kind?: AuthFieldKind;
  /** Names the cause and the fix. It sits under the field. */
  error?: string;
  hint?: string;
  placeholder?: string;
  /** "next" moves to the following field, "go" submits (Enter submits a sign in form, it is not a heavy confirm). */
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?(): void;
  autoFocus?: boolean;
  editable?: boolean;
  inputRef?: Ref<InputRef>;
  onFocus?(): void;
  onBlur?(): void;
  /** Something at the end of the box: the show toggle of a password. */
  trailing?: ReactNode;
  secure?: boolean;
};

export function AuthField({ label, value, onChangeText, kind = "email", error, hint, placeholder, returnKeyType, onSubmitEditing, autoFocus, editable = true, inputRef, onFocus, onBlur, trailing, secure }: AuthFieldProps) {
  const { c, d, text } = useStruqTheme();
  const [focused, setFocused] = useState(false);
  const k = KINDS[kind];
  const isSecret = kind === "password" || kind === "newPassword";
  const border = error ? c.danger : focused ? c.focus : c["line-control"];
  return (
    <View style={styles.field}>
      <Text style={text("label")}>{label}</Text>
      <View
        style={[
          styles.box,
          {
            minHeight: Math.max(MIN_TARGET, d.control),
            borderColor: border,
            borderWidth: focused || error ? lineWidth.focus : lineWidth.hairline,
            backgroundColor: error ? mix(c.danger, c["surface-0"], 0.9) : c["surface-0"],
          },
        ]}
      >
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholder={placeholder}
          placeholderTextColor={c["ink-faint"]}
          textContentType={k.textContentType}
          autoComplete={k.autoComplete}
          importantForAutofill="yes"
          keyboardType={k.keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          secureTextEntry={isSecret && secure !== false}
          returnKeyType={returnKeyType}
          enterKeyHint={returnKeyType === "go" ? "go" : returnKeyType === "next" ? "next" : undefined}
          onSubmitEditing={onSubmitEditing}
          submitBehavior={returnKeyType === "next" ? "submit" : "blurAndSubmit"}
          autoFocus={autoFocus}
          editable={editable}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          selectionColor={c.accent}
          style={[text("body"), styles.input, { fontSize: typeFieldCoarseSize, color: c.ink }]}
        />
        {trailing}
      </View>
      {error ? <FieldMessage tone="danger" message={error} /> : hint ? <Text style={text("meta")}>{hint}</Text> : null}
    </View>
  );
}

function FieldMessage({ tone, message }: { tone: "danger"; message: string }) {
  const { c, text } = useStruqTheme();
  return (
    <View style={styles.message} accessibilityLiveRegion="polite" accessible accessibilityLabel={message}>
      <View style={styles.messageGlyph}>
        <Icon glyph="error" size="sm" color={c[tone]} />
      </View>
      <Text style={[text("meta", { color: c[tone] }), styles.messageText]}>{message}</Text>
    </View>
  );
}

export type PasswordFieldProps = Omit<AuthFieldProps, "kind" | "trailing" | "secure"> & {
  /** "newPassword" asks the OS for a strong suggestion and offers to save it. */
  kind?: "password" | "newPassword";
};

/** A password field with a show toggle. The toggle is a text button so it never relies on an icon alone. */
export function PasswordField({ kind = "password", ...rest }: PasswordFieldProps) {
  const { c, locale, text } = useStruqTheme();
  const t = authCopy[locale];
  const [shown, setShown] = useState(false);
  return (
    <AuthField
      {...rest}
      kind={kind}
      secure={!shown}
      trailing={
        <Pressable accessibilityRole="button" accessibilityLabel={shown ? t.hidePassword : t.showPassword} accessibilityState={{ selected: shown }} onPress={() => setShown((s) => !s)} hitSlop={space[2]} style={styles.toggle}>
          <Text style={text("meta", { color: c["ink-muted"] })}>{(shown ? t.hidePassword : t.showPassword).split(" ")[0]}</Text>
        </Pressable>
      }
    />
  );
}

/** Four segments plus the word. 1 is danger, 2 warn, 3 and 4 ok; the glyph and the word say it too (D-029). */
export function PasswordMeter({ password }: { password: string }) {
  const { c, locale, text } = useStruqTheme();
  const t = authCopy[locale];
  const level = passwordLevel(password);
  const tone = level <= 1 ? c.danger : level === 2 ? c.warn : c.ok;
  const glyph = level <= 1 ? "error" : level === 2 ? "warning" : "check";
  if (level === 0) return <Text style={text("meta")}>{t.passwordRule}</Text>;
  const word = t.strength[level - 1] ?? "";
  return (
    <View style={styles.meter} accessible accessibilityRole="progressbar" accessibilityLabel={`${t.strengthLabel}: ${word}`} accessibilityValue={{ min: 0, max: 4, now: level }} accessibilityLiveRegion="polite">
      <View style={styles.segments}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.segment, { backgroundColor: i <= level ? tone : c["muted-fill"] }]} />
        ))}
      </View>
      <View style={styles.meterWord}>
        <Icon glyph={glyph} size="sm" color={tone} />
        <Text style={text("meta", { color: tone })}>{`${t.strengthLabel}: ${word}`}</Text>
      </View>
    </View>
  );
}

export type OtpFieldProps = {
  value: string;
  /** Only digits, at most `length` of them. */
  onChange(value: string): void;
  /** Runs once, on the sixth digit, whether it was typed, pasted or filled by the OS. */
  onComplete(code: string): void;
  length?: number;
  /** Names the cause and the fix: "Die code klopt niet." The parent clears `value` (a wrong code clears). */
  error?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  onFocus?(): void;
  onBlur?(): void;
};

/**
 * Six boxes over ONE hidden text input: a paste, the iOS suggestion above the keyboard (textContentType oneTimeCode) and the Android
 * suggestion (autoComplete sms-otp) all arrive as one change and fill every box. The SMS Retriever API, which reads the message
 * without a permission, needs a native module (the README says which); this field takes whatever the keyboard offers.
 */
export function OtpField({ value, onChange, onComplete, length = 6, error, autoFocus, disabled, onFocus, onBlur }: OtpFieldProps) {
  const { c, locale, text } = useStruqTheme();
  const t = authCopy[locale];
  const input = useRef<InputRef>(null);
  const [focused, setFocused] = useState(false);
  const last = useRef("");
  const digits = value.slice(0, length);
  const active = Math.min(digits.length, length - 1);
  const handle = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, length);
    onChange(next);
    // Complete once per full code: typing the sixth digit, pasting all six, or an OS fill.
    if (next.length === length && last.current !== next) {
      last.current = next;
      onComplete(next);
    } else if (next.length < length) {
      last.current = "";
    }
  };
  return (
    <View style={styles.field}>
      <Pressable accessible={false} onPress={() => input.current?.focus()} style={styles.boxes}>
        {Array.from({ length }, (_, i) => {
          const on = focused && i === active && !disabled;
          return (
            <View
              key={i}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={[
                styles.digit,
                {
                  borderColor: error ? c.danger : on ? c.focus : c["line-control"],
                  borderWidth: on || error ? lineWidth.focus : lineWidth.hairline,
                  backgroundColor: error ? mix(c.danger, c["surface-0"], 0.9) : c["surface-0"],
                },
              ]}
            >
              <Text style={text("figure")}>{digits[i] ?? ""}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={digits}
          onChangeText={handle}
          accessibilityLabel={t.codeField}
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          importantForAutofill="yes"
          keyboardType="number-pad"
          inputMode="numeric"
          autoCorrect={false}
          spellCheck={false}
          caretHidden
          editable={!disabled}
          autoFocus={autoFocus}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          style={styles.hidden}
        />
      </Pressable>
      {error ? <FieldMessage tone="danger" message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: gap.tight, minWidth: 0 },
  box: { flexDirection: "row", alignItems: "center", borderRadius: radius.sm, paddingHorizontal: space[3], gap: space[2] },
  input: { flex: 1, minWidth: 0, paddingVertical: space[2] },
  message: { flexDirection: "row", alignItems: "flex-start", gap: gap.tight },
  messageGlyph: { paddingTop: space[1] },
  messageText: { flex: 1 },
  toggle: { minHeight: MIN_TARGET, justifyContent: "center", paddingHorizontal: space[1] },
  meter: { gap: gap.tight },
  segments: { flexDirection: "row", gap: gap.tight },
  segment: { flex: 1, height: space[1], borderRadius: radius.pill },
  meterWord: { flexDirection: "row", alignItems: "center", gap: gap.tight },
  boxes: { flexDirection: "row", gap: gap.control, justifyContent: "space-between" },
  digit: { flex: 1, minWidth: 0, maxWidth: space[12] + space[2], height: space[12] + space[2], borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  hidden: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, opacity: 0.011, color: "transparent" },
});
