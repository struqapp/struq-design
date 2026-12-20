// Screen F, "Inloggen": the screens before the app (D-271 to D-274), shown as framed previews. The split and the full layout, the
// "Check je mail" notice, the one-time code and the success mark, each in a frame that lays the real AuthLayout out inside itself.
// The fixture shows on the sign-in: loading is the sending state, the others are the banner or the field error each failure gets.
import "./inloggen.css";
import {
  AuthBanner, AuthDivider, AuthForm, AuthLayout, AuthLink, AuthNotice, AuthStage, AuthSuccess, AuthSwitch, Field, SignInLinkButton, OtpField, PasskeyButton, PasswordField, SsoButtons, authCopy, stageTiles, useLocale,
  type AuthBannerMeaning,
} from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";

export const SIGNIN_FIXTURES: readonly FixtureId[] = ["normal", "loading", "unreachable", "unauthorised", "rejected"];

const noop = () => undefined;
const ADDRESS = "sanne@voorbeeld.nl";

function Frame({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <figure className="gx-auth-item" data-wide={wide ? "" : undefined}>
      <figcaption className="t-label">{label}</figcaption>
      <div className="gx-auth-frame">{children}</div>
    </figure>
  );
}

function Stage() {
  return <AuthStage appName="Studio Noord" promise="Alles wat telt, in één blik." tiles={stageTiles} answer="idle" />;
}

function SignIn({ fixture }: { fixture: FixtureId }) {
  const t = authCopy[useLocale()];
  const banner: { meaning: AuthBannerMeaning; text: string } | null =
    fixture === "unauthorised" ? { meaning: "unauthorised", text: t.errors.locked(4) } : fixture === "unreachable" ? { meaning: "unreachable", text: t.errors.offline } : null;
  return (
    <AuthForm
      title={t.signIn.title}
      lead={t.signIn.lead}
      autoFocus={false}
      banner={<AuthBanner meaning={banner?.meaning}>{banner?.text ?? null}</AuthBanner>}
      primary={{ label: t.signIn.primary, pending: fixture === "loading" }}
      onSubmit={noop}
      alternatives={
        <>
          <AuthDivider />
          <SsoButtons pending={null} onSelect={noop} />
          <PasskeyButton pending={false} onPasskey={noop} />
          <SignInLinkButton pending={false} onSend={noop} />
        </>
      }
      links={
        <>
          <AuthSwitch question={t.signIn.noAccount}>
            <AuthLink href="#aanmelden" onSelect={noop}>{t.signIn.create}</AuthLink>
          </AuthSwitch>
        </>
      }
    >
      <Field label={t.email} name="email" type="email" value={fixture === "normal" ? "" : ADDRESS} onChange={noop} autoComplete="username webauthn" />
      <PasswordField value={fixture === "normal" ? "" : "demo-wachtwoord"} onChange={noop} error={fixture === "rejected" ? t.errors.wrong : undefined} autoComplete="current-password" labelAction={<AuthLink href="#wachtwoord" onSelect={noop}>{t.signIn.forgot}</AuthLink>} />
    </AuthForm>
  );
}

export function Inloggen() {
  const fixture = useScreenFixture(SIGNIN_FIXTURES);
  const t = authCopy[useLocale()];
  return (
    <div className="gx-auth">
      <div className="gx-auth-grid">
        <Frame label="Gesplitst" wide>
          <AuthLayout contained variant="split" stage={<Stage />} label={t.signIn.title}>
            <SignIn fixture={fixture} />
          </AuthLayout>
        </Frame>
        <Frame label="Volledig scherm" wide>
          <AuthLayout contained variant="full" stage={<Stage />} label={t.signIn.title}>
            <SignIn fixture={fixture} />
          </AuthLayout>
        </Frame>
        <Frame label="Check je mail">
          <AuthLayout contained variant="split" stage={<Stage />} label={t.notice.title}>
            <AuthNotice address={ADDRESS} onResend={noop} onChangeAddress={noop} codeAction={{ label: t.notice.code, run: noop }} />
          </AuthLayout>
        </Frame>
        <Frame label="Code">
          <AuthLayout contained variant="split" stage={<Stage />} label={t.otp.title}>
            <AuthForm
              title={t.otp.title}
              lead={<>{t.otp.lead(ADDRESS)[0]}<strong className="auth-address">{ADDRESS}</strong>{t.otp.lead(ADDRESS)[2]}</>}
              autoFocus={false}
              primary={{ label: t.otp.primary, pending: false }}
              onSubmit={noop}
              links={<AuthLink href="#inloggen" onSelect={noop}>{t.otp.back}</AuthLink>}
            >
              <OtpField value="" onChange={noop} onComplete={noop} />
            </AuthForm>
          </AuthLayout>
        </Frame>
        <Frame label="Gelukt">
          <AuthLayout contained variant="split" stage={<Stage />} label={t.signIn.title}>
            <AuthSuccess name="Sanne" />
          </AuthLayout>
        </Frame>
      </div>
    </div>
  );
}
