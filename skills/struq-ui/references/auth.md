# Auth screens and the sign-in reveal

The screens before the app: sign in, sign up, forgotten password, "Check je mail", the one-time code and the success mark, then the one choreographed entrance into the dashboard. Rules: D-271 (layouts, stage, flow), D-272 (the reveal), D-273 (motion), D-274 (stage variants), D-277 (the jury pass: one continuous reveal, the composed stage, the form rhythm). The kit lives in `kit/components/auth/`, the CSS in the "Auth" section at the end of `kit.css`, the fake adapter and the wiring in `scaffold/src/screens/auth/AuthApp.tsx` and `scaffold/src/domain/auth.ts`.

The register is the canon's: calm, one strong idea executed precisely. The idea here is that the stage is the product itself, and that after sign-in the stage becomes the dashboard instead of being replaced by it.

## 1. Anatomy

Two layouts, one component: `AuthLayout variant="split" | "full"`.

- **Split (default).** The brand stage on the start side (11fr), the form column on the end side (9fr). The stage floor is drawn in the sidebar's surface (`s-1`) and the column is the canvas (`s-0`), a hairline between them: in the reveal the floor contracts into the sidebar and the column stays put. The form is at most 24rem wide and its title sits at the same height on every screen of the flow (`margin-block-start: clamp(space-16, 18cqb, 10rem)`), so moving between screens moves nothing. The banner and the notice glyph sit above the title and take no room.
- **Full screen.** The form on a raised card (`s-0`, `radius-lg`, a hairline in both themes) at 27rem, centred on the canvas. The stage sits behind: the tiles and curves at 0.55 opacity, the name and the promise at full contrast. On a wide window the four tiles flank the card, two on each side, never under it, and the accent curve ends in the right flank.
- **Below lg (1024px).** The split is one column: a compact stage strip (7rem) on top, then the form.
- **Phone.** The strip is 56px, the wordmark alone, no hairline, with the accent curve running along its bottom edge. The form fills the screen and collects the free space under the strip (`justify-content: flex-end`), so the primary action lands in the thumb zone inside the safe area. The viewport meta carries `interactive-widget=resizes-content`. Fields are at least 44px tall. The first field is not focused on arrival on a coarse pointer, so the keyboard does not pop up.
- **Never scrolls the document.** The layout sets `overflow: hidden` on the root while it is mounted (no scrollbar gutter beside it); a long form scrolls inside its column.
- `contained` lays the layout out inside its parent instead of over the window (gallery frames, docs previews). The real app never sets it.

Markup contract (used by the reveal and the proofs): `.auth-layout[data-auth-layout][data-variant]` contains `[data-auth-backdrop]`, `.auth-stagebox[data-auth-stagebox]` (the stage) and `main[data-auth-column]` > `[data-auth-form]`. The stage box holds `[data-auth-floor]` (the floor), then the stage with `[data-stage-box]`, `[data-stage-name]`, `[data-stage-promise]` and the `[data-stage-tile]` tiles. The layout carries `data-density="comfortable"`.

### Form anatomy (top to bottom)

1. The banner slot, absolutely positioned above the title: the account-level failure appears there and pushes nothing (D-091). The notice and the success mark put their 32px glyph in the same place.
2. The title (`t-display`, `h1`, at most 8 words) and one lead line, 24px above the first field.
3. The fields. A field is the label, 8px, the input, 8px, its message line (always reserved). The message line is part of the 24px between fields and of the 24px from the last field to the primary, so an error adds nothing.
4. The one primary action (a verb, full width).
5. Alternatives, 24px under the primary and each 8px apart: a divider "of" (24px either side), one row of three providers (mark plus short name: Google, Microsoft, Apple), a quiet passkey button, a quiet "Inloglink sturen".
6. The foot: only "Nog geen account? Account aanmaken". "Wachtwoord vergeten" sits at the end of the password label row in the meta role.

## 2. The stage

The stage is the product, never a stock photo, an illustration of people, a gradient, glass or blur (D-271). It carries the app's wordmark (a 24px mark and the name in `t-strong`, top start) and one line of promise (`t-display`, ink, about 16 characters wide, bottom start). Everything else is a variant. In dark the floor is the sidebar's surface, one step lighter than the canvas the column uses, with the hairline between; the neutrals stay neutral grey, never warm.

### `product` (default)

A composed still of the app itself, in the order the eye reads it: the hero, three smaller tiles stepping toward the form, two faint curves and one accent curve, the wordmark and the promise.

- **Composition.** The tile with a spark ("Afgerond") is the hero at about 2.2x its size, anchored to the start edge and bleeding past it (clamped so its own label stays at least 20px inside the window). The other three sit on a stepped diagonal toward the column at 1.2, 1.1 and 1.0, the first overlapping the hero's edge by up to 24px, stacked 8px apart. Depth comes from scale and order alone: no shadow, no blur. The whole composition scales down together (never below 0.5) to fit between the wordmark and the promise.
- **Tones.** A tile carries two copies of the real one-cell `KpiBand`: the toned copy (the dashboard's own colours) underneath, an ink copy on top (values in ink, labels, captions and meters muted or faint, no status colour). In the reveal the ink copy and the tile's hairline fade over the last 200ms of travel, so the tones arrive as the tile lands. The tile's ground is the floor colour plus a hairline.
- **Curves.** Two faint ink curves and one accent curve, in the free band between the composition and the promise: `place()` writes `--curves-top` and `--curves-h` on the stage box (32px below the tiles, 32px above the promise). The accent's last point is at the stage's end edge, so when the form is sent it meets the form column.
- **Identical swap.** The tiles are laid out at the width of the real band tile. The workspace is not mounted yet, so `AuthStage` composes at an estimate (`estimateTileWidth()`) and, once you pass `tileWidth` (the scaffold measures `[data-key-tiles] [data-kpi]` the moment the sign-in succeeds), only the layout inside each tile changes, never its size on screen.
- The tiles are the real `KpiBand layout="tiles"` with `data-stage-tile={id}`. Pass the real band cells (`tiles={...}`) so the tiles that travel are the tiles the dashboard shows. This is the only variant whose tiles travel in the reveal.
- The stage answers the form without looping: `answer="idle" | "valid" | "sent"`. The accent curve draws once on load (`--dur-stage`, 1200ms), extends a step when the address is valid and settles when the form is sent.

### `showcase`

A calm slideshow, at most 3 slides, built by default from the `tiles` prop (so a slide never claims a figure the dashboard contradicts, D-024): `slides={[{ id, title, line, art }]}` to override, where `art` is a still or a kit composition. Title at most 8 words, one line under it. The art is centred between the wordmark and the text at about 70 percent of the stage width.

- Advances every 7 seconds, an ink progress line and a count ("1 van 3"), with the pause button (size md) on the count's baseline.
- Crossfades in 440ms (opacity only).
- Pauses while the pointer is over the stage, while any field has focus, while the tab is hidden, and on the pause button. Under reduced motion it does not advance on its own.
- In the reveal, its slide crossfades into the dashboard.

### `field`

Minimal WebGL: contour lines of a slow noise field, like a topographic map. Raw WebGL2 in one lazy-loaded component (`AuthField.tsx`, no dependency, nothing added to the first load).

- **Lines only.** Faint ink plus one accent contour. No gradient, glow, bloom or blur. It reads as fine engraving, never as a screensaver.
- At most 4px per second of drift, 30 frames per second, pixel ratio capped at 1.5.
- Stops when the tab is hidden or the stage is off screen. One still frame under reduced motion. A static SVG fallback without WebGL.
- Colours are read from the tokens (`--line-strong`, `--accent`) and re-read on a theme change. Index lines (every fifth) take `--line-strong` at alpha 0.7, minor lines 0.45; the single accent contour is unchanged.
- **Clear of the text.** The wordmark and promise rectangles are passed to the shader as uniforms and the lines fade to nothing within 16px of them.
- It answers the form: the accent contour firms on a valid address, and the field comes to rest when the form is sent.
- In the reveal it settles and fades while the dashboard rises.

In the scaffold, `?stage=showcase` and `?stage=field` on `/inloggen` switch the stage. Native kits ship `product` and `showcase`; their `field` is a still drawing.

## 3. Screens and states

Every word is Dutch with "je", verbs on buttons, labels at most two words, errors name the cause and the fix. English strings are in `authCopy.en`.

| Screen | Route | Title | Primary | Notes |
|---|---|---|---|---|
| Sign in | `/inloggen` | Inloggen | Inloggen | Address, password with "Wachtwoord vergeten" at the end of its label row, SSO row, passkey, "Inloglink sturen", foot "Account aanmaken" |
| Sign up | `/aanmelden` | Account aanmaken | Account aanmaken | Name, address, password with `PasswordMeter` and the hint "Minimaal 8 tekens"; goes to the code |
| Forgotten password | `/wachtwoord` | Wachtwoord vergeten | Link sturen | Address only; goes to "Check je mail" |
| Check je mail | `/controleer-mail` | Check je mail | none | The address in strong; "Code invoeren" as a full-width secondary button; one meta row with the resend countdown ("Opnieuw sturen over 28 s") at the start and "Ander adres" at the end; on a coarse pointer "Mail openen" is the primary above it |
| Code | `/code` | Voer je code in | Code controleren | Six 52px square boxes (no visible label, the group is named for assistive tech), digits in `t-title` tabular; the button 24px under the boxes; paste fills all; completes on the sixth digit |
| Success | (the same layout) | Welkom terug, {naam} | none | The check mark draws, then "Je wordt ingelogd" |

### Failures

| Failure | Where | Words |
|---|---|---|
| Invalid address | under the field | Vul een geldig adres in, zoals naam@bedrijf.nl. |
| Empty password | under the field | Vul je wachtwoord in. |
| Short password (sign up) | under the field | Kies minimaal 8 tekens. |
| Wrong password | under the password field, danger ground | Wachtwoord klopt niet. Probeer het opnieuw. |
| Wrong code | under the boxes; the boxes clear, focus returns to the first | Code klopt niet. Controleer de cijfers of vraag een nieuwe aan. |
| Locked | banner, `unauthorised` | Account vergrendeld na te veel pogingen. Probeer het over 4 min opnieuw. |
| Too many tries | banner, `rejected` | Te veel pogingen. Wacht even en probeer het opnieuw. |
| Offline | banner, `unreachable` | Geen verbinding. Controleer je netwerk en probeer het opnieuw. |
| Session expired | banner, `stale` | Je sessie is verlopen. Log opnieuw in. |

Rules: a field error sits under its field. An account-level failure is one banner in the reserved slot. A wrong password shakes nothing (D-273); the form keeps every value the person typed, except a wrong code. Sending keeps the primary button's label and width and shows the pending state (D-092); the SSO and passkey buttons disable while one is under way.

### Fields and autocomplete

| Field | Attributes |
|---|---|
| Address | `type="email"`, `autocomplete="username webauthn"` (the browser may offer a saved passkey here), `inputmode="email"` |
| Password (sign in) | `autocomplete="current-password"`, show/hide icon button with a tooltip, a caps lock notice |
| Password (sign up, reset) | `autocomplete="new-password"` |
| Name | `autocomplete="name"` |
| Code | first box `autocomplete="one-time-code"`, `inputmode="numeric"`, `dir="ltr"` |

On a fine pointer the first field has focus. Enter submits a sign-in form; it is not a heavy confirm.

## 4. Components

| Component | Purpose |
|---|---|
| `AuthLayout` | `variant`, `stage`, `children`, `label`, `contained` |
| `AuthStage` | `variant="product" \| "showcase" \| "field"`, `appName`, `promise`, `tiles` (also feeds the showcase), `slides`, `answer`, `tileWidth` |
| `AuthForm` | `title`, `lead`, `banner`, `primary {label, pending, glyph, disabledReason}`, `alternatives`, `links`, `onSubmit`, `autoFocus`; also `AuthBanner`, `AuthLink`, `AuthSwitch`, `AuthDivider` |
| `PasswordField`, `PasswordMeter` | `labelAction` (the "Wachtwoord vergeten" link at the end of the label row); show/hide, caps lock; the meter is the kit `Meter` plus a word (Zwak, Redelijk, Goed, Sterk) |
| `OtpField` | `value`, `onChange`, `onComplete`, `error`, `disabled` |
| `SsoButtons`, `PasskeyButton`, `SignInLinkButton` | `providers`, `onSelect`, `pending`; one row of three, mark plus short name (the accessible name stays "Doorgaan met Google"); the passkey and the link button are quiet; brand marks are inline SVG with a vendor colour (waived per line in `BrandMarks.tsx`); the passkey button hides when WebAuthn is missing |
| `ResendLink` | A countdown that reserves the width of the link, then the link |
| `AuthNotice` | "Check je mail": `address`, `onResend`, `onChangeAddress`, `codeAction {label, run}`, `links`, `mailHref` |
| `AuthSuccess` | `name`, `title`: the drawn check and the greeting |
| `SignInReveal` | `play`, `onDone`, `target`: plays the reveal over a mounted layout |

The screens know no provider. They take async handlers, so the same screens run on a fake adapter (the scaffold), Clerk, or your own API.

## 5. The reveal

After a successful sign-in the success mark draws (240ms, `--dur-surface`) and holds for a 400ms beat, then the stage becomes the dashboard as one continuous move. The dashboard is already mounted under the opaque layout, so the tiles can travel to the exact rectangles of the real KPI band. The stage floor is the sidebar's surface, so the floor contracts into the sidebar while the tiles travel in the same window; the form column is already the canvas and does not move.

| Beat | Start (ms) | Duration (ms) | Curve |
|---|---|---|---|
| The form's content fades out | 0 | 120 (`micro`) | `--ease` |
| The stage floor contracts into the sidebar (scaleX, origin at the start edge; a fade when there is no sidebar to meet) | 0 | 440 | `--ease-heavy` |
| Wordmark, promise and curves fade | 0 | 200 | `--ease` |
| Each tile travels to its cell in the real band, at its real size | 0 + i x 25 (cap 8) | 440 | `--ease-heavy` |
| The tile's tones arrive (the ink copy and hairline fade) | end of travel minus 200 | 200 | `--ease` |
| Real band takes over from the tiles | end of travel | 120 | `--ease` |
| The floor fades, the backdrop lets go | 240 | 200 | `--ease` |
| Sidebar content and tab bar fade in | 240 | 200 | `--ease` |
| Header fades in | 240 | 200 | `--ease` |
| Canvas children rise 6px (never the KPI band) | 320 + i x 25 (cap 8) | 200 | `--ease` |
| Overlay removed | after the last beat | none | none |

The product reveal totals about 650 to 700ms (the limit is 1200ms, D-272), after the 400ms success beat. The values come from `REVEAL` in `reveal.ts`, which reads the tokens. `scripts/reveal-check.mjs` in the scaffold signs in on a served build and fails when a tile has not moved by 220ms, when the real band is not visible at the end, or when the reveal runs over 900ms.

- **Only transform and opacity animate.** The tiles move with the individual `translate` and `scale` properties, so no parent scale distorts them.
- **Figures appear at their final values.** Nothing claims a change that did not happen (D-024). Without tiles (showcase, field, a phone) the real band's meters grow by scaleX and its sparks draw once.
- **The swap is invisible.** The travelling tile and the real tile hold identical content in an identical place; the 120ms crossfade only hides sub-pixel differences. If you change a tile's composition, change the stage's tile with it.
- **Any key, click or tap completes it at once.**
- **Once per sign-in.** A session flag (`markRevealPending`, `consumeReveal`, `clearReveal`; key `struq-reveal` in `sessionStorage`) means the reveal never replays on a reload of a signed-in session.
- **Reduced motion:** the whole overlay crossfades in 120ms. Nothing travels.
- **Rise targets:** children of `.page` that are not or do not contain the KPI band, or elements marked `data-reveal-rise` when you want to choose.
- **The workspace stays inert under the overlay, and the reveal never waits on that:** visibility of the target cells is judged by layout and `hidden`, not by `inert`. If a target cannot be found within 1.5 seconds the reveal falls back to a plain fade of the whole stage (the tiles included), never a frozen grid.
- The overlay is hidden the moment the reveal finishes, before the animations are cancelled, so it never flashes whole.

Wiring (see `scaffold/src/App.tsx`): keep a phase (`idle`, `success`, `reveal`). On sign-in call `markRevealPending()`, mount the workspace (inert) under the still-mounted auth layout, show `AuthSuccess`, then after the hold set `play`. Freeze the auth path while the phase is not idle so the route change to `/` does not unmount the layout.

## 6. Reduced motion and accessibility

- Reduced motion: the curve and the check appear without drawing (120ms fade), the showcase does not advance, the field draws one still frame, the reveal is one 120ms crossfade.
- The stage is `aria-hidden` (decoration), except the showcase, which is a labelled region with a pause button, so the slide change is never forced.
- One `h1` per screen, the form column is `main` with a name, the banner is a live region, the resend timer is `role="timer"`, the success mark is `role="status"`.
- Every focus stop shows a 2px outline; text meets the contrast floors on both surfaces.
- Touch targets are at least 44px on a coarse pointer.

## 7. Adapter: Clerk custom flow

The screens take handlers. This adapter maps them to Clerk's custom flow hooks. It is a worked example, not a dependency of the kit. In Next.js import the same hooks from `@clerk/nextjs`.

```tsx
import { useSignIn, useSignUp } from "@clerk/clerk-react"; // or "@clerk/nextjs"
import type { AuthAdapter } from "./domain/auth";

export function useClerkAdapter(): AuthAdapter {
  const { signIn, setActive: activateSignIn } = useSignIn();
  const { signUp, setActive: activateSignUp } = useSignUp();

  const fail = (e: unknown) => {
    const code = (e as { errors?: { code?: string }[] }).errors?.[0]?.code ?? "";
    if (code === "form_password_incorrect" || code === "form_identifier_not_found") return { ok: false, reason: "wrong" } as const;
    if (code === "user_locked") return { ok: false, reason: "locked", minutes: 4 } as const;
    if (code === "too_many_requests") return { ok: false, reason: "too-many" } as const;
    return { ok: false, reason: "offline" } as const;
  };

  return {
    // Address and password.
    async signIn({ address, password }) {
      try {
        const r = await signIn!.create({ identifier: address, password });
        if (r.status === "complete") {
          await activateSignIn!({ session: r.createdSessionId });
          return { ok: true, name: r.userData?.firstName ?? address };
        }
        return { ok: false, reason: "wrong" };
      } catch (e) {
        return fail(e);
      }
    },
    // Sign up: create, then send the code. The screen moves to the code field.
    async signUp({ name, address, password }) {
      try {
        await signUp!.create({ emailAddress: address, password, firstName: name });
        await signUp!.prepareEmailAddressVerification({ strategy: "email_code" });
        return { ok: true, name };
      } catch (e) {
        return fail(e);
      }
    },
    // The one-time code of a sign up: attempt, then activate the session.
    async verifyCode({ code }) {
      try {
        const r = await signUp!.attemptEmailAddressVerification({ code });
        if (r.status === "complete") {
          await activateSignUp!({ session: r.createdSessionId });
          return { ok: true, name: r.firstName ?? "" };
        }
        return { ok: false, reason: "wrong" };
      } catch (e) {
        const code = (e as { errors?: { code?: string }[] }).errors?.[0]?.code;
        return code === "form_code_incorrect" ? { ok: false, reason: "wrong" } : fail(e);
      }
    },
    // A first factor by code for an existing user: prepare, then attemptFirstFactor.
    async magicLink({ address }) {
      try {
        const r = await signIn!.create({ identifier: address });
        const factor = r.supportedFirstFactors?.find((f) => f.strategy === "email_code");
        if (!factor || !("emailAddressId" in factor)) return { ok: false, reason: "wrong" };
        await signIn!.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
        return { ok: true, name: "" };
      } catch (e) {
        return fail(e);
      }
    },
    async resend() {
      try {
        await signUp!.prepareEmailAddressVerification({ strategy: "email_code" });
        return { ok: true, name: "" };
      } catch (e) {
        return fail(e);
      }
    },
    async sso(provider) {
      const strategy = { google: "oauth_google", microsoft: "oauth_microsoft", apple: "oauth_apple" }[provider] as "oauth_google";
      await signIn!.authenticateWithRedirect({ strategy, redirectUrl: "/sso-callback", redirectUrlComplete: "/" });
      return { ok: true, name: "" };
    },
    // Forgot password: a reset code by mail, then attemptFirstFactor with strategy "reset_password_email_code".
    async forgot({ address }) {
      try {
        await signIn!.create({ strategy: "reset_password_email_code", identifier: address });
        return { ok: true, name: "" };
      } catch (e) {
        return fail(e);
      }
    },
    async passkey() {
      try {
        const r = await signIn!.authenticateWithPasskey();
        if (r.status === "complete") {
          await activateSignIn!({ session: r.createdSessionId });
          return { ok: true, name: "" };
        }
        return { ok: false, reason: "wrong" };
      } catch (e) {
        return fail(e);
      }
    },
  };
}
```

Notes: Clerk drives the session, so replace the scaffold's `signIn()` session flag with `useAuth().isSignedIn`, and call `markRevealPending()` just before `setActive`. Keep the failure mapping in one place so the copy stays in `authCopy`.

### Other providers

The handler shape is the same for any provider: Auth.js and Supabase (`signInWithPassword`, `signInWithOtp`, `verifyOtp`, `signInWithOAuth`), Firebase, WorkOS, or your own API. Map the provider's error to one of `wrong`, `locked`, `too-many`, `offline`, `expired`; the screens do the rest. Never put the provider's own error text on screen: it names the wrong cause or none.

## 8. Checks

- `canon-check` covers the auth CSS and components (no gradient, blur, raw motion, raw z-index). Vendor colours in `BrandMarks.tsx` carry a same-line `canon-allow: raw-colour` waiver with the reason.
- The proof spec runs every auth route with `bare: true` (no header to check): console clean, zero layout shift, no document scroll, focus outlines, contrast, reduced motion. Fixtures map `loading` to sending, `unreachable` to offline, `unauthorised` to locked and `rejected` to a wrong password.
- `node scripts/reveal-check.mjs <url> [light|dark]` in the scaffold checks the reveal's motion (tiles travel, land and swap) against a build you serve yourself.
- The gallery has one "Inloggen" screen with the layouts and states as contained frames.
