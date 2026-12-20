// struq-ui kit: components/auth/AuthLayout.tsx
// Implements D-271 and D-277. Two layouts for the screens that come before the app.
//   split  the brand stage on the start side (about 55 percent) and the form column on the end side, the form at most 22rem
//          wide and centred in its column.
//   full   the form centred at 24rem on a raised card, the stage behind it at faint contrast.
// The stage floor is drawn in the sidebar's surface (s-1) and the column is the canvas (s-0), so the reveal can contract the floor
// into the sidebar while the column, already the canvas, only fades its content. Forms use comfortable density whatever the app's.
// Below lg the split is one column with a compact stage strip on top. On a phone the strip is the wordmark alone, the form fills
// the screen (dvh, and interactive-widget in the viewport meta) and its primary button lands in the thumb zone inside the safe area.
// The layout never scrolls the document; a long form scrolls inside its column. CSS lives in kit.css under "Auth".

import type { ReactNode } from "react";

export type AuthLayoutProps = {
  variant?: "split" | "full";
  /** The stage: an AuthStage. */
  stage: ReactNode;
  /** The form slot: an AuthForm, an AuthNotice or an AuthSuccess. */
  children: ReactNode;
  /** The accessible name of the form column. */
  label?: string;
  /** Lay out inside its parent instead of over the whole window (the gallery frames, a docs preview). */
  contained?: boolean;
  className?: string;
};

export function AuthLayout({ variant = "split", stage, children, label, contained, className }: AuthLayoutProps) {
  return (
    <div className={["auth-layout", className].filter(Boolean).join(" ")} data-auth-layout="" data-variant={variant} data-density="comfortable" data-contained={contained ? "" : undefined}>
      <div className="auth-backdrop s-0" data-auth-backdrop="" aria-hidden="true" />
      <div className="auth-grid">
        <div className="auth-stagebox" data-auth-stagebox="">
          <div className="auth-stage-floor s-1" data-auth-floor="" aria-hidden="true" />
          {stage}
        </div>
        <main className="auth-column s-0" id="auth-main" data-auth-column="" aria-label={label}>
          <div className="auth-form-wrap" data-auth-form="">{children}</div>
        </main>
      </div>
    </div>
  );
}
