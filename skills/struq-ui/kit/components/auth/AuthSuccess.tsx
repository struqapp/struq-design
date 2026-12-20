// struq-ui kit: components/auth/AuthSuccess.tsx
// Implements D-271 and D-272. The success mark of a sign-in: the check draws in 240ms (--dur-surface), then the greeting.
// The reveal waits for the check to finish before the stage becomes the dashboard. Reduced motion shows the check at once.

import { useLocale } from "../util";
import { authCopy } from "./copy";

export type AuthSuccessProps = {
  /** The first name for the greeting. */
  name: string;
  /** Replaces the greeting, for a screen that reuses the mark ("Account aangemaakt"). */
  title?: string;
};

export function AuthSuccess({ name, title }: AuthSuccessProps) {
  const t = authCopy[useLocale()];
  return (
    <div className="auth-form auth-success" role="status" data-auth-success="">
      <div className="auth-banner-slot" />
      <header className="auth-head">
        <svg className="auth-check auth-head-glyph" viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
          <circle className="auth-check-ring" cx="20" cy="20" r="18" />
          <path className="auth-check-tick" d="M11.5 20.5l6 6 11-12.5" pathLength={1} />
        </svg>
        <h1 className="auth-title t-display" data-budget="title">{title ?? t.welcomeBack(name)}</h1>
        <p className="auth-lead t-body">{t.signingIn}</p>
      </header>
    </div>
  );
}
