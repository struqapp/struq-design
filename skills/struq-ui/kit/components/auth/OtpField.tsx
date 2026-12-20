// struq-ui kit: components/auth/OtpField.tsx
// Implements D-271. Six boxes for a one-time code. Paste fills all of them; the sixth digit completes the code; arrows and
// Backspace move between boxes; the first box carries autocomplete="one-time-code" so a phone offers the code from the message;
// inputMode is numeric so a phone shows the number pad. A wrong code is cleared by the screen (it passes value ""), and the
// message under the boxes names the cause and the fix. The boxes read left to right in any writing direction.

import { useEffect, useId, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { Icon } from "../Icon";
import { cx, useLocale } from "../util";
import { authCopy } from "./copy";

const LENGTH = 6;

export type OtpFieldProps = {
  value: string;
  onChange(value: string): void;
  /** Called once with all six digits, on the sixth or on a paste. */
  onComplete?(code: string): void;
  /** The cause and the fix, under the boxes. */
  error?: string;
  disabled?: boolean;
  /** Focus the first empty box on mount and whenever the value is cleared. Default true. */
  autoFocus?: boolean;
  label?: string;
  className?: string;
};

export function OtpField({ value, onChange, onComplete, error, disabled, autoFocus = true, label, className }: OtpFieldProps) {
  const t = authCopy[useLocale()];
  const id = useId();
  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  const digits = value.replace(/\D/g, "").slice(0, LENGTH);

  const focusAt = (i: number) => boxes.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();

  useEffect(() => {
    if (autoFocus && digits.length === 0 && !disabled) boxes.current[0]?.focus({ preventScroll: true });
  }, [autoFocus, digits.length === 0, disabled]);

  const commit = (next: string, focus: number) => {
    const clean = next.replace(/\D/g, "").slice(0, LENGTH);
    onChange(clean);
    if (clean.length === LENGTH) onComplete?.(clean);
    else focusAt(focus);
  };

  const input = (i: number, raw: string) => {
    const typed = raw.replace(/\D/g, "");
    if (!typed) {
      commit(digits.slice(0, i) + digits.slice(i + 1), i);
      return;
    }
    // A phone fills the first box with the whole code from a message: treat more than one digit as a paste.
    const next = typed.length > 1 ? typed : digits.slice(0, i) + typed + digits.slice(i + 1);
    commit(next, typed.length > 1 ? LENGTH : i + 1);
  };

  const key = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(i + 1);
    } else if (e.key === "Backspace" && !digits[i]) {
      e.preventDefault();
      if (i > 0) commit(digits.slice(0, i - 1) + digits.slice(i), i - 1);
    }
  };

  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    commit(text, LENGTH);
  };

  return (
    <div className={cx("field-wrap", "auth-otp", className)} data-invalid={error ? "" : undefined}>
      <span className="sr-only" id={`${id}-label`}>{label ?? t.code}</span>
      <div className="auth-otp-boxes" role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-message`} dir="ltr">
        {Array.from({ length: LENGTH }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            className="field auth-otp-box t-title t-num"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={i === 0 ? LENGTH : 1}
            value={digits[i] ?? ""}
            disabled={disabled}
            aria-label={t.digit(i + 1, LENGTH)}
            aria-invalid={error ? true : undefined}
            onChange={(e) => input(i, e.target.value)}
            onKeyDown={(e) => key(i, e)}
            onPaste={paste}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      <p id={`${id}-message`} className="field-message t-meta" role={error ? "alert" : undefined}>
        {error ? <Icon glyph="error" size="xs" /> : null}
        <span>{error ?? ""}</span>
      </p>
    </div>
  );
}
