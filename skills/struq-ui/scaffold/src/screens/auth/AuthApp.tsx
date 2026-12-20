// The screens before the app (D-271): sign in, sign up, forgotten password, "Check je mail" and the one-time code, in the split
// or the full layout, with the stage that answers the form. They take an AuthAdapter and know no provider (domain/auth.ts has
// the fake one and references/auth.md the Clerk one). A success draws its mark, then the stage becomes the dashboard (the
// reveal, kit SignInReveal, mounted by App.tsx). KEEP THIS FILE when you replace the sample domain: it names no domain word
// except through the list figures the stage is built from.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AuthBanner, AuthDivider, AuthForm, AuthLayout, AuthLink, AuthNotice, AuthStage, AuthSuccess, AuthSwitch, Field, SignInLinkButton, OtpField, PasskeyButton, PasswordField, PasswordMeter, ResendLink, SsoButtons,
  authCopy, isAddress, useLocale, type AuthBannerMeaning, type SsoProvider, type StageAnswer, type StageVariant,
} from "@kit/components";
import { useFixture } from "@kit/fixtures";
import { useWorkspaceName } from "../../app/session";
import { authState, authTo, setFlow, useFlow, type AuthAdapter, type AuthFailure, type AuthResult, type AuthState } from "../../domain/auth";
import { taskFigures } from "../../domain/listFigures";
import { ME } from "../../domain/model";
import { useTasks } from "../../domain/store";

export type AuthAppProps = {
  path: string;
  go(to: string): void;
  adapter: AuthAdapter;
  /** True while the success mark and the reveal run: the form is gone and the success mark shows. */
  success: { name: string } | null;
  /** The person signed in. */
  onSignedIn(name: string): void;
};

type Banner = { meaning: AuthBannerMeaning; text: string } | null;

const param = (name: string) => new URLSearchParams(window.location.search).get(name);

function bannerFor(f: AuthFailure, t: ReturnType<typeof words>): Banner {
  const e = t.errors;
  switch (f.reason) {
    case "locked": return { meaning: "unauthorised", text: e.locked(f.minutes ?? 4) };
    case "offline": return { meaning: "unreachable", text: e.offline };
    case "too-many": return { meaning: "rejected", text: e.tooMany };
    case "expired": return { meaning: "stale", text: e.expired };
    default: return null;
  }
}
const words = (l: "nl" | "en") => authCopy[l];

/** What each fixture shows on arrival, so a proof and a screenshot see the state without a click. */
function arrivalBanner(s: AuthState, t: ReturnType<typeof words>): Banner {
  return s === "locked" ? bannerFor({ ok: false, reason: "locked", minutes: 4 }, t) : s === "offline" ? bannerFor({ ok: false, reason: "offline" }, t) : null;
}

type Ctx = {
  adapter: AuthAdapter;
  go(to: string): void;
  state: AuthState;
  setAnswer(a: StageAnswer): void;
  signedIn(r: AuthResult): void;
};

// ---- Sign in ----

function SignIn({ ctx }: { ctx: Ctx }) {
  const t = words(useLocale());
  const flow = useFlow();
  const { state } = ctx;
  const [address, setAddress] = useState(flow.address || (state === "normal" ? "" : "sanne@voorbeeld.nl"));
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ address?: string; password?: string }>(state === "wrong" ? { password: t.errors.wrong } : {});
  const [banner, setBanner] = useState<Banner>(() => arrivalBanner(state, t));
  const [busy, setBusy] = useState<"form" | "link" | "passkey" | SsoProvider | null>(state === "sending" ? "form" : null);
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);

  useEffect(() => {
    setFlow({ address });
    ctx.setAnswer(busy ? "sent" : isAddress(address) ? "valid" : "idle");
  }, [address, busy]);

  const fail = (r: AuthFailure) => {
    setBusy(null);
    if (r.reason === "wrong") setErrors({ password: t.errors.wrong });
    else setBanner(bannerFor(r, t));
  };
  const run = async (kind: NonNullable<typeof busy>, call: () => Promise<AuthResult>) => {
    setBanner(null);
    setBusy(kind);
    const r = await call();
    if (!mounted.current) return;
    if (r.ok) ctx.signedIn(r);
    else fail(r);
  };

  const submit = () => {
    const next: { address?: string; password?: string } = {};
    if (!isAddress(address)) next.address = t.errors.address;
    if (!password) next.password = t.errors.passwordEmpty;
    setErrors(next);
    if (next.address || next.password) return;
    void run("form", () => ctx.adapter.signIn({ address: address.trim(), password }));
  };
  const link = async () => {
    if (!isAddress(address)) {
      setErrors({ address: t.errors.address });
      return;
    }
    setBanner(null);
    setBusy("link");
    const r = await ctx.adapter.magicLink({ address: address.trim() });
    if (!mounted.current) return;
    if (r.ok) {
      setFlow({ address: address.trim(), back: "/inloggen" });
      ctx.go(authTo("/controleer-mail"));
    } else fail(r);
  };

  return (
    <AuthForm
      title={t.signIn.title}
      lead={t.signIn.lead}
      banner={<AuthBanner meaning={banner?.meaning}>{banner?.text ?? null}</AuthBanner>}
      primary={{ label: t.signIn.primary, pending: busy === "form" }}
      onSubmit={submit}
      alternatives={
        <>
          <AuthDivider />
          <SsoButtons pending={busy && ["google", "microsoft", "apple"].includes(busy) ? (busy as SsoProvider) : null} onSelect={(p) => void run(p, () => ctx.adapter.sso(p))} />
          <PasskeyButton pending={busy === "passkey"} onPasskey={() => void run("passkey", () => ctx.adapter.passkey())} />
          <SignInLinkButton pending={busy === "link"} onSend={() => void link()} />
        </>
      }
      links={
        <>
          <AuthSwitch question={t.signIn.noAccount}>
            <AuthLink href="/aanmelden" onSelect={() => { setFlow({ address }); ctx.go(authTo("/aanmelden")); }}>{t.signIn.create}</AuthLink>
          </AuthSwitch>
        </>
      }
    >
      <Field label={t.email} name="email" type="email" value={address} onChange={(v) => { setAddress(v); setErrors((e) => ({ ...e, address: undefined })); }} error={errors.address} autoComplete="username webauthn" inputMode="email" />
      <PasswordField
        value={password}
        onChange={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
        error={errors.password}
        autoComplete="current-password"
        labelAction={<AuthLink href="/wachtwoord" onSelect={() => { setFlow({ address }); ctx.go(authTo("/wachtwoord")); }}>{t.signIn.forgot}</AuthLink>}
      />
    </AuthForm>
  );
}

// ---- Sign up ----

function SignUp({ ctx }: { ctx: Ctx }) {
  const t = words(useLocale());
  const flow = useFlow();
  const { state } = ctx;
  const [name, setName] = useState("");
  const [address, setAddress] = useState(flow.address);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ address?: string; password?: string }>({});
  const [banner, setBanner] = useState<Banner>(() => arrivalBanner(state, t));
  const [busy, setBusy] = useState(state === "sending");
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);
  useEffect(() => {
    setFlow({ address });
    ctx.setAnswer(busy ? "sent" : isAddress(address) ? "valid" : "idle");
  }, [address, busy]);

  const submit = async () => {
    const next: { address?: string; password?: string } = {};
    if (!isAddress(address)) next.address = t.errors.address;
    if (password.length < 8) next.password = t.errors.passwordShort;
    setErrors(next);
    if (next.address || next.password) return;
    setBanner(null);
    setBusy(true);
    const r = await ctx.adapter.signUp({ name: name.trim(), address: address.trim(), password });
    if (!mounted.current) return;
    if (r.ok) {
      setFlow({ address: address.trim(), back: "/aanmelden" });
      ctx.go(authTo("/code"));
    } else {
      setBusy(false);
      setBanner(bannerFor(r, t));
    }
  };

  return (
    <AuthForm
      title={t.signUp.title}
      lead={t.signUp.lead}
      banner={<AuthBanner meaning={banner?.meaning}>{banner?.text ?? null}</AuthBanner>}
      primary={{ label: t.signUp.primary, pending: busy }}
      onSubmit={() => void submit()}
      links={
        <AuthSwitch question={t.signUp.haveAccount}>
          <AuthLink href="/inloggen" onSelect={() => ctx.go(authTo("/inloggen"))}>{t.signUp.signIn}</AuthLink>
        </AuthSwitch>
      }
    >
      <Field label={t.name} name="name" value={name} onChange={setName} autoComplete="name" />
      <Field label={t.email} name="email" type="email" value={address} onChange={(v) => { setAddress(v); setErrors((e) => ({ ...e, address: undefined })); }} error={errors.address} autoComplete="username" inputMode="email" />
      <PasswordField value={password} onChange={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }} error={errors.password} hint={t.signUp.hint} autoComplete="new-password" />
      <PasswordMeter value={password} />
    </AuthForm>
  );
}

// ---- Forgotten password ----

function Forgot({ ctx }: { ctx: Ctx }) {
  const t = words(useLocale());
  const flow = useFlow();
  const { state } = ctx;
  const [address, setAddress] = useState(flow.address);
  const [error, setError] = useState<string | undefined>();
  const [banner, setBanner] = useState<Banner>(() => arrivalBanner(state, t));
  const [busy, setBusy] = useState(state === "sending");
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);
  useEffect(() => {
    setFlow({ address });
    ctx.setAnswer(busy ? "sent" : isAddress(address) ? "valid" : "idle");
  }, [address, busy]);

  const submit = async () => {
    if (!isAddress(address)) return setError(t.errors.address);
    setBanner(null);
    setBusy(true);
    const r = await ctx.adapter.forgot({ address: address.trim() });
    if (!mounted.current) return;
    if (r.ok) {
      setFlow({ address: address.trim(), back: "/wachtwoord" });
      ctx.go(authTo("/controleer-mail"));
    } else {
      setBusy(false);
      setBanner(bannerFor(r, t));
    }
  };
  return (
    <AuthForm
      title={t.forgot.title}
      lead={t.forgot.lead}
      banner={<AuthBanner meaning={banner?.meaning}>{banner?.text ?? null}</AuthBanner>}
      primary={{ label: t.forgot.primary, pending: busy }}
      onSubmit={() => void submit()}
      links={<AuthLink href="/inloggen" onSelect={() => ctx.go(authTo("/inloggen"))}>{t.forgot.back}</AuthLink>}
    >
      <Field label={t.email} name="email" type="email" value={address} onChange={(v) => { setAddress(v); setError(undefined); }} error={error} autoComplete="username" inputMode="email" />
    </AuthForm>
  );
}

// ---- Check je mail ----

function CheckMail({ ctx }: { ctx: Ctx }) {
  const t = words(useLocale());
  const flow = useFlow();
  const [banner, setBanner] = useState<Banner>(() => arrivalBanner(ctx.state, t));
  useEffect(() => ctx.setAnswer("sent"), []);
  return (
    <AuthNotice
      address={flow.address || "sanne@voorbeeld.nl"}
      banner={<AuthBanner meaning={banner?.meaning}>{banner?.text ?? null}</AuthBanner>}
      onResend={async () => {
        const r = await ctx.adapter.resend();
        if (!r.ok) {
          setBanner(bannerFor(r, t));
          throw new Error(r.reason);
        }
      }}
      onChangeAddress={() => ctx.go(authTo(flow.back as "/inloggen"))}
      codeAction={{ label: t.notice.code, run: () => ctx.go(authTo("/code")) }}
    />
  );
}

// ---- The one-time code ----

function Code({ ctx }: { ctx: Ctx }) {
  const t = words(useLocale());
  const flow = useFlow();
  const { state } = ctx;
  const address = flow.address || "sanne@voorbeeld.nl";
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>(state === "wrong" ? t.errors.wrongCode : undefined);
  const [banner, setBanner] = useState<Banner>(() => arrivalBanner(state, t));
  const [busy, setBusy] = useState(state === "sending");
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);
  useEffect(() => ctx.setAnswer(busy ? "sent" : "valid"), [busy]);

  const verify = async (value: string) => {
    if (value.length < 6 || busy) return;
    setBanner(null);
    setError(undefined);
    setBusy(true);
    const r = await ctx.adapter.verifyCode({ code: value });
    if (!mounted.current) return;
    if (r.ok) return ctx.signedIn(r);
    setBusy(false);
    if (r.reason === "wrong") {
      // A wrong code clears and names the cause (D-273); every other value in the form stays.
      setCode("");
      setError(t.errors.wrongCode);
    } else setBanner(bannerFor(r, t));
  };
  return (
    <AuthForm
      title={t.otp.title}
      lead={<>{t.otp.lead(address)[0]}<strong className="auth-address">{address}</strong>{t.otp.lead(address)[2]}</>}
      banner={<AuthBanner meaning={banner?.meaning}>{banner?.text ?? null}</AuthBanner>}
      primary={{ label: t.otp.primary, pending: busy }}
      onSubmit={() => void verify(code)}
      autoFocus={false}
      links={
        <>
          <ResendLink onResend={async () => void (await ctx.adapter.resend())} />
          <AuthLink href="/inloggen" onSelect={() => ctx.go(authTo("/inloggen"))}>{t.otp.back}</AuthLink>
        </>
      }
    >
      <OtpField value={code} onChange={(v) => { setCode(v); setError(undefined); }} onComplete={(v) => void verify(v)} error={error} disabled={busy} />
    </AuthForm>
  );
}

// ---- The frame ----

export function AuthApp({ path, go, adapter, success, onSignedIn }: AuthAppProps) {
  const locale = useLocale();
  const t = authCopy[locale];
  const [fixture] = useFixture();
  const state = authState(fixture);
  const workspace = useWorkspaceName();
  const tasks = useTasks();
  const [answer, setAnswer] = useState<StageAnswer>("idle");
  const layout = param("layout") === "full" ? "full" : "split";
  const stageParam = param("stage");
  const variant: StageVariant = stageParam === "showcase" || stageParam === "field" ? stageParam : "product";
  const tiles = useMemo(() => taskFigures(tasks, ME, false).cells, [tasks]);
  // The workspace mounts under the layout when the sign-in succeeds: read the real width of one band tile, so the stage tiles are laid out
  // at exactly that size and the reveal swaps them without a jump (the estimate cannot know an inspector pane).
  const [tileWidth, setTileWidth] = useState<number | undefined>();
  useEffect(() => {
    if (!success) return;
    let n = 0;
    let raf = 0;
    const read = () => {
      const cell = Array.from(document.querySelectorAll<HTMLElement>("[data-key-tiles] [data-kpi]")).find((el) => !el.closest("[data-auth-layout]"));
      if (cell && cell.offsetWidth > 0) setTileWidth(cell.offsetWidth);
      else if (n++ < 30) raf = requestAnimationFrame(read);
    };
    raf = requestAnimationFrame(read);
    return () => cancelAnimationFrame(raf);
  }, [success]);

  useEffect(() => {
    const titles: Record<string, string> = { "/inloggen": t.signIn.title, "/aanmelden": t.signUp.title, "/wachtwoord": t.forgot.title, "/controleer-mail": t.notice.title, "/code": t.otp.title };
    document.title = `${titles[path] ?? t.signIn.title} · ${workspace}`;
  }, [path, t, workspace]);

  const ctx: Ctx = { adapter, go, state, setAnswer, signedIn: (r) => r.ok && onSignedIn(r.name) };
  const screen = success ? (
    <AuthSuccess name={success.name} />
  ) : path === "/aanmelden" ? <SignUp ctx={ctx} /> : path === "/wachtwoord" ? <Forgot ctx={ctx} /> : path === "/controleer-mail" ? <CheckMail ctx={ctx} /> : path === "/code" ? <Code ctx={ctx} /> : <SignIn ctx={ctx} />;

  return (
    <AuthLayout
      variant={layout}
      label={t.signIn.title}
      stage={<AuthStage variant={variant} appName={workspace} promise="Alles wat telt, in één blik." tiles={tiles} tileWidth={tileWidth} answer={success ? "sent" : answer} />}
    >
      {screen}
    </AuthLayout>
  );
}
