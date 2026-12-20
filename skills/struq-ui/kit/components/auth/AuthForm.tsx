// struq-ui kit: components/auth/AuthForm.tsx
// Implements D-271. The form column's content: a title, one lead line, an account-level banner slot, the fields, one primary
// action, the secondary ways in (SSO, passkey) and the links. Enter submits (a sign-in form is not a heavy confirm, D-267), the
// first field has focus on a fine pointer, and the banner slot is always mounted at a reserved height so a failure pushes nothing
// (D-092). An error under a field names cause and fix; an account-level failure is one banner above the form (D-271).

import { useEffect, useRef, type FormEvent, type MouseEvent, type ReactNode } from "react";
import type { GlyphName } from "../../meanings";
import { Button } from "../Button";
import { Mark } from "../StatusGlyph";
import { cx, useFinePointer } from "../util";

export type AuthBannerMeaning = "unreachable" | "unauthorised" | "rejected" | "stale";

/** The account-level failure: one line with its status glyph, above the form. Pass nothing while all is well; the slot stays. */
export function AuthBanner({ meaning = "rejected", children }: { meaning?: AuthBannerMeaning; children?: string | null }) {
  return (
    <div className="auth-banner" role="alert" data-on={children ? "" : undefined} data-meaning={children ? meaning : undefined}>
      {children ? (
        <>
          <Mark meaning={meaning} showWord={false} />
          <span className="t-meta auth-banner-text">{children}</span>
        </>
      ) : null}
    </div>
  );
}

export type AuthFormProps = {
  /** At most 8 words. */
  title: string;
  /** One line under the title. */
  lead?: ReactNode;
  /** An AuthBanner, or nothing. */
  banner?: ReactNode;
  /** The fields. */
  children?: ReactNode;
  /** The one primary action: a verb. Pending keeps its label and width (D-092). */
  primary: { label: string; pending?: boolean; glyph?: GlyphName; disabledReason?: string };
  /** The secondary ways in, under the primary: SsoButtons, PasskeyButton. */
  alternatives?: ReactNode;
  /** The links at the foot: forgotten password, create an account. */
  links?: ReactNode;
  onSubmit(): void;
  /** Focus the first field on mount. Default true on a fine pointer; a phone does not pop its keyboard on arrival. */
  autoFocus?: boolean;
  className?: string;
};

export function AuthForm({ title, lead, banner, children, primary, alternatives, links, onSubmit, autoFocus = true, className }: AuthFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const fine = useFinePointer();
  useEffect(() => {
    if (!autoFocus || !fine) return;
    form.current?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled])")?.focus({ preventScroll: true });
  }, [autoFocus, fine, title]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!primary.pending) onSubmit();
  };
  return (
    <form ref={form} className={cx("auth-form", className)} noValidate onSubmit={submit} aria-labelledby="auth-title" data-auth-form-body="">
      <div className="auth-banner-slot">{banner}</div>
      <header className="auth-head">
        <h1 className="auth-title t-display" id="auth-title" data-budget="title">{title}</h1>
        {lead ? <p className="auth-lead t-body">{lead}</p> : null}
      </header>
      <div className="auth-fields">{children}</div>
      <div className="auth-actions">
        <Button variant="primary" type="submit" glyph={primary.glyph} pending={primary.pending} disabledReason={primary.disabledReason} className="auth-primary">
          {primary.label}
        </Button>
        {alternatives ? <div className="auth-alternatives">{alternatives}</div> : null}
      </div>
      {links ? <footer className="auth-links">{links}</footer> : null}
    </form>
  );
}

/** A text link of the form: a real anchor, so it opens in a new tab, and a plain click goes through `onSelect`. */
export function AuthLink({ href, onSelect, children, quiet }: { href: string; onSelect?(): void; children: ReactNode; quiet?: boolean }) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onSelect || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onSelect();
  };
  return (
    <a href={href} className={cx("ctl", "auth-link", "t-body", quiet && "auth-link-quiet")} onClick={click}>
      {children}
    </a>
  );
}

/** The two quiet lines at the foot of a form: a question in muted ink and the link that answers it. */
export function AuthSwitch({ question, children }: { question: string; children: ReactNode }) {
  return (
    <p className="auth-switch t-body">
      <span className="auth-switch-q">{question}</span> {children}
    </p>
  );
}
