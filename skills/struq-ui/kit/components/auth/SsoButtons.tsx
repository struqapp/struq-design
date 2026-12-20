// struq-ui kit: components/auth/SsoButtons.tsx
// Implements D-271. Single sign-on buttons with the provider's brand mark (brands/BrandMarks.tsx, the one folder with a raw-colour
// waiver), secondary style, one per provider, "Doorgaan met Google". A pending provider keeps its label and width (D-092); the
// others wait with a reason. The handlers are the app's: this file knows no auth provider.

import { Button } from "../Button";
import { Icon } from "../Icon";
import { cx, useLocale } from "../util";
import { BRAND_MARKS, type BrandId } from "./brands/BrandMarks";
import { authCopy } from "./copy";

export type SsoProvider = BrandId;

export type SsoButtonsProps = {
  providers?: readonly SsoProvider[];
  onSelect(provider: SsoProvider): void;
  /** The provider whose redirect is under way. */
  pending?: SsoProvider | null;
  className?: string;
};

export function SsoButtons({ providers = ["google", "microsoft", "apple"], onSelect, pending = null, className }: SsoButtonsProps) {
  const t = authCopy[useLocale()];
  const label: Record<SsoProvider, string> = { google: t.withGoogle, microsoft: t.withMicrosoft, apple: t.withApple };
  const short: Record<SsoProvider, string> = { google: "Google", microsoft: "Microsoft", apple: "Apple" };
  return (
    <div className={cx("auth-sso", className)} role="group" aria-label={t.or}>
      {providers.map((p) => {
        const Mark = BRAND_MARKS[p];
        const busy = pending === p;
        const blocked = pending !== null && !busy;
        return (
          <button
            key={p}
            type="button"
            className="btn ctl auth-sso-btn"
            data-variant="secondary"
            data-provider={p}
            aria-label={label[p]}
            aria-busy={busy || undefined}
            aria-disabled={blocked || undefined}
            onClick={(e) => (busy || blocked ? e.preventDefault() : onSelect(p))}
          >
            <span className="btn-icon">{busy ? <Icon glyph="loader" size="md" /> : <Mark />}</span>
            <span className="btn-label">{short[p]}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * A passkey, when the browser can make one: a quiet button with the key glyph. It is quieter than the providers on purpose: most people
 * never need it, and the email field also offers a saved passkey through autocomplete="username webauthn".
 */
export function PasskeyButton({ onPasskey, pending, supported }: { onPasskey(): void; pending?: boolean; supported?: boolean }) {
  const t = authCopy[useLocale()];
  const can = supported ?? (typeof window !== "undefined" && "PublicKeyCredential" in window);
  if (!can) return null;
  return (
    <Button variant="quiet" glyph="key" pending={pending} className="auth-passkey" onClick={onPasskey}>
      {t.withPasskey}
    </Button>
  );
}

/** "Stuur me een inloglink": the sign-in link, one of the ways in under the primary. */
export function SignInLinkButton({ onSend, pending }: { onSend(): void; pending?: boolean }) {
  const t = authCopy[useLocale()];
  return (
    <Button variant="quiet" glyph="mail" pending={pending} className="auth-passkey" onClick={onSend}>
      {t.withLink}
    </Button>
  );
}

/** The divider between the form and the other ways in: a hairline, the word, a hairline. */
export function AuthDivider({ children }: { children?: string }) {
  const t = authCopy[useLocale()];
  return (
    <div className="auth-divider t-meta" role="separator">
      <span>{children ?? t.or}</span>
    </div>
  );
}
