// struq-ui kit: components/auth/AuthNotice.tsx
// Implements D-271. "Check je mail": a 32px glyph above the title, a title, the address in strong, the resend with its countdown at the start of one meta row and "Ander adres" at its end, "Code invoeren" as a full-width
// secondary button and, on a touch device, "Mail openen" as the primary. It is one calm column, centred in the form slot; nothing else competes.

import type { ReactNode } from "react";
import { Button } from "../Button";
import { Icon } from "../Icon";
import { useCoarsePointer, useLocale } from "../util";
import { authCopy } from "./copy";
import { AuthLink } from "./AuthForm";
import { ResendLink } from "./ResendLink";

export type AuthNoticeProps = {
  /** The address the mail went to, set in strong. */
  address: string;
  /** Defaults to the "Check je mail" title and sentence; pass your own words to reuse the screen for another mail. */
  title?: string;
  lead?: ReactNode;
  onResend(): void | Promise<void>;
  onChangeAddress(): void;
  /** The mail app on a touch device: a mailto link or the app's own deep link. Default opens the system mail app. */
  mailHref?: string;
  /** An account-level banner, same slot as AuthForm. */
  banner?: ReactNode;
  /** More links at the foot, after the resend and the change of address: "Code invoeren". */
  links?: ReactNode;
  /** A full-width secondary action under the mail button: "Code invoeren". On a phone it is the second action after "Mail openen". */
  codeAction?: { label: string; run(): void };
};

export function AuthNotice({ address, title, lead, onResend, onChangeAddress, mailHref = "mailto:", banner, links, codeAction }: AuthNoticeProps) {
  const t = authCopy[useLocale()];
  const coarse = useCoarsePointer();
  const [a, b, c] = t.notice.lead(address);
  return (
    <div className="auth-form auth-notice" role="status" data-auth-notice="">
      <div className="auth-banner-slot">{banner}</div>
      <header className="auth-head">
        <span className="auth-head-glyph" aria-hidden="true"><Icon glyph="mail" size="2xl" /></span>
        <h1 className="auth-title t-display" data-budget="title">{title ?? t.notice.title}</h1>
        <p className="auth-lead t-body">{lead ?? <>{a}<strong className="auth-address">{b}</strong>{c}</>}</p>
        <p className="t-meta auth-notice-hint">{t.notice.hint}</p>
      </header>
      <div className="auth-actions">
        {coarse ? (
          <a className="btn ctl auth-primary" data-variant="primary" data-fill="primary" href={mailHref}>
            <span className="btn-icon"><Icon glyph="mail" size="md" /></span>
            <span className="btn-label" data-budget="button">{t.openMail}</span>
          </a>
        ) : null}
        {codeAction ? (
          <Button variant="secondary" className="auth-primary" onClick={codeAction.run}>
            {codeAction.label}
          </Button>
        ) : null}
      </div>
      <footer className="auth-meta-row t-meta">
        <ResendLink onResend={onResend} />
        <AuthLink href="#adres" onSelect={onChangeAddress} quiet>{t.changeAddress}</AuthLink>
      </footer>
      {links ? <footer className="auth-links">{links}</footer> : null}
    </div>
  );
}
