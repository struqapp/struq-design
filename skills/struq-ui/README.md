<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/struq-ui/hero.jpg">
    <img alt="struq-ui: a task list with an inspector on desktop, and the same app on a phone" src="../../assets/readme/struq-ui/hero-light.jpg" width="100%">
  </picture>
</p>

<h1 align="center">struq-ui</h1>

<p align="center">
  A Struq skill for app and dashboard UI.<br>
  Your agent builds calm, consistent screens for desktop and mobile, and builds them the same way every time.
</p>

<p align="center">
  <img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-2f2f2f">
  <img alt="Claude Code, Cursor, Codex, OpenCode, Gemini CLI, GitHub Copilot and Windsurf" src="https://img.shields.io/badge/agents-Claude%20Code%20%C2%B7%20Cursor%20%C2%B7%20Codex%20%C2%B7%20OpenCode%20%C2%B7%20Gemini%20CLI%20%C2%B7%20Copilot%20%C2%B7%20Windsurf-2f2f2f">
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-React%20%C2%B7%20Tauri%20%C2%B7%20Electron%20%C2%B7%20React%20Native%20%C2%B7%20SwiftUI%20%C2%B7%20Compose-2f2f2f">
</p>

<br>

Every new app starts the same way. You explain the taste again: how much space, which curve, what a status looks like, how a delete is confirmed. The agent gets some of it right, and the next app drifts.

struq-ui writes those decisions down once. It is a skill your agent loads before it touches an app screen: reference files with exact values, a starter kit with tokens for five platforms and the React components to build with, a starter app that runs on day one, and two gates that fail the build when a screen breaks the rules. Every decision sits in one log, with its source and who made it.

<p align="center">
  <img alt="Selecting five tasks, opening the full-screen confirm and holding to delete them" src="../../assets/readme/struq-ui/takeover-hold.gif" width="100%">
</p>

## What it looks like

<table>
  <tr>
    <td width="50%"><img alt="Task list with figure tiles and an inspector, dark theme" src="../../assets/readme/struq-ui/list-dark.jpg"></td>
    <td width="50%"><img alt="Overview with eight figure tiles, a smooth chart with a target line and a ranked list, light theme" src="../../assets/readme/struq-ui/overview-light.jpg"></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Record page with a fact strip, a pager and panels, dark theme" src="../../assets/readme/struq-ui/record-dark.jpg"></td>
    <td width="50%"><img alt="Settings with a section list and cards, each row with its own control" src="../../assets/readme/struq-ui/settings-light.jpg"></td>
  </tr>
</table>

Every screen above comes from the starter app, built only from the kit. Light and dark are generated from two colour inputs, so a new app changes its accent in one place and keeps every contrast floor.

## Sign in, and the dashboard arrives

<p align="center">
  <img alt="Signing in on the split screen; the tiles on the stage travel into the dashboard" src="../../assets/readme/struq-ui/signin-reveal.gif" width="100%">
</p>

Almost every dashboard starts with a sign-in screen, so the skill ships one. The stage beside the form is the product itself: the app's own figure tiles, sparks and status marks, set large and still. When you sign in, the stage folds into the sidebar while its tiles travel to their places in the real dashboard, the header arrives and the rest of the page rises into place. It takes about a second, any key skips it, and reduced motion turns it into a short crossfade.

The stage comes in two more variants. `showcase` is a quiet slideshow of up to three product slides with a short title each. `field` is minimal WebGL: contour lines of a slow field, like a topographic map, drawn in ink with one line in the accent. It answers the form, pauses when the tab is hidden, loads lazily and adds no dependency.

<p align="center">
  <img alt="The WebGL contour field beside the sign-in form" src="../../assets/readme/struq-ui/auth-field.gif" width="100%">
</p>

<table>
  <tr>
    <td width="50%"><img alt="Split sign-in screen in the light theme" src="../../assets/readme/struq-ui/auth-split-light.jpg"></td>
    <td width="50%"><img alt="Full-screen sign-in in the dark theme" src="../../assets/readme/struq-ui/auth-full-dark.jpg"></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Check your email screen with a resend countdown" src="../../assets/readme/struq-ui/auth-notice-light.jpg"></td>
    <td width="50%"><img alt="Six-box one-time code entry" src="../../assets/readme/struq-ui/auth-code-dark.jpg"></td>
  </tr>
</table>

The flow covers sign in with a password, a passkey, a magic link or SSO, sign up with a password meter, a forgotten password, the email check, a one-time code, success and every failure from a wrong password to a locked account. The screens take async handlers, and the reference includes a worked adapter for Clerk custom flows. React Native, SwiftUI and Compose get the same screens.

<p align="center">
  <img alt="Sign-in, code entry and the email check on three phones" src="../../assets/readme/struq-ui/auth-phone-strip.jpg" width="100%">
</p>

## Before and after

<p align="center">
  <img alt="The task list before and after the type calm-down" src="../../assets/readme/struq-ui/before-after-type.jpg" width="100%">
</p>

Before, every row carried four emphasised runs and the small labels sat at weight 500, so the eye found no line to follow. After, only the title is strong, status words read in their tone at regular weight, and the dark theme drops every weight above 400 by about 40 to cancel the glow of light text on a dark ground.

<p align="center">
  <img alt="The first cold build an agent made with an early version of the skill, next to today's overview" src="../../assets/readme/struq-ui/before-after-rounds.jpg" width="100%">
</p>

The left screen is the first app an agent built cold from an early version of the skill. The right one is the same brief today. Between them sit three rounds of cold builds by three model sizes, and every defect they showed became a rule, a component or a check.

## It feels like a desktop app

<p align="center">
  <img alt="Moving through the list with j and k, a grouped right-click menu, opening a record and stepping through it with the pager" src="../../assets/readme/struq-ui/keyboard-flow.gif" width="100%">
</p>

A list is the main working surface: rows you move through with the keyboard, an inspector beside them, a right-click menu with its actions in fixed groups and their keys, and multi-select with a bulk bar. Enter opens a record as its own page with a pager that keeps the list's order, and Esc takes you back to the row you came from. One key table drives the listener, the help sheet and the hints, so they never disagree.

## The same app on a phone

<p align="center">
  <img alt="The starter app on a phone: the task list, a record, the overview and the confirm screen" src="../../assets/readme/struq-ui/phone-strip.jpg" width="100%">
</p>

There is no separate mobile build. Below a tablet width on a touch screen the sidebar becomes a tab bar, rows grow to a thumb's size, figure tiles fold to two columns, and menus and popovers become sheets you drag to dismiss. Every control is checked against the edge of the screen at 360 and 390 pixels wide.

<p align="center">
  <img alt="Tapping through the tab bar on a phone" src="../../assets/readme/struq-ui/phone.gif" width="320">
</p>

## Heavy decisions get their own screen

Deleting one task runs at once and offers an undo. Deleting forty asks for more. The confirm ladder has three steps: a reversible action runs now with an undo toast, a medium one holds for 600ms on an inline button, and a heavy one opens a full-screen confirm. That screen names the consequence and lists what goes with it, and you hold the button for a second to confirm. Enter never confirms by accident, and the cancel button has the focus when the screen opens. A danger action that declares none of the three is routed to the full screen by default, and the check script flags it.

<p align="center">
  <img alt="The full-screen confirm: a large glyph, the title, the affected items and the hold button" src="../../assets/readme/struq-ui/takeover-dark.jpg" width="100%">
</p>

## Back office patterns

The skill learnt its back office patterns from a working CRM: a band of figures above a list, sub-views in the header, grouped menus, record pages with a pager, settings in cards. Three more ship as components.

<table>
  <tr>
    <td width="50%"><img alt="Three-pane reader with sources, a two-line list and an open message" src="../../assets/readme/struq-ui/pattern-inbox-dark.jpg"></td>
    <td width="50%"><img alt="A week agenda with today marked and events as blocks" src="../../assets/readme/struq-ui/pattern-agenda-light.jpg"></td>
  </tr>
  <tr>
    <td colspan="2"><img alt="Entity cards in a grid with a waiting-on-you table above" src="../../assets/readme/struq-ui/pattern-cards-dark.jpg"></td>
  </tr>
</table>

## What is inside

| Part | What it gives your agent |
|---|---|
| [`SKILL.md`](SKILL.md) | The entry point: the four pillars, the non-negotiables, the build order and a map of the references |
| [`references/`](references) | Exact values and the reason for each: tokens, motion, layout stability, the shell, states and components, copy, data display, interactions, platforms, icons, back office patterns, auth screens, enforcement and the banned list |
| [`kit/tokens.json`](kit/tokens.json) | One source for every value. `build-tokens.mjs` writes CSS for the web, TypeScript for React Native, Swift and Kotlin, and fails on any contrast miss |
| [`kit/components/`](kit/components) | React components: app shell, list with inspector, record page, right-click menu, bulk bar, command palette, KPI tiles, charts, settings rows, sheets, toasts, the hold button, the full-screen confirm and the sign-in screens |
| [`kit/native/`](kit/native) | Starter kits for React Native, SwiftUI and Compose that read the same tokens |
| [`scaffold/`](scaffold) | A working starter app with five screens, fixtures for every state, and a frames page that shows any route at four widths |
| [`examples/struq-ui-gallery/`](../../examples/struq-ui-gallery) | The showroom: every component in every state, both themes, both densities |
| [`DECISIONS.md`](DECISIONS.md) | The log behind every rule, each with its source and who decided |

## Install

```bash
npx @struq/ui@latest
```

That copies the skill into every AI coding tool it finds: Claude Code, Cursor, Codex, OpenCode, Gemini CLI, GitHub Copilot and Windsurf. Add `--claude`, `--codex` and so on for one tool, or `--project` to install into the current project. Run it again to update, or add `remove` to take it out. The Struq skill for websites is its own package: `npx @struq/skill@latest`.

By hand: copy `skills/struq-ui` from [struqapp/struq-design](https://github.com/struqapp/struq-design) to `~/.claude/skills/struq-ui` (Claude Code) or `~/.agents/skills/struq-ui` (Codex).

Then ask for an app screen as you normally would. The skill triggers on dashboards, settings pages, lists, tables, forms, dialogs, toasts, sheets and anything else that is app UI. Marketing and landing pages belong to the Struq skill, which this one sits beside.

## Start an app

```bash
node ~/.claude/skills/struq-ui/scaffold/create.mjs my-app --name "My app"
cd my-app
npm install
npm run dev
```

You get the shell, the meaning registry, the format module, five screens and the gates wired in. Your agent replaces the sample domain in `src/domain` and keeps the rest.

## Check the work

```bash
npm run check   # the static rules: tokens, dashes, icons, copy, unsafe danger actions
npm run proof   # Playwright at 360, 768, 1280 and 1920 in both themes
```

The proof walks every route and fixture and fails on a contrast miss, a text budget overrun, a page that scrolls, a control past the screen edge, a console error or any layout shift. Open `/frames.html?path=/overzicht` in a created app to see one route at four widths side by side.

## Platforms

| | Web | Tauri, Electron | React Native | SwiftUI | Compose |
|---|---|---|---|---|---|
| Tokens | yes | yes | yes | yes | yes |
| Components | the kit | the same | starter kit, typechecked | starter kit | starter kit |
| Icons | `@struq/icons` | the same | react-native-svg | asset catalog export | VectorDrawable export |
| Gates | check and proof | the same | check and `tsc` | check, then Xcode | check, then Gradle |

## Honest limits

- The SwiftUI and Compose kits are written against the generated tokens but have not been through a compiler yet. Expect small fixes on the first Xcode or Gradle build.
- Copy defaults to Dutch with an English locale beside it. The copy rules are written for both.
- The look is one look on purpose: a warm neutral, one accent, Onest at a few fixed weights. The skill is for apps that should feel calm and precise. It will not make a playful consumer app.
- The skill decides how a screen is built. It does not design your product's information architecture for you.

## Licence

MIT, see [LICENSE](../../LICENSE). The kit uses [Onest](https://fonts.google.com/specimen/Onest) and JetBrains Mono under the SIL Open Font License, and [`@struq/icons`](https://www.npmjs.com/package/@struq/icons), Sonner and Radix under MIT.

<br>

<p align="center">Made by Struq</p>
