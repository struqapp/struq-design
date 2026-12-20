// struq-ui kit: components/auth/ResendLink.tsx
// Implements D-271. "Opnieuw sturen over 30 s", then the link. The words reserve the width of the longest one, so the
// countdown ticking never moves the button beside it (D-092). The seconds are not announced every tick; the screen reader hears
// the sentence once and the link when it arrives.

import { useCallback, useEffect, useState } from "react";
import { useLocale } from "../util";
import { authCopy } from "./copy";

export type ResendLinkProps = {
  /** The wait, in seconds. Default 30. */
  seconds?: number;
  /** Send again. A rejected promise leaves the link in place. */
  onResend(): void | Promise<void>;
  /** Start counting at once. Default true: the mail was just sent. */
  startCounting?: boolean;
};

export function ResendLink({ seconds = 30, onResend, startCounting = true }: ResendLinkProps) {
  const t = authCopy[useLocale()];
  const [left, setLeft] = useState(startCounting ? seconds : 0);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);
  const again = useCallback(async () => {
    try {
      await onResend();
      setSent(true);
      setLeft(seconds);
      window.setTimeout(() => setSent(false), 2400);
    } catch {
      /* the screen's own banner says what went wrong */
    }
  }, [onResend, seconds]);
  const counting = left > 0;
  const text = counting ? (sent ? t.resent : t.resendIn(left)) : t.resend;
  return (
    <span className="auth-resend">
      {counting ? (
        <span className="t-meta auth-resend-wait" role="timer" aria-live="off">
          <span className="auth-resend-ghost" aria-hidden="true">{t.resendIn(seconds)}</span>
          <span className="auth-resend-text">{text}</span>
        </span>
      ) : (
        <button type="button" className="ctl auth-link t-body" onClick={again}>
          <span className="auth-resend-ghost" aria-hidden="true">{t.resendIn(seconds)}</span>
          <span className="auth-resend-text">{text}</span>
        </button>
      )}
    </span>
  );
}
