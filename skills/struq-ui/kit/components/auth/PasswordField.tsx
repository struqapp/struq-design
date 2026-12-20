// struq-ui kit: components/auth/PasswordField.tsx
// Implements D-271. A password field with the Field anatomy (label, reserved message line, danger ground on error), a show and
// hide toggle as an icon button with aria-label and tooltip, and a caps lock notice that says so before the first wrong try.
// autocomplete is current-password for sign-in and new-password for sign-up and reset, so a password manager fills the right one.

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../Icon";
import { IconButton } from "../IconButton";
import { cx, useLocale } from "../util";
import { authCopy } from "./copy";

export type PasswordFieldProps = {
  label?: string;
  value: string;
  onChange(value: string): void;
  onBlur?(): void;
  name?: string;
  autoComplete?: "current-password" | "new-password";
  /** The cause and the fix, under the field. */
  error?: string;
  /** A hint on the message line while there is no error: "Minimaal 8 tekens". */
  hint?: string;
  /** At the end of the label row, in the meta role: "Wachtwoord vergeten". It follows the input in the DOM (so Tab goes email, password, then this link) and is placed beside the label with grid areas. */
  labelAction?: ReactNode;
  inputRef?: (el: HTMLInputElement | null) => void;
  className?: string;
};

export function PasswordField({ label, value, onChange, onBlur, name = "password", autoComplete = "current-password", error, hint, labelAction, inputRef, className }: PasswordFieldProps) {
  const locale = useLocale();
  const t = authCopy[locale];
  const id = useId();
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const messageId = `${id}-message`;
  const keys = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  const showCaps = caps && !error;
  return (
    <div className={cx("field-wrap", "auth-pw", className)} data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className="field-label t-label auth-pw-label">{label ?? t.password}</label>
      <div className="auth-pw-box">
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          className="field"
          value={value}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          ref={inputRef}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => {
            setCaps(false);
            onBlur?.();
          }}
          onKeyDown={keys}
          onKeyUp={keys}
        />
        <IconButton glyph={shown ? "hide" : "show"} label={shown ? t.hidePassword : t.showPassword} size="lg" pressed={shown} className="auth-pw-toggle" onClick={() => setShown((s) => !s)} />
      </div>
      {labelAction ? <span className="auth-pw-action">{labelAction}</span> : null}
      <p id={messageId} className="field-message t-meta" role={error ? "alert" : undefined}>
        {error ? <Icon glyph="error" size="xs" /> : showCaps ? <Icon glyph="warning" size="xs" /> : null}
        <span>{error ?? (showCaps ? t.capsLock : hint) ?? ""}</span>
      </p>
    </div>
  );
}
