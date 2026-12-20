# Interactions: the hard patterns

Toasts, sheets, swipe, long press, desktop keys, selection, right-click menus and bulk actions (section 18), reorder, pull to refresh, haptics, the confirm ladder and hold to confirm, undo, autosave, inline edit, wizards, first-run building, onboarding, decision queues and quick preview (D-160). Each pattern gives when to use it, exact values, the accessibility alternative and the psychology behind it with its grade. Where the kit has the component, this file names it, its props and its file, and does not repeat its code (D-208); where it has none, the pattern is a spec to build to (marked "no kit component").

Conventions:
- Velocity is logical px per ms (CSS px, pt or dp), measured over the last 100 ms before release. 1 px/ms is 1000 px/s.
- Kit components are React DOM (web, Tauri, Electron); native apps build the same specs with platform components (D-209). The component table is `platforms.md` section 5.
- Evidence grades: STRONG, MODERATE, WEAK, or craft (no study behind it, kept because the source apps agree).
- Motion uses the house curve and tokens from `motion.md`; this file names only the values a pattern adds (D-070, D-071). Numbers come from the `gesture`, `toast` and `motion.hold` blocks of `tokens.ts`; never retype them.

## 0. Ground rules for every gesture

| Rule | Detail | ID |
|---|---|---|
| A gesture is never the only way | Every swipe, drag, long press and hold has a visible control with the same words | D-160, D-163, D-165 |
| Drag follows the finger 1:1 | No transition while dragging; transitions begin on release | D-073 |
| Release is a spring that carries the gesture's velocity | Clamped at the rest edge so it never overshoots; tweens drop velocity | D-076 |
| Crisp | Press applies at 0 ms; the focus line appears at 0 ms and never animates | D-073 |
| Haptics are sparse | None on taps or navigation; always paired with a visual change | D-167 |
| Reduced motion keeps every state | Removes travel, scale, moving loops and number rolls; keeps 120 ms opacity, the linear hold fill and opacity-breathing loaders | D-081, D-173 |
| Targets | Web fine pointer at least 24, web coarse 44, iOS 44pt, Android 48dp; the visual may be smaller while the hit area grows | D-063 |
| One highlight, one layer | Esc peels one layer | D-123, D-128 |

| Gesture | Alternative | Standard |
|---|---|---|
| Swipe row | Button or overflow menu item with the same words | WCAG 2.5.1 (A) |
| Drag reorder | "Omhoog" and "Omlaag" in the row menu, and keyboard | WCAG 2.5.7 (AA) |
| Toast swipe | Close button on every action and error toast | WCAG 2.5.1 |
| Sheet drag | Visible Close button, Esc, tap outside | WCAG 2.5.1 |
| Hold to confirm | Keyboard hold, and a click without a hold opens a verb confirm | WCAG 2.1.1 |
| Long press | A visible "more" button on every item that has a menu | HIG context menus |
| Pull to refresh | Refresh button plus visible freshness | D-166 |

## 1. Platform component or kit component (D-106)

The table of K (kit), P (platform) and S (spec only) per pattern is owned by `platforms.md` section 5. Platform navigation, present and predictive-back transitions stay system-timed; system chrome keeps its material; D-040 governs app content.

## 2. Toasts (D-161, D-144)

This section owns toast behaviour; `copy.md` owns the words. Kit: `Toaster` (prop `aboveTabBar`, set from `useNavMode`), `notify.undo(message, undo)`, `notify.result(message, { action })`, `notify.failure(message, { retry, decision })`, `notifyUndo(message, undo)` with `runUndo()` and `undoDepth()`, `setKeepNotificationsOpen(on)` (`kit/components/Toaster.tsx`, `undo.ts`). The three `notify` functions are the only doors in; anything else is inline.

**When.** Only for three reasons: undo for an action that just ran, a result that happened out of view, or a failure. Never a restatement of what the user just watched. Saving shows nothing unless it fails (D-144).

| Case | Toast? | Dutch | English |
|---|---|---|---|
| Deleted a row | Yes, with undo | "Taak verwijderd" + "Ongedaan maken" | "Task deleted" + "Undo" |
| Export finished while on another screen | Yes | "Export klaar" + "Openen" | "Export ready" + "Open" |
| Save failed | Yes, persists | "Opslaan mislukt. Controleer je verbinding." + "Opnieuw proberen" | "Save failed. Check your connection." + "Try again" |
| Saved a setting | No | | |
| Created an item the user just saw appear | No | | |
| Error that needs a decision | Persistent: inline, or a banner over the top margin | | |

**Values (D-161), from `toast` and `motion` in `tokens.ts`:**

| Value | Number |
|---|---|
| Life | 4000 ms; with an action 10000 ms; an error needing a decision persists until closed |
| Max visible | 3 on web, 1 on native |
| Close button | On every action toast and every error toast |
| Pause on | Hover, focus-within, pointer-down, hidden tab (the kit owns the timer, so focus pauses it, which Sonner cannot do) |
| Swipe dismiss | Web: Sonner's built-in swipe, close enough (D-182). Native and custom toasts: 56 px or 0.3 px/ms |
| Position | Desktop bottom right; mobile bottom centre above the tab bar (`aboveTabBar`); offset 16 |
| Width | `min(24rem, 100vw - 32px)` |
| Live region | `aria-live="polite"`; never move focus into a toast |
| Setting | "Meldingen open houden" (keep toasts until closed; `setKeepNotificationsOpen`). "Meldingen" is the reserved word for in-app toasts; OS push is "Pushberichten" (D-219, `copy.md` section 3) |
| Hotkey | Alt+T jumps to the toast region (D-199, D-200) |
| Skin | `.s-float`, hairline, `shadow-float` (D-041, D-210), status glyph, one action, close; no rich colours |
| Motion | Enters with a 16 px rise and scale 0.98 over 240 ms (surface), exits over 170 ms on the house curve (D-071, D-072, D-172) |

**Rules.**
- Every toast action also exists elsewhere (D-161): Undo is also Cmd/Ctrl+Z (`notifyUndo` and `runUndo` share one stack, so an undo never runs twice), a trash view or the row menu. A time-limited action that exists only in the toast breaks WCAG 2.2.1.
- Android: pass the duration through `AccessibilityManager.getRecommendedTimeoutMillis`; Compose `SnackbarHost`, one at a time (`Short` 4000, `Long` 10000).
- Do not stack a confirm and an undo toast on the same action (section 9).
- The toast stack publishes its height to `--scroll-pad-bottom` so a toast never hides the focused control (WCAG 2.4.11, D-090); toasts never push content (D-096).
- Place the result near the action when it matters; a corner toast is easily missed (change blindness, STRONG as a perceptual finding).

**Files the app generates (an invoice PDF, a CSV export).** One helper, `kit/download.ts`, so every app does it the same way:

- **The name.** `fileName({ kind, parts, date, ext })` gives `{soort}-{delen}-{yyyy-mm-dd}.{ext}`: lowercase, ASCII, hyphens, no spaces or accents, 80 characters at most. A document carries its number (`factuur-wp-2026-1042.pdf`), an export the day it was made (`bestellingen-2026-12-19.csv`), a filtered export its filter (`bestellingen-verzonden-2026-12-19.csv`). The user can read what it is from the name alone.
- **Pending.** `useDownload()` returns `{ pending, run }`. `<Button glyph="download" pending={dl.pending} onClick={() => dl.run({ name, make })}>`: the label and width never change (D-092), a second click while it works does nothing, and `make` may be async (a render, a fetch).
- **The toast.** A browser shows its own download bubble, so the user watched the file land: no toast ("never restate what the user watched"). A desktop shell (Tauri, Electron) saves without one, so a toast names the file: "Bestand klaar: factuur-wp-2026-1042.pdf", with "Tonen" when the shell can reveal the folder. That is the out-of-view result of the table above. `visible: false` forces it for a silent folder in a browser; a failure is always a toast with "Opnieuw proberen" ("Downloaden mislukt: {name}").
- **From an Action (no hook).** `run` of an `Action` is not a component, so it cannot call `useDownload`. Call the plain `download({ name, make })` from `kit/download.ts`: the same save and the same toast rule, a promise of whether the file saved, and no `pending` (the action's own surface shows none). `saveFile` is the bare save with no toast and is not the path for an action. A button inside a component keeps `useDownload` for its `pending`.
- **The door.** The button, the row menu and the palette share one `Action`/handler like any action (section 18.1); a generated file is never reachable from the toast alone.
- **The file's own colours.** An invoice or a report you generate is a document, not a screen: it does not use the app's theme. Its colours are in `data-display.md` section 5.4 ("Generated documents").

**Why.** Prefer undo to confirm for anything reversible: loss aversion and confirm habituation (MODERATE; Raskin's rule has no head-to-head trial). Peak-end (MODERATE as a lever): do not make the toast the peak of a flow.

## 3. Bottom sheets (D-162, D-225)

Kit: `Sheet` (`kit/components/Sheet.tsx`). Props: `open`, `onOpenChange`, `title`, `description`, `dirty`, `children`, `footer`, `className`. One height: its content, capped at 90dvh; no snap points. It is `.s-float` (D-210). Native sheets use the system detents (`.medium`, `.large`; Material half expanded 0.5) (D-183). Built on Radix Dialog plus `motion` drag, not vaul, which is unmaintained and hard-codes its curve and thresholds.

**When.** On a coarse pointer below md, menus, pickers, filters and quick actions become sheets (`useSheetMode`; never on width alone, D-104, D-225). A sheet standing in for a menu takes the popover layer (D-066). Forms of more than 2 steps are a full-screen flow, not a sheet (section 13). One sheet at a time.

| Value | Number (D-162, `gesture.sheet`) |
|---|---|
| Dismiss | Dragged at least `min(96 px, 25% of its height)` OR released at 0.5 px/ms or faster (velocity over the last 100 ms) |
| Slop | 8 px touch, 3 px mouse |
| Upward rubber band | 0.22 |
| Overdrag max | 48; the body extends 48 below the edge so no gap shows |
| Scrim | Follows drag progress while dragging; fades on surface timing otherwise (240 in, 170 out) |
| Release | The `move` spring, clamped at the rest edge |
| Tap outside | Dismisses, unless the sheet holds unsaved input |
| Grabber hit area | 44 (48 on Android); visible whenever the sheet can be dragged |
| Max width | `--shell-sheet-max-width` (40rem) on wide screens |

**Rules.**
- One close path for scrim tap, swipe, Esc and the Close button. With `dirty` set, every way of closing asks first ("Wijzigingen gaan verloren", with "Weggooien" and "Verder bewerken"; HIG: swipe-down with unsaved changes confirms).
- A visible Close button and `aria-modal`; focus is trapped and returns to the trigger.
- Keyboard avoidance: a form sheet extends or fills so the focused field is never covered; do not animate a backdrop blur while the keyboard moves. Blur on the scrim only after the sheet settles. No shadow beyond `.s-float`'s.
- Haptic: one `threshold` tick when the drag crosses the dismiss point, a second when it crosses back (D-167). None on open, snap or rest. Native: expose the grabber as an accessibility action.

**Why.** A sheet is staged disclosure with a partial reveal (progressive disclosure, MODERATE). Distance OR velocity matches every platform library. Pair every gesture with a visible alternative (Jakob's law, MODERATE). Touch targets: Fitts (STRONG).

## 4. Swipe rows (D-163)

Kit: `SwipeRow` (`kit/components/SwipeRow.tsx`). Props: `children`, `leading` (one safe `SwipeAction`, revealed to the right and committed by a full swipe), `trailing` (each needs a tap; at most 3 actions in total), `rowLabel` (the name of the overflow button), `className`. A `SwipeAction` is `{ id, label, glyph, run, tone }` with `tone` `neutral`, `danger` or `primary`. It swipes only on a coarse pointer and always renders the overflow menu.

**When.** Touch lists only, for frequent row actions in a queue or inbox. Desktop rows use hover actions and the context menu.

| Value | Number (D-163, `gesture.swipeRow`) |
|---|---|
| Reveal | 56 |
| Commit | Half the row width, or 0.5 px/ms |
| Action min width | 72 |
| Max actions | 3 |
| Full swipe | Only for the leading, safe action (archive, mark done); trailing actions (delete) reveal and need a tap |
| Haptic | One `threshold` tick at the commit crossing, a second if crossed back (D-167) |

**Rules.**
- Every swipe action also exists as a button with the same words in the row menu (WCAG 2.5.1). Expose swipe actions as accessibility actions so TalkBack, Switch Access and VoiceOver can use them.
- Direction carries meaning only in decision queues (section 16, D-080). Elsewhere, leading is the safe action, trailing the risky one. A destructive swipe is reversible with undo, never a hold (D-126, D-163).
- Release uses the snap spring; a vertical drag scrolls and never swipes; a full swipe commits the safe action (`canon-touch.spec.ts` `[proof]`).

**Platform.** RN: `ReanimatedSwipeable` (raise `overshootFriction` for native feel; tick once when the drag crosses half the row). SwiftUI: `.swipeActions(edge:allowsFullSwipe:)`. Compose: `SwipeToDismissBox` (56 dp positional threshold), one action per edge plus the overflow menu.

**Why.** Hidden gestures hurt discoverability, so the visible alternative is required (Jakob MODERATE). The commit threshold is craft backed by platform defaults.

## 5. Long press and context menus (D-164)

Kit: `Menu` is the subject menu and becomes a sheet on a coarse pointer below md. `ContextMenu` (`kit/components/desktop/ContextMenu.tsx`) wraps one element with a right-click menu on a fine pointer and the long press below on touch, both from the same items as its `Menu` (section 18.3). Build any other long press to the values below, reading `gesture.longPress`.

**When.** For secondary actions on an item. One subject menu: every person, item or record opens the same menu wherever it appears (D-013).

| Value | Number (D-164) |
|---|---|
| Web | 500 ms; cancel after 10 px of movement |
| Native | The system value (iOS 0.5 s, Android `getLongPressTimeout()`; users can lengthen it) |
| On touch | A long press on a row always opens its context menu. A hold button is separate: it is an explicit button, so it works on touch (D-217, section 9) |
| Haptic | One `lift` on recognition, then the menu opens (D-167) |

**Rules.**
- Pair with a visible "more" button on every item that has a menu; every item exists in the main interface too (HIG). Keep menus short: groups in the D-260 order (Openen, Maken, Bewerken, Verplaatsen, Versturen, Kopieren, then danger), at most one submenu level.
- Keyboard: the Menu key or Shift+F10 opens it. Icon-only controls without a menu show their label on long press, since touch has no tooltips (D-127).
- Android: set `onLongClickLabel` so TalkBack does not say "double tap and hold". iOS: `.contextMenu`.
- Radix `ContextMenu` opens on touch after its own fixed delay (700 ms in current source; check on upgrade), so the kit's `ContextMenu` opens the menu itself from pointer events to hold the 500 ms: it starts a timer on a non-mouse `pointerdown`, cancel on `pointerup`, `pointercancel` or movement past `gesture.longPress.moveCancel`, fire `haptic("threshold")` then open the menu, and swallow the native `contextmenu` event.

**Why.** Following platform conventions spends novelty only on the product's core idea (Jakob, MODERATE). A hidden gesture needs a visible twin (craft).

## 6. Drag reorder (D-165)

No kit component: build to the values below with `@dnd-kit` on web, `.onMove` with edit mode in SwiftUI, and a handle plus a pan gesture with keyboard-equivalent accessibility actions in Compose and RN. Values are in `gesture.reorder`.

**When.** A list whose order the user owns (priorities, pinned items). Not for order-independent lists.

| Value | Number (D-165) |
|---|---|
| Mouse start | After 4 px of movement |
| Touch start | After 250 ms held, within 5 px |
| Handle | Always present; hit area 44 (48 on Android); `touch-action: none` on the handle only so the list still scrolls |
| Auto-scroll | A 48 px edge zone, speed rising to 12 px per frame at the edge (craft, unsourced) (D-184) |
| Pick-up look | The selected ground, scale 1.02 and a `--line-strong` edge, no shadow; the drop settles on the `move` spring (D-184, D-076) |
| Keyboard | Always: Space picks up, arrows move, Space drops, Esc cancels |
| Announce | Live region: "Verplaatst naar positie 3 van 8" (Moved to position 3 of 8) |
| Haptics | `lift` on pick up, `drop` on drop (D-167); none per row crossed |
| Menu alternative | "Omhoog" and "Omlaag" in the row menu (WCAG 2.5.7) |

The pick-up carries no shadow because D-040 and D-041 forbid shadows on in-flow surfaces; the lift reads through the selected ground, the 1.02 scale and the edge (D-184). **Why.** Fitts (STRONG) for the handle size; WCAG 2.5.7 requires a non-drag alternative.

## 7. Pull to refresh (D-166)

**When.** Native touch lists only. Never on desktop, never on web and never on dashboards: use a refresh button plus visible freshness (D-153, D-166; `FreshnessControl`, `data-display.md` section 7).

| Value | Number (D-166, `gesture.pullRefresh`) |
|---|---|
| Trigger | 80 |
| Resistance | 0.5 |
| Content | Stays visible and shifts down by the indicator height; release returns to the spinner height, not zero |
| Haptic | One `threshold` tick at the trigger, if the platform control does not already give one |
| Platform | `RefreshControl`, `.refreshable`, `PullToRefreshBox` |

On web, never hijack the browser's pull to refresh; contain overscroll only inside inner scroll regions (`overscroll-behavior: contain`). Always provide the visible refresh button on native too, and show the freshness label updating after release. **Why.** Craft backed by platform parity (Android 80 dp and 0.5).

## 8. Haptics (D-167)

Kit: `haptic(kind)`, `setHapticsEnabled(on)`, `hapticsEnabled()` (`kit/components/haptics.ts`; the web kinds are `threshold`, `success` and `error`). The per-platform event mapping is generated: `haptics.events` in `tokens.ts`, `StruqTokens.Haptics` in Swift and Kotlin; `platforms.md` section 7 owns the table and the RN helper.

- None on ordinary taps or navigation. One per action, throttled 50 ms (`haptics.throttleMs`, an unsourced defensive default, craft), always paired with a visual, a user toggle ("Trillingen"), none on iPad or Mac.
- Never per scroll tick or animation frame. Honour the system setting; never bypass it.
- Android guidance: a short click is 10 to 20 ms, but avoid one-shot vibrations for key clicks; given buzzy haptics or none, choose none. So the web has no `select` or `tap`.
- Web vibration: Android Chrome only (none on any iOS or Safari), feature-detected with `'vibrate' in navigator`, needs sticky user activation. Never use the iOS 18 `<input switch>` trick.

Events and when they fire: `select` a picker or segment step; `toggle` a switch flips; `threshold` a swipe commit, the sheet dismiss point or the refresh trigger; `lift` a long press recognised or a drag picked up; `drop` a reorder dropped; `success` a hold completes or an out-of-view success; `warning` a soft stop; `error` a rejected action.

**Why.** Haptics help typing-like input (MODERATE) and are unproven for generic confirmation (WEAK), so they are never the only signal and never decoration.

## 9. The confirm ladder (D-126, D-217)

This table is the one confirm ladder; `states-and-components.md`, `copy.md` and `anti-patterns.md` point here. Pick the lightest tier that is honest.

| Tier | Which actions | Behaviour |
|---|---|---|
| Reversible | Trash, archive, mark done, unassign | Runs now, with an undo toast (section 11) |
| Medium | No undo, local loss: delete without trash, revoke access | `HoldButton` `level="medium"`, 600 ms |
| Heavy | Irreversible, outward or many items: delete a project, empty a bin, delete in bulk, revoke a key, end a subscription | The confirm takeover: a full screen with a 1000 ms hold (section 9.1, D-267) |
| Outward | Leaves the building: send to a client, publish, pay, invite | Asks twice: a verb confirm dialog, or `AskTwiceButton` inline in a decision queue (section 16) |

The verb confirm names the object and the consequence and its button repeats the verb: "Project verwijderen" (en "Delete project"), never "OK" (D-174). Never stack a confirm and an undo toast on one action.

**A dialog that asks for the content is itself the confirm.** An outward action that needs input (a mail to a customer, a refund with an amount, a note that is sent) opens a compose or amount dialog; the dialog is the "asks twice": the first ask is the button that opened it, the second is its own primary ("Mail versturen", "Terugbetalen"), which names the verb and the object. Do not follow it with a second "Weet je het zeker?". The dialog's dismiss twin is "Annuleren" ("Terug" when the verb is annuleren, D-261). **Where undo applies.** A reversible change that is done from a menu or a key (status, owner, deadline, archive) has the undo toast and needs no confirm. An outward action cannot be taken back once sent, so it gets no undo toast: the sent result is a toast only if the user cannot see it (copy.md section 6) and the thing sent stays readable in the object's activity. Something half-way (a refund that is only drafted) may offer undo until it leaves.

Kit: `HoldButton` (`kit/components/HoldButton.tsx`). Props: `level` (`medium` or `heavy`), `children` (verb plus object), `onConfirm`, `onFallback`, `variant` (`danger` or `secondary`), `size` (`md`, or `lg` for the takeover), `className`. The medium hold lives inline; the heavy hold lives on the takeover (section 9.1). It rests as a secondary button with danger ink; the danger fill grows only while held (D-217). It is an explicit labelled button, so it works on touch; a long press on a row still opens the context menu (D-164).

| Value | Number (D-126, D-185; `motion.hold`) |
|---|---|
| Fill | Linear, the only curve besides the house curve, because it shows time (D-070, D-226) |
| Early release | Drains back over 200 ms on the house curve |
| Keyboard | Hold Enter or Space; key repeat ignored; keyup cancels |
| Assistive tech | A click with no pointer hold (`event.detail === 0`, as VoiceOver and TalkBack send) calls `onFallback`, which opens the verb confirm |
| Android | Scale both holds by `getLongPressTimeout() / 400` |
| Completion | `success` haptic (D-167) |
| Reduced motion | The fill stays continuous and linear because it is information; no scale (D-173) |
| Where | Only on a labelled hold button with a visible fill; never a bare press |
| Signal | The verb label plus a hold glyph in the icon slot. A plain click fills 20 percent, drains, and shows the tooltip "Houd ingedrukt" (en "Press and hold") (D-185) |

Label the button with verb plus object; the fill is the affordance. A long help line is an Intuitive failure (D-010); the hint lives in the tooltip and `sr-only` only. `canon-touch.spec.ts` checks that a held button confirms and a tap does nothing `[proof]`.

**Why.** The principle is a forcing function: deliberate friction for rare irreversible acts (STRONG as a principle, WEAK as hold-specific evidence). Spend it rarely so it keeps its meaning: generic, frequent confirms habituate (MODERATE).

### 9.1 The confirm takeover (D-267)

A heavy decision gets its own full screen. Ruling (2026-12-20): a dedicated confirm where you hold to go through "feels good", and a screen of its own says this one is different without a second dialog. Heavy means irreversible, outward or many items. Everything lighter keeps its tier: reversible runs now with undo, medium holds 600 ms on an inline `HoldButton`.

Kit: `ConfirmTakeover` and `confirmHeavy` (`kit/components/ConfirmTakeover.tsx`, `confirmHeavy.ts`). An action asks with `await confirmHeavy({ ... })`, which resolves `true` only when the hold completed and `false` when the person went back. The app mounts one `ConfirmHeavyHost` beside its `Toaster`; a screen that wants it declaratively renders `ConfirmTakeover` itself. A host must exist: without one `confirmHeavy` says so in the console and resolves `false`.

| Option | Meaning |
|---|---|
| `title` | Names the consequence with its object or count, as a question, at most 8 words: "Project Website verwijderen?", "47 taken verwijderen?" |
| `consequence` | One line on what goes with it. The kit appends "Dit kan niet ongedaan worden gemaakt." after it, so the screen always says so |
| `items`, `total` | The names of what is affected. The screen shows the first three and then a counted "en 9 meer" (`total` is the full count when `items` holds only a few) |
| `confirmLabel` | The hold button's label, verb plus object ("Project verwijderen"); the dismiss twin follows from it (`dismissLabel`, D-261: "Annuleren", or "Terug" when the verb is itself annuleren) |
| `glyph` | The action's glyph, shown at 40 in danger ink. Default `delete` |

| Part | Rule |
|---|---|
| Floor | The opaque floor (`.s-floor`) over the whole app, never glass or blur. The z layer comes from the tokens: the screen sits at the palette layer, so a toast (150) still shows above it |
| Column | One centred column at the reading measure (`--shell-measure-prose`): glyph, title, line, the affected items between hairlines, then the buttons |
| Buttons | The dismiss twin first in reading order, the large heavy `HoldButton` (1000 ms, linear fill, verb plus object) beside it |
| First focus | The dismiss twin, never the hold button. Focus is trapped inside; when it closes, focus goes back to what opened it while that is still on screen (a button yes); a menu item has gone with its menu, so focus goes to the list's current row, else the main region, never the page body. One confirm per opening, and only while it is open: a hold that finishes after Esc or during the exit does nothing |
| Esc | Closes it (a layer back), like the dismiss twin |
| Enter | Never confirms. A press of Enter on the dismiss twin goes back. **Holding** Enter or Space on the hold button confirms (repeat ignored, keyup cancels) |
| Assistive tech | A click without a hold arms the hold button ("Bevestigen"), the next click confirms (the default `HoldButton` fallback) |
| Haptic | The `success` haptic fires at completion, through `haptics.ts` (Android Chrome only on the web) |
| Reduced motion | The screen fades over 120 ms and nothing travels; the hold fill stays, it is information (D-173) |
| Phone | The same screen. The column centres in the space the buttons leave and the buttons sit in the thumb zone above the safe area, the hold button on top, full width |

An action marks itself heavy with `heavy(targets)` on the `Action`: it returns the options above for those targets, or `null` when they need no takeover (one task with an undo toast, where seven tasks are heavy). `runAction` is the one path every surface shares, so the key, the row menu, the right-click menu, the bulk bar and the palette all open the takeover, and the action's `run` only runs after a yes. A heavy action returns no undo (a confirm and an undo toast never stack); the result may be told in a toast when it happened out of view (`notify.result`). **A danger action is safe by default.** An `Action` with `danger: true` must declare how it is safe: `heavy` (the takeover), `safe: "undo"` (it is reversible, and `run` returns an `ActionResult` with an `undo`) or `safe: "hold"` (a medium `HoldButton` guards it where it is reached). With none of the three, `runAction` routes it to the takeover through `defaultHeavy` (its label as the title, the count as the line) on every surface, the bulk bar included, and in development warns once with the action's id. Give it `heavy` to name the object and say what goes with it. A `safe: "undo"` action whose `run` returns no undo warns once in development too, because the claim is then false. No danger action runs directly by default (D-217, D-267).

**The routing, one rule for every surface (D-275).** `runAction` decides, from the targets and `safe`: a danger action on **more than one target** opens the takeover whatever `safe` says (the bulk bar, a multi-row key, the palette on a selection); on **one target**, `safe: "undo"` runs at once with its undo toast, `safe: "hold"` opens the takeover with the **medium 600 ms hold** (a key, a menu, the palette and the bulk bar have no hold of their own, so `run` is never called from them), and an action with no declaration opens the takeover with the heavy hold. Only a `HoldButton`'s own `onConfirm` runs a `safe: "hold"` action, through `runHeld(action, targets)`. `confirmHeavy` takes `hold: "medium"` for that case; the default stays the 1000 ms heavy hold.

**Why.** A forcing function for rare irreversible acts: the full screen takes the eye off everything else (STRONG as a principle), and the hold is the deliberate friction (WEAK as hold-specific evidence). Spend it rarely: a takeover for something light habituates (MODERATE). Never use it for a reversible action.

## 10. Quick preview (D-018)

No kit component: build to the values below. **When.** In a list or table, to see a row's content without opening it and without losing the place.

- **Space** on a focused row, or a **600 ms rest** of the pointer (mouse only), previews the row. The preview never takes focus; Esc or moving away closes it (D-018, D-128). In a list with an inspector Space toggles the row in the selection instead, because the inspector is the preview (D-258, section 18.2); `ListView` takes `space="preview"` with `onPreview` for a list without one.
- It shows what the row shows plus a little more, and everything in it also exists in the record. Disclosure never regresses (D-018).
- Hoverable, dismissible, persistent while the pointer is on it (WCAG 1.4.13). It uses the popover layer (`Popup`), enters at the micro duration with scale 0.97 and exits at 80 ms (D-071, D-074).
- Touch: no rest preview. A long press opens the context menu (D-164), where "Voorbeeld" (Preview) is an item.

**Why.** Progressive disclosure (MODERATE) at the inspect depth: one press away and one Esc back (D-010).

## 11. Undo, optimistic UI and loaders

**Ladder.** The tiers are section 9. Reversible and cheap: do it and offer undo (`notifyUndo`). Reversible but costly: undo for 10 s. Irreversible: hold or a verb confirm.

**Response tiers** (MODERATE, approximate human limits). Budget to the tiers (D-091, D-095):

| Wait | Show |
|---|---|
| Up to about 100 ms | Pressed state and optimistic change; nothing else (D-073) |
| 100 ms to 1 s | Pending button: the spinner replaces the icon slot, label and width hold (`Button pending`, D-092). Skeleton hidden for the first 200 ms (D-091) |
| 1 s to 10 s | Skeleton twin for known layouts, shown at least 300 ms (`ReadState`, D-091); a quiet inline spinner for a single module |
| Over 10 s | Determinate progress with bytes and rate and a way to cancel (D-095) |

**Rules.**
- Apply the change at once, then confirm. On failure roll back visibly: restore the item, show the failure reason and fix in an inline error and a failure toast (`notify.failure`, D-141, D-144).
- Delay the real server delete until the undo window closes, or soft delete (10 s with an action toast, D-161). With TanStack Query: cancel queries and set the optimistic data in `onMutate`, call `notifyUndo` with the restore, roll back in `onError`, invalidate in `onSettled`.
- Cmd/Ctrl+Z undoes the last action everywhere it is safe (`runUndo`); do not limit undo depth and show the result of undo.
- Narrate real work only: "Leest 3.412 rijen". Never add a delay or a fake step to look thorough (labor illusion, MODERATE, with an ethics line).

**Why.** Undo beats confirm for reversible acts (MODERATE). Determinate progress beats silence (MODERATE); skeletons beat spinners only for known layouts in the 1 to 10 s range (WEAK to MODERATE, so not a blanket rule).

## 12. Autosave and inline edit (D-144)

Kit: `useAutosave(save)` returns `{ status, commit, retry }` (status `idle`, `saving` or `failed`); `SaveLine` is the reserved message line; `InlineEdit` props `label`, `value`, `onCommit`, `validate`, `hideLabel`, `className` (`kit/components/Autosave.tsx`).

**Autosave.** Saves on idle, on blur and on leave. Shows nothing unless it fails. A failure shows an inline persistent message in a reserved slot with a retry: "Niet opgeslagen. Opnieuw proberen", announced politely (D-096, D-141). The draft is kept; leaving with unsaved changes asks. The last-saved time lives in the record's meta line, readable on demand (D-016), not as a recurring flash.

**Inline edit.**
- Click, Enter or F2 starts an edit; on touch, tap. The display and the field share one box so nothing shifts (D-092). Hover is the ground only, never a lift (D-120).
- Enter and blur commit; Esc cancels. Validate on blur (NN/g); an error keeps the field open with cause and fix beside it (D-141).
- Fields use 16 px text under a coarse pointer (D-055) and show their focus on mouse focus too: the edge turns the focus colour with a 3px halo outside, and the field keeps its ground (D-121, D-241).
- A committed edit autosaves and is undoable with Cmd/Ctrl+Z; it does not toast (D-144).

**Why.** Recognition over recall (STRONG). Design resume, not memory: keep state and say what is saved (resumption MODERATE; the Zeigarnik memory claim failed replication, WEAK).

## 13. Wizards and steppers (D-168, D-222)

Kit: `Wizard` (`kit/components/Wizard.tsx`). Props: `steps` (each `{ id, title, heading, optional, validate, render(ctx) }`; `ctx` is `{ values, set, errors, blur }`), `initial`, `storageKey`, `onFinish`, `onClose`, `finishLabel` (default "Klaar"), `className`. It renders the numbered stepper (`nav` "Voortgang", `aria-current="step"`, completed steps with the check glyph), which is the visible count, a screen-reader-only count, the descriptive next button, Back and Close.

**When.** Novice or infrequent tasks: setup and configuration. Not for frequent tasks or order-independent steps. On mobile, more than 2 steps is a full-screen flow, not a sheet. Avoid a wizard inside a modal inside a sheet.

| Rule | Detail |
|---|---|
| One screen (D-222) | Steps swap in place: a 6 px rise and a crossfade at the surface duration (the page-body preset); never a sideways slide, since direction means something only in decision queues (D-080). Native wizards are one screen, not stack pushes |
| Leaving (D-222) | Close is the leading control on step 1, Back replaces it after step 1, and Close stays reachable at the far end. Leaving keeps progress for resume |
| Count | The numbered stepper is the visible count. "Stap 2 van 4" and "Laatste stap" are `sr-only`, so the count is said once and never repeated in words beside the stepper (D-250) |
| Steps list | Desktop shows all steps, current marked, completed with the check glyph, upcoming muted |
| Buttons | Descriptive: "Volgende: Teamleden", never a bare "Volgende" |
| Back | Never loses input; the draft per step is kept in memory and persisted |
| Validation | Reward early, punish late (D-250). A blur on a filled field validates it and shows its error; a blur on an empty field shows nothing. Next flags every empty required field and blocks only on blocking errors, with the reason beside the field |
| Optional | Marked "Optioneel" with "Overslaan"; counted in the progress |
| Resume | The step lives in `?stap=` or saved state (`storageKey`), so refresh or app kill resumes in place |
| Review | The last step is a summary before an irreversible submit |
| Progress credit | Endowed progress only for work already really done. No fake head start |
| Completion | End on a clear completed state, not a survey (peak-end) |
| Experts | Offer skip or the command palette |

**Why.** Goal-gradient (MODERATE): show remaining steps; do not stretch a short flow with filler. Endowed progress (MODERATE): credit only real work. Expertise reversal (MODERATE to STRONG): let experts skip. Resume (Ovsiankina, MODERATE). One concept per step is craft.

## 14. First-run building and the IKEA effect (D-169)

**When.** A new account, an empty workspace, the first dashboard. The user builds their first artifact in a guided flow that cannot fail. No pre-filled demo as the first experience. Build it with `Wizard` (section 13).

- Guided and cannot fail: defaults make success nearly certain; leave one small meaningful choice to the user; validation prevents an invalid state; an unreachable source shows a retry and keeps every earlier step.
- The user makes it: they name it, pick the question and connect the source. The first entry is typed or chosen, not shown filled in (generation effect).
- It ends in something that works, using their real data, not on a failed or half-complete build.
- Narrate real work: "Leest 3.412 rijen" with real counts; never a fake step.
- Empty state before the flow: an icon, one line and one action ("Eerste paneel bouwen", D-174; `EmptyState`). A ghost silhouette the size of the real result is allowed, with no invented numbers. Sample data is a later, explicit, clearly labelled choice.

```
(1) 2 3   Wat wil je weten?       [ Omzet ] [ Fouten ] [ Eigen vraag ]
1 (2) 3   Waar komt het vandaan?  [ Betaalbron verbinden ]   Optioneel: [ Overslaan ]
1 2 (3)   Jouw eerste paneel (live, met jouw gegevens)       [ Klaar ]
```

The numbers are the stepper, the bracketed one is current. The count in words is read to screen readers only.

**Why.** IKEA effect (MODERATE): labour raises value only when it ends in success. Generation effect: STRONG for memory, MODERATE as the UI rule. Misuse risks: manufacturing effort (long forms before value) and locking user-made work in.

## 15. Onboarding without tours

If a screen needs a tour, the screen is the bug (SKILL.md). The canon teaches through the interface itself.

- Empty states teach: an icon, one line, one action (D-125).
- A hint appears once, at first use, next to the thing it explains, and never again after dismissal or success. At most one hint is visible at a time (D-140, D-160).
- Practice is the real action, not a recorded scene (generation effect, D-169).
- Shortcuts live in tooltips and the palette (D-127, D-128); the "Sneltoetsen" sheet (`HelpSheet`) is generated from the same key table (`states-and-components.md` section 12).
- Setup checklists count real steps only (endowed progress, MODERATE, D-168).
- Copy budgets: card title at most 5 words, body at most 18 (D-140).
- No modal tours, no stacked coach marks, no reminders that nag about "80 percent complete" (D-140).

**Why.** Progressive disclosure (MODERATE); habituation to repeated prompts (MODERATE).

## 16. Decision queues (D-080, D-218)

No kit component for the queue itself: build it from `Panel`, `Button`, `FitList`, `SwipeRow` and `AskTwiceButton`. **When.** A queue where the user approves, sends back or postpones items one after another.

- The current item carries its verbs inline, always visible, outside the panel action limits (D-218). A reviewer sees the verbs and the item together; they are not a header action and not a dialog.
- The outward verb (send to the client, publish, pay) asks twice inline with `AskTwiceButton` (`kit/components/AskTwiceButton.tsx`). Props: `children` (verb plus object, "Klant informeren"), `confirmLabel` ("Versturen naar klant"), `glyph`, `onConfirm`, `className`. The first press turns the label into the confirm wording for the arm time, the `ask-twice` token (`motion.askTwice`, 3000 ms, emitted as `--ask-twice-arm`; D-218), which `AskTwiceButton` reads through the generated tokens (`ARM_MS`) and no screen types; the second press sends; Esc or blur disarms. No dialog (D-218, D-217). Its width is the wider of its two labels, so arming shifts nothing.
- Direction carries meaning here only: approve exits right, send back left, later up (D-080).
- Keys go quiet for 800 ms after a decision (`motion.keysQuiet`, `--keys-quiet`), so a fast second press never lands on the next item unseen. Arrow Right approves, Arrow Left sends back, Arrow Up postpones; ignore key repeat. Every key has a button with the same word (D-128).
- A decided item hides at once (optimistic); the next item enters with the row distance (D-074) and is announced politely. Reversible decisions offer undo; do not toast the user's own decision except for undo (D-144).
- Items waiting on the user carry the age tones (24 h warn, 72 h danger, D-154, D-220); `data-display.md` section 6 owns them.

**Why.** The next item replacing the last without a cue is change blindness (STRONG): the quiet window and the entrance protect the viewer from deciding on the wrong item. Repeated confirms habituate (MODERATE), so the queue avoids dialogs and relies on undo, except for the outward verb, where one inline repeat is the cost of a message that cannot be recalled.

## 17. Psychology in one paragraph

Strong ground: change blindness (perception), Fitts, and the generation effect for memory. Moderate: IKEA effect, goal-gradient, endowed progress, loss aversion with habituation (undo over confirm), progressive disclosure, peak-end as a lever, Jakob's law, response tiers, haptics for typing. Weak: haptics for generic confirmation, the Zeigarnik memory claim, and hold-specific evidence (the forcing-function principle itself is strong). Craft, with no study behind it: the exact thresholds (56 px, 0.5 px/ms, 600 and 1000 ms holds), the 800 ms quiet window and the 50 ms haptic throttle (D-160).

## 18. Desktop: keyboard, selection, menus and bulk actions (D-255)

A desktop app is quick because every action has a key, a menu row and a place in the palette, and a list can be worked without the mouse. The kit wires this in (`ListInspector`, `ListView`, `ContextMenu`, `BulkBar`, the `Action` registry in `keys.tsx`); a new app starts from it and never adds a surface by hand. The props are in `states-and-components.md` section 13.

### 18.1 One action, every surface

A screen declares its actions once, as `Action` objects, and registers them with `useActions(actions, { targets, group })` (`ListInspector` does it from its `actions` prop). Every surface reads that one list, so a shortcut shown anywhere is the one that works and no surface can lack an action another has:

| Surface | What it shows |
|---|---|
| Toolbar | Actions that act on the screen (`applies: "none"`), the one ink primary last |
| Row menu button | The actions for that row (or the whole selection when the row is in it) |
| Right-click menu | The same items as the row menu button, each with its key (section 18.3) |
| Inspector menu | The same actions for the one selected row |
| Bulk bar | Actions that take several rows, at most 3 as buttons, the rest in a menu (section 18.4) |
| Command palette (Mod+K) | Every action that applies to the current selection, under the screen's group, with its key |
| "?" help sheet | Every action that has a key, grouped: general, lists, this screen |
| The key itself | Runs the action on the selection |

- An `Action` is `{ id, label, glyph, keys?, shownKeys?, section?, quick?, bulk?, danger?, heavy?, safe?, disabledReason?, group?, primary?, applies?, run }`. A danger action declares `heavy`, `safe: "undo"` or `safe: "hold"`, or it opens the confirm takeover by default (section 9.1). `label` is object first and infinitive last in Dutch ("Bestelling markeren als verzonden", D-219); every action has one glyph (D-114). `applies` is `"some"` (default: one or more rows), `"one"` or `"none"` (the screen).
- **An action that cannot run says why** (D-216): a menu row and a bulk button stay and show the reason ("Kies één item", "Kies eerst een item", or the action's own `disabledReason`); the palette leaves it out rather than list a dead row.
- **`keys`** is a combo from the key table ("e", "mod+shift+d", "delete"). A bare letter is dead while a text field has focus; Mod and Alt chords work there (D-200). A key already owned by the canon or the list, or bound twice, throws in development. `shownKeys` only draws a key the list handles itself (Enter).
- **Order and sections.** `section` is the menu group (D-260): `open`, `create`, `edit` (the default), `move`, `send`, `copy`, in that fixed order. Menus draw a hairline where it changes and a small label over each group ("Openen", "Maken", "Bewerken", "Verplaatsen", "Versturen", "Kopiëren"); a destructive action always sits in its own last section in danger ink. `group` stays the palette and "?" sheet heading. An action may also set `quick: true` (at most two per screen): the list shows it as an icon button at the row end on hover, in a reserved slot, beside the row menu button. **A quick action applies to the one row it sits on**, whatever else is selected: its `run` gets `[row]`. Mark an action quick only when one row is its natural scope ("Taak afronden"); declare it with `quick: true` and nothing else, and it still appears in the menus and, when it applies to "some", in the bulk bar like any action. Its ladder (undo, hold, verb confirm) is the action's own (section 9, D-217).
- **Openen is built in.** `ListInspector` registers "Openen" itself, on Enter and a double click, with the `external` glyph, in the `open` section, first in every menu. Never declare it in `actions`, and never mark anything `quick` to stand in for it: that shows it twice.
- **A screen key does not fire** while a dialog, sheet or menu is the top layer, or while an input has focus (unless it is a Mod or Alt chord).
- **The result is the undo toast (no status bar, D-257).** `run` may return `{ message, undo }`. With an `undo` the kit shows the undo toast with that message ("Taak verwijderd" + "Ongedaan maken", section 2), and the same single undo entry answers the toast button and Ctrl/Cmd+Z, so it never runs twice (`toast: false` keeps only the key). Without an `undo` nothing is shown: the user watched it happen (D-144). `toast: false` is for an edit the user just made on screen (an inspector field, an inline rename, a menu pick in the detail pane): the result still carries its `undo`, so Ctrl+Z works, but no toast repeats what they watched. Keep the toast for a change they cannot see happen (a delete, a bulk change, rows that scroll out of view). The message is the toast line from `copy.md` section 6 and is still written for the `undo` entry. Work that is not an `Action` (a dialog that finished a pick) calls `reportAction` the same way.
- Natively the same table registers as menu commands and `keyboardShortcut` (`states-and-components.md` section 12).

### 18.2 The keyboard layer and the selection model

Focus and selection live apart from the rows: the selection is a set of ids, so a refetch that reorders or replaces rows keeps what the user picked and drops only what is gone (D-095). One id holds the roving tab stop (focus); one is the anchor a Shift range grows from. Selected is the selected ground with a check in accent and the name at weight 500 with its width reserved (D-122).

| Input | Does |
|---|---|
| Click | Selects the row alone; the inspector shows it (below lg a sheet opens) |
| Ctrl or Cmd click | Adds or removes the row |
| Shift click | Selects everything from the anchor to the row |
| Arrow Down and Up, or J and K | Move to the next or previous row and select it alone, as Finder and Mail do |
| Home, End, Page Down, Page Up | Jump (and select) |
| Ctrl or Cmd with the arrows | Move focus only |
| Space | Adds or removes the focused row. After a Ctrl or Cmd move it picks several rows apart |
| Shift with the arrows | Grows the range from the anchor |
| Mod+A | Selects every row |
| Enter, or a double click | Opens the row: reopens a hidden inspector and puts focus on its title (or the screen's own `onOpen`). Mod+Enter is left to the screen's own actions |
| Mod+Shift+S, or a header click | Cycle the sort: each sortable column ascending, then descending, then back to the source order. Rows without a value sort last in both directions (D-015) |
| Esc | In this order: an open menu or dialog closes (each layer handles its own); then the selection clears; with nothing selected the list lets go of focus (up one layer, D-010) |
| Mod+Z | Undo the last action that returned an `undo` |

- Keys act only on a row or the list itself; typing in a filter or search field never triggers them (D-200).
- A wide list may hold hundreds of rows: above 200 only the visible rows render, with `aria-rowcount` and `aria-rowindex`, and keyboard moves keep the focused row in view (D-191).
- Assistive tech hears "3 geselecteerd" through a polite status region mounted empty (`states-and-components.md` section 14).
- **Quick preview (section 10) and Space (D-258).** In a list with an inspector, the inspector follows the focused row and is the preview, so Space toggles the row in the selection. In a list without an inspector, Space previews the row (D-018).

- **Arriving on a list.** The list takes keyboard focus when its screen arrives, on the row that is selected or else the first row, for every arrival: from the nav, from a jump with a filter (`?klant=`), from `?open=` and when coming back from a record. So Enter, J and K work at once, with no click first. It never takes focus from a field, a dialog or a menu that already has it. (`ListInspector` `focusInitial`, default true.)

### 18.3 Right-click menus and long press

Every row and every object has a context menu with exactly the actions of its menu button, built from the same `Action` list (`actionMenuItems`), each row showing its key. The menu is built when it opens, never per row up front.

- **Heading and groups (D-260).** The menu opens with one quiet line, the object's name (or "3 geselecteerd" for a selection). The name is the primary column's text unless the screen sets `menuTitle(row)` on `ListInspector`: an order list whose first column is the customer sets `menuTitle={(o) => o.number}` so the menu reads "WP-10491". The right-click menu, the row menu button and the inspector's menu all use it. Under it come the actions grouped under their small labels, each with glyph and key. The row menu button, the right-click menu and the inspector menu all render the same grouped list; the bulk bar and the toolbar overflow do not draw group labels.
- **Pointer.** Right-click opens it at the pointer on `.s-float` with the kit `Menu`'s own rows, glyph slot, keycaps, danger ink and disabled reasons, because both render through one `MenuRows`. Arrows, Home, End, type-ahead and Esc work; the Menu key and Shift+F10 open it from the keyboard.
- **Which rows it acts on.** Right-click on a row inside the selection acts on the whole selection; right-click on any other row selects that row alone first. The row menu button follows the same rule.
- **Touch.** On a coarse pointer below md a 500 ms press opens the same items in a `Sheet` (section 5, D-164, D-225): one `threshold` haptic, the native callout off on the target, a drift of a few px cancels it, and the press that opened the sheet does not select or open the row when the finger lifts. A visible menu button stays on every row (section 0).
- A right-click menu that differs from the row menu, or an action present in one surface and missing from another, is a defect (`anti-patterns.md`).

### 18.4 The bulk bar

From 2 selected rows a bar floats over the list's bottom edge: the count ("3 geselecteerd"), at most 3 action buttons for the actions that take several rows, an overflow menu for the rest, and a close button showing Esc.

- It is an overlay: it never pushes the list. The list reserves a strip under its last row so the bar never covers a row (`layout-stability.md` section 8).
- No ink primary here: the one primary belongs to the screen, so the bar uses secondary and danger buttons (D-012). A destructive action keeps its danger ink and its own ladder (D-217, D-267, D-275: a danger action on two or more rows always opens the confirm takeover, whatever its `safe` says; only a single row with `safe: "undo"` runs at once).
- It enters on the surface curve and duration with 8 px of rise and leaves at 0.7 times that; under reduced motion it fades (D-070, D-081).
- A single selected row shows no bar: its actions are in its menu and the inspector.
- **Which actions show as buttons.** By default the first two calm actions that take several rows (`applies` "some", the default), in the order of the `actions` list, plus the first danger action, which always keeps its button (D-217). Everything else is in the bar's "..." menu, so none is lost. To choose them yourself, set `bulk: true` on up to three actions: only those lead (in list order, still with the danger one), and `bulk: false` keeps an action in the menu even when it would be first. Actions that apply to "one" or "none" never show here.

**Why.** Keys and a bulk path are what separates an app from a page (craft, the source apps agree). Registering once is the only way four surfaces stay in step, which is the drift the registry removes (D-013).

### 18.5 The record page (D-260)

Enter or a double click on a row opens the record as its own page, the third depth after the row and the inspector. The inspector stays the preview, and Space still toggles selection on the list (D-258).

- **Header.** The back arrow (Esc), the record's name and status, the sub-views (at most three, as a centred segmented control in the header's centre slot), then the one primary action and an overflow menu at the right. The overflow reads the same `Action` list as the list's row menu, grouped the same way.
- **Under it.** A strip of up to four facts, label over value, then the pager "3 van 47 in Taken" (the list's name, or the filter's: "in Bezig") with previous and next. A fact is said once on the page: each fact in the strip is a quiet button that opens the same menu its field's row in the inspector opens (`RecordFact.menu`), and the properties panel lists only what the strip lacks. The pager keeps the order and filter of the list the record was opened from. J steps to the next record, K to the previous; they are dead while a field, menu or dialog has focus.
- **Esc** goes back to the list with the row selected and focused, in the filter and sort the user left. The record's address carries the id (`/taak?open=<id>`), so it can be linked and reloaded; stepping replaces the history entry, so Back still leaves for the list.
- **Body.** Panels (the properties the strip lacks, description, activity, and "Meer in <project>", a FitList of the other records of the same parent that ends in "Nog N taken" and opens each on this page). Activity takes its natural height. A sub-view that lists more of a panel ("Activiteit") is the "Alles tonen" link on the panel.
- **Focus.** A screen change moves focus to the page region so a screen reader lands in it; a region never shows a focus line (only a control does), so the shell holds the line back until focus moves on. After Enter then Esc, or after j and k, the list comes back with the record you were on selected and focused: every visit to a screen is its own page in the shell (a page that is still fading out is never revived with its old state), and a component that reads `usePresence` must call its `safeToRemove`, so the kit reads `useIsPresent` instead.
- Kit: `RecordPage` (`desktop/RecordPage.tsx`). The shell gained a header `centre` slot for the sub-views.

## 19. Interaction review checklist

Tags: `[proof]` gated by `canon-proof.spec.ts` or `canon-touch.spec.ts`, `[manual]` reviewed by a person (`enforcement.md` section 7).

- [ ] Every gesture has a visible control with the same words (swipe, drag, long press, hold, sheet). (D-160) `[manual]`
- [ ] Toasts exist only for undo, an out-of-view result or a failure; every action also exists elsewhere; errors that need a decision persist; life 4000, with action 10000; pause on hover, focus-within, pointer-down, hidden tab; close button on action and error toasts; "Meldingen open houden"; Alt+T; 16 px rise, scale 0.98. (D-144, D-161, D-172, D-182, D-199) `[manual]`; toast above the tab bar `[proof]`
- [ ] Sheet: distance or velocity dismissal, one close path guarding unsaved input, grabber 44 or 48, visible Close, focus trapped and restored; sheets on coarse pointers below md only. (D-162, D-225) `[manual]`; the row menu is a sheet on touch `[proof]`
- [ ] Swipe: reveal 56, commit at half the row or 0.5 px/ms, at most 3 actions, full swipe only for the safe leading action, touch only. (D-163) `[proof]`
- [ ] Long press 500 ms on web, system value on native, always opens the context menu on touch, with a visible "more" button. (D-164) `[manual]`
- [ ] Every action of a screen is registered once and reaches the row menu, the right-click menu, the bulk bar, the palette and the "?" sheet; a key shown is a key that works; an action that cannot run says why. (D-255) `[manual]`; the row menu is the same list as the right-click menu `[manual]`
- [ ] A list has the full keyboard path (arrows and J and K, Home and End, Space, Shift and Mod ranges, Mod+A, Enter, Esc clears then goes up), a right-click menu on every row, and a bulk bar from 2 selected rows that floats over the list. (D-255) `[manual]`
- [ ] Reorder: a handle, a keyboard path, "Omhoog" and "Omlaag", live-region announcements, selected-ground pick-up without a shadow. (D-165, D-184) `[manual]`
- [ ] Pull to refresh only on native touch lists; dashboards have a button and freshness. (D-166) `[manual]`
- [ ] Haptics: none on taps or navigation, one per action, paired with a visual, user toggle, none on iPad or Mac, web only threshold, success and error on Android Chrome. (D-167) `[manual]`
- [ ] The ladder: reversible acts undo; medium holds 600 inline; heavy opens the confirm takeover (hold 1000); outward asks twice; no confirm plus undo together. (D-126, D-217, D-267) `[manual]`
- [ ] The confirm takeover: opaque floor, one column, 40 glyph in danger ink, a title that names the consequence and its object, "en N meer" after three items, dismiss twin focused first, Esc closes, Enter never confirms, a held Enter or Space does, thumb-zone buttons on a phone. (D-267) `[proof]` for contrast, focus, text budget and layout shift through the fixture state, the rest `[manual]`
- [ ] Hold: linear fill (continuous under reduced motion), 200 ms drain, keyboard hold, assistive click opens the verb confirm, success haptic, a "Houd ingedrukt" tooltip; works on touch. (D-126, D-173, D-185, D-217) `[proof]` for hold and tap on touch, the rest `[manual]`
- [ ] Autosave is silent unless it fails; inline edit shares one box; fields are 16 px on touch. (D-144, D-055) `[manual]`
- [ ] Wizard: one screen, the numbered stepper as the only visible count ("Stap 2 van 4" is `sr-only`), a blur validates only a filled field and Next flags the empty ones, descriptive buttons, Close then Back, Back keeps input, optional steps marked, resumable, no fake progress. (D-168, D-222) `[manual]`
- [ ] First run: user-built, cannot fail, ends live; no pre-filled demo as the first experience; no tour. (D-169) `[manual]`
- [ ] Decision queue: verbs inline and always visible, outward verb asks twice inline, direction only here, 800 ms quiet keys, optimistic hide, undo. (D-080, D-218) `[manual]`
- [ ] Reduced motion keeps every state; springs carry velocity and are clamped; drag has no transition. (D-076, D-073, D-081) `[proof]` for the 120 ms ceiling, the rest `[manual]`
- [ ] Platform component used wherever the platform has an idiom (`platforms.md` section 5). (D-106) `[manual]`
