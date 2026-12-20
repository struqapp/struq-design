# Motion

Exact values and recipes for every animation in a struq-ui app. Every rule carries its decision ID. Do not invent a duration, curve, distance or spring. Precedence: `kit/motion.ts` and the generated tokens, then this file. A case that is missing: use the nearest tier, add `// canon-gap: <what>` and list it in the pull request (D-208).

On web the presets are in `kit/motion.ts`: `transitions` (`instant`, `hover`, `micro`, `control`, `surface`, `travel`, `reduced`), `exits` (`micro`, `control`, `surface`, `travel`), `springs` (`snap`, `move`, `travel`), `variants` (`surface`, `menu`, `tooltip`, `toast`, `pageBody`, `scrim`, `sheet`, `fold`, `changed`), `listItem(index, first)`, `useFirstVisit(key)`, `useReducedMotionSafe()`, `MotionRoot`, and `linear`. Import these; `motion.ts` is the only file that writes a duration or an easing into motion props. Component CSS reads the `--dur-*`, `--exit-*`, `--ease*` and `--move-*` variables from `generated/tokens.css`. Native reads `tokens.ts`, `StruqTokens.swift` and `StruqTokens.kt` (`tokens.ts` names: `motion.ease`, `motion.duration`, `motion.durationSec`, `motion.exitSec`, `motion.distance`, `motion.scale`, `motion.stagger`, `motion.spring`, `motion.reduced`).

## 1. The curves (D-070, D-226)

| Curve | Value | Used for |
|---|---|---|
| House, `--ease` | `cubic-bezier(0.65, 0, 0.35, 1)` | Every enter, exit and move |
| Heavy, `--ease-heavy` | `cubic-bezier(0.83, 0, 0.17, 1)` | Long travel only: sidebar track, drawer, number roll |
| Icon, `--ease-icon` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Icon micro-motion only, which is off by default (D-112) |
| Linear | `linear` | The hold fill only, because it draws elapsed time (D-126) |

- The house curve overrides the ease-out entrances that the Struq skill (`struq`) and `impeccable` prescribe, for app UI only (D-004).
- A symmetric in-out curve reads as weight and steadiness, and one family means nothing in the app feels like it came from elsewhere.
- The cost of in-out is a late start: 10 percent progress arrives about 29 percent of the way through. Section 4 keeps it crisp (D-073).
- Never write a curve or time inline: `canon-check` fails `cubic-bezier(` and ms literals outside `motion.ts` (`raw-motion`).

## 2. Durations (D-071, D-226)

| Token | ms | Exit (0.7x) | Used by |
|---|---|---|---|
| `--dur-hover` | 80 | 80 (two-state) | Hover ground, in and out |
| `--dur-micro` | 120 | `--exit-micro` 80 | Press release, menu, popover, select, tooltip enter |
| `--dur-control` | 200 | `--exit-control` 140 | Tab, row, toggle, fold, list item, skeleton to content crossfade (D-226) |
| `--dur-surface` | 240 | `--exit-surface` 170 | Dialog, sheet, palette, toast, scrim, page body enter (D-226) |
| `--dur-travel` | 440 | `--exit-travel` 300 | Sidebar, drawer, number roll |
| `--dur-icon` | 200 | n/a | Icon hover motion, when allowed |
| `--dur-loop` | 1400 | n/a | Loaders only |

- Pick the tier by what moves. A thing the eye must track across the screen is travel; a thing that appears in place is micro or control.
- Nothing is shorter than 80ms or longer than 440ms, except loops and the hold fill. Instant events (press in, focus line) are not animations.
- Hover is one opaque ground at 80ms both ways; never a lift, shadow or filter (D-120).
- Tooltip delay 400ms, skip window 300ms (D-127). Skeleton hidden 200ms, shown at least 300ms (D-091).

## 3. Exits and two-state moves (D-072)

- Exits run at 0.7x of the enter, only for things that leave the screen: menu, popover, tooltip, dialog, sheet, toast, drawer, a dismissed decision. The leaving page body is the one fixed exit: 80ms, opacity only (D-172).
- A two-state move takes the same time both ways: sidebar track, fold, switch, hover ground, tab indicator.
- A chosen menu item closes its menu at 0ms; the choice is the feedback.
- An exit never delays the next thing.

## 4. Crispness under an in-out curve (D-073)

- Press applies on pointerdown at 0ms and releases at micro. The focus line appears at 0ms and never animates; never put `outline` in a transition list.
- A tooltip opened inside the 300ms skip window shows at 0ms.
- Drag follows the pointer 1:1 with no transition; only the release animates.
- Menus, popovers, selects and tooltips enter at micro, never control, with opacity plus scale only.
- Coalesce updates that arrive mid-animation; never restart a roll from the old value.

## 5. Distances and scales (D-074)

| Token | Value | Applies to |
|---|---|---|
| `--move-chip` | 4px | Menu, tooltip, list item |
| `--move-row` | 6px | Page body rise, sidebar label shift |
| `--move-surface` | 8px | Dialog, popover, palette |
| `--move-panel` | 16px | Panel, toast enter, decision exit |
| `--scale-surface` | 0.98 | Dialog and toast enter from this |
| `--scale-menu` | 0.97 | Menu, popover, select |
| `--scale-press` | 0.97 | Buttons, tiles |
| `--scale-press-dense` | 0.985 | Dense rows and toolbars |

Distance grows with the size of the thing. One transform pair per preset (a translate and a scale), never a rotate (D-077); the one runtime rotation is a disclosure chevron turning 90 degrees with a transform at control duration (D-205).

## 6. Choreography presets

Opacity plus the listed transform, on the house curve unless noted. The web presets are the `variants` in `motion.ts` and the keyframes in `kit.css`.

| Preset | Enter | Exit | Transform |
|---|---|---|---|
| Surface, dialog, palette | surface 240 | 170 | y 8, scale 0.98 |
| Menu, popover, select | micro 120 | 80, or 0 on choose | y -4 toward the trigger, scale 0.97 |
| Tooltip | micro 120, or 0 in the skip window | 80 | opacity only |
| Scrim | surface 240 | 170 | opacity; follows the drag under a sheet (D-162) |
| Sheet | surface 240 | 170 | y from 100% to 0 |
| Toast | surface 240 | 170 | y 16, scale 0.98 (D-172) |
| Drawer | travel 440 on heavy | 300 | x from 100% to 0 |
| Page body | surface 240 (D-226) | 80, opacity only (D-172) | y 6 |
| List item | control 200 | 140 | y 4, stagger |
| Fold | control 200 | 200 | height plus opacity |
| Sidebar track | travel 440 on heavy | 440 | grid column width 240 to 56, neighbours frozen (D-171) |
| Sidebar label | control 200 after a 160 delay | 140 | x 6 |
| Number roll | travel 440 on heavy | n/a | the value itself |
| Decision exit | n/a | surface 170 | x or y 16 in the meaning's direction (D-080) |
| Hold fill | the hold time, linear | drain 200 on the house curve | scaleX 0 to 1 |
| Changed mark | micro 120 | travel 440 | selected ground fades in, holds 1000ms, fades out (D-180) |
| Reorder pick-up | micro 120 | drop on the `move` spring | selected ground, scale 1.02, `line-strong` edge, no shadow (D-184) |
| Wizard step | surface 240 | 80, opacity only | y 6 and a crossfade; the step swaps in place, the same preset as the page body (D-222) |

- **Page body.** The shell, sidebar and header never move on navigation; only the body rises 6px (D-079).
- **List item.** The first frame is still. A view's first visit in a session may stagger: 25ms per item, capped at 8, so the longest stagger is 7 x 25 + 200 = 375ms. A cached repaint, refetch or batch update never staggers (D-075).
- **Fold.** The one sanctioned height channel. Reserve the closed box so siblings never jump (D-092).
- **Sidebar.** Labels leave first, the track moves, labels return last. A chart beside it keeps its drawn size during travel and measures once at the end (D-093).
- **Decision exit.** Approve exits right, send back left, later up. Keys go quiet for 800ms after a decision (`--keys-quiet`). Direction carries meaning nowhere else (D-080).
- **Hold fill.** Timings and behaviour are in `interactions.md` (the confirm ladder).

## 7. Recipes per platform

The same preset everywhere. Learn the dialog on one platform and the rest follow.

### Web (React)

Use `kit/motion.ts`. Wrap the app once in `MotionRoot` (it applies `reducedMotion` and the surface default); read `variants.surface` for a dialog, `variants.menu`, `variants.toast`, `variants.fold`; read `listItem(i, first)` with `useFirstVisit(routeKey)` for the first-visit stagger (the key joins the seen set after the longest stagger plays, never during render). Radix menus, popovers and tooltips animate in `kit.css` on `data-state`, so Radix waits for the exit before unmounting; copy that CSS rather than writing keyframes. Components that already do all of this: `Dialog`, `Sheet`, `Menu`, `Popup`, `Tooltip`, `Toaster`.

### React Native and Expo (Reanimated 4)

Build to the presets; there are no kit components (D-209). Define the bezier at module scope. Reanimated 4 defaults `reduceMotion` to `System`, which makes `withTiming` and `withSpring` jump to the target when the setting is on. The canon keeps 120ms opacity fades, so fades pass `ReduceMotion.Never` and branch on the live setting (D-081).

```ts
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { AccessibilityInfo } from "react-native";
import { motion as t } from "./generated/tokens";

export const EASE = Easing.bezier(...t.ease.standard.bezier);   // module scope
export const HEAVY = Easing.bezier(...t.ease.heavy.bezier);

// useReducedMotion() reads the setting once at start, so subscribe instead.
export function useReduceMotionLive() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

// Surface enter
const p = useSharedValue(0);
const reduced = useReduceMotionLive();
useEffect(() => {
  p.value = withTiming(1, { duration: reduced ? t.reduced.fade : t.duration.surface, easing: EASE, reduceMotion: ReduceMotion.Never });
}, [reduced]);
const style = useAnimatedStyle(() => ({
  opacity: p.value,
  transform: reduced ? [] : [{ translateY: (1 - p.value) * t.distance.surface }, { scale: t.scale.surface + (1 - t.scale.surface) * p.value }],
}));
```

### SwiftUI

`StruqTokens.Motion` already holds the animations (`hover`, `micro`, `control`, `surface`, `travel`, `iconHover`, `exitMicro`, `exitControl`, `exitSurface`, `exitTravel`, `reducedFade`, `holdFill(_:)`) and the durations (`StruqTokens.Motion.Durations`). Do not redefine them. Where the platform owns a transition (push, present, predictive back) leave it system-timed (D-106).

```swift
@Environment(\.accessibilityReduceMotion) private var reduceMotion

.transition(reduceMotion ? .opacity : .opacity
    .combined(with: .scale(scale: StruqTokens.Motion.Scales.surface))
    .combined(with: .offset(y: StruqTokens.Motion.Distances.surface)))
.animation(reduceMotion ? StruqTokens.Motion.reducedFade : StruqTokens.Motion.surface, value: isPresented)
```

### Jetpack Compose

`StruqTokens.Motion` holds the specs as functions (`surface<T>()`, `exitSurface<T>()`, `travel<T>()`, `reducedFade<T>()`, `holdFill(ms)`) and `Eases.Standard`. Material components (`ModalBottomSheet`, `NavigationBar`) keep their own transitions (D-106).

```kotlin
AnimatedVisibility(
    visible = open,
    enter = fadeIn(StruqTokens.Motion.surface()) + scaleIn(StruqTokens.Motion.surface(), initialScale = StruqTokens.Motion.Scales.surface),
    exit  = fadeOut(StruqTokens.Motion.exitSurface()) + scaleOut(StruqTokens.Motion.exitSurface(), targetScale = StruqTokens.Motion.Scales.surface),
)
```

## 8. Number changes (D-078)

- A number never animates on first paint or first visit. It rolls only when its value changes on screen, from the previous value, over travel (440ms), with its final width reserved.
- An update arriving mid-roll retargets the same animation from the current displayed value; never restart, never queue.
- Unknown is never tweened and never zero: swap to "Geen meting" with no roll (D-015).
- Web: use `Figure` from `kit/components` (props `value` (null for unknown), `format`, `reserve`, `label`, `round`, `hero`). It rolls only on change, honours reduced motion and reserves the widest of the final text, the previous text and `reserve` with an invisible copy. Tabular numerals only (D-054).
- Native: animate a shared value on the heavy curve from the previous value, and render with a reserved width.

## 9. Springs: gesture release only (D-076)

- A spring is for the moment a finger lets go. Everything else is a tween on the house curve.
- A release carries the gesture's velocity into the spring; a tween or a duration-based spring drops it and the motion stalls.
- Every release is clamped at the rest edge so it never overshoots.

| Spring | Stiffness | Damping | Mass | Ratio | Compose k/m | Settles to 2% | Used by |
|---|---|---|---|---|---|---|---|
| snap | 700 | 38 | 0.5 | 1.016 | 1400 | 161ms | Under 24px: switch thumb, badge |
| move | 480 | 39 | 0.75 | 1.028 | 640 | 243ms | Sheet, card, row, reorder drop, swipe row |
| travel | 380 | 38 | 0.9 | 1.027 | 422 | 299ms | Rail, drawer, large panel |

- A critically damped spring still crosses its target once when the release speed exceeds natural frequency times the remaining distance (a 3 px/ms flick with 100px left overshoots `move`), so clamp on every platform.
- Velocity units: motion, Reanimated and Compose take logical units per second. SwiftUI takes distance fractions per second. Measure over the last 100ms before release.
- Sheet bodies extend 48px below the screen edge so a clamped or rubber-banded sheet never shows a gap (D-162). Rest threshold 0.5px.
- Web: `springs.snap`, `springs.move` and `springs.travel` in `motion.ts` are physics keys only (never pass a duration or a damping ratio). motion has no clamp option, so a release clamps the rendered value; `Sheet.tsx` and `SwipeRow.tsx` show how. Never build the sheet on vaul (D-162).

### Reanimated release

```ts
const pan = Gesture.Pan()
  .onUpdate((e) => { y.value = e.translationY < 0 ? e.translationY * 0.22 : e.translationY; })
  .onEnd((e) => {
    const dismiss = e.translationY >= Math.min(96, 0.25 * h) || e.velocityY >= 500;
    y.value = withSpring(dismiss ? h + 48 : 0, {
      stiffness: t.spring.move.stiffness, damping: t.spring.move.damping, mass: t.spring.move.mass,   // physics keys only
      velocity: e.velocityY, overshootClamping: true,
    });
  });
```

Reanimated 4 has no `restDelta`; it ends a spring on `energyThreshold`, so leave it. `overshootClamping: true` is the clamp. Gesture thresholds come from `gesture.sheet` in `tokens.ts`.

### SwiftUI release

`initialVelocity` in `.interpolatingSpring` is a fraction of the animated distance per second, so pass gesture velocity divided by the remaining distance. A SwiftUI spring does not clamp, so clamp inside an `Animatable` modifier; clamping in `body` does nothing. Use this only for kit-made surfaces; system sheets keep system motion (D-106). `StruqTokens.Motion.moveSpring` carries the physics.

```swift
struct ClampedOffset: ViewModifier, Animatable {
    var y: CGFloat
    var animatableData: CGFloat { get { y } set { y = newValue } }
    func body(content: Content) -> some View { content.offset(y: max(0, y)) }
}
// onEnded: initialVelocity = toward * v.velocity.height / max(1, abs(target - dy))   (DragGesture velocity needs iOS 17)
withAnimation(.interpolatingSpring(mass: 0.75, stiffness: 480, damping: 39, initialVelocity: vel)) { dy = target }
```

### Compose release

Compose springs have no mass: use `StruqTokens.Motion.Springs.move()` (stiffness k/m and the ratio) with the 0.5 visibility threshold. `Animatable.updateBounds(lowerBound = 0f)` before `animateTo` clamps at the rest edge; allow the rubber band by clearing the bound at drag start. Pass `initialVelocity` from a `VelocityTracker` in px per second.

## 10. What never animates (D-077)

- Only `transform` and `opacity` animate, plus one fold channel (height). Two sanctioned exceptions, nothing else animates layout (D-171): (a) colour transitions of grounds, ink and lines at hover duration; (b) the sidebar track's grid column at travel on `--ease-heavy` while its neighbours stay frozen.
- Never `transition: all` or Tailwind `transition-all` (`canon-check` `transition-all`). List the properties.
- Never `width`, `height`, `top`, `left`, `margin`, `box-shadow`, `filter` or `backdrop-filter`, apart from the exceptions. Growth is `scaleX` (D-093).
- Never on first paint, in a hidden tab, or for an unknown value.
- Never icon motion in nav, tabs, menus, palette, rows or toolbars (D-112).
- Never layout animation in lists above 60 rows, or while more than one row arrives or leaves at once.
- Never a loop except a loader. Empty states never draw in (D-205). Never a stagger on refetch, polling or live updates.

## 11. Loops and loaders

- Only loaders loop, on `--dur-loop` 1400ms. Refetch keeps old data on screen; a spinner never covers content (D-095).
- Known-length work shows determinate progress, never a spinner.
- The skeleton fill is static; a slow breathe is allowed and removed under reduced motion (D-091). The crossfade to content runs at control duration (D-226).
- Native: use the system activity indicator; the platform owns that loop (D-106).

## 12. Reduced motion (D-081, D-173)

Removed: travel, scale, number rolls, icon motion, skeleton breathing and every loop that moves. Kept: opacity crossfades at 120ms, the continuous linear hold fill, and loaders that breathe in opacity at the loop duration with no travel. State is never hidden.

| Platform | Mechanism |
|---|---|
| CSS | `generated/tokens.css` handles `prefers-reduced-motion: reduce` and `[data-motion="reduced"]` (the in-app switch, set by `theme-boot.js`): the `--move-*` variables go to 0, the `--scale-*` to 1, and every duration except `--dur-loop` to 120ms |
| motion/react | `MotionRoot` sets `reducedMotion` to "user", or "always" when the in-app switch is on; `useReducedMotionSafe()` watches both |
| Reanimated | Fades pass `ReduceMotion.Never` and branch on the live `AccessibilityInfo` value; springs and travel keep `System` and so jump to the target |
| SwiftUI | Branch on `accessibilityReduceMotion`; use `StruqTokens.Motion.reducedFade` |
| Compose | Follows the system animator duration scale; "Remove animations" makes fades instant too. The platform wins |

```kotlin
// Compose: drop travel and scale when the system scale is 0
@Composable fun rememberReduceMotion(): Boolean {
    val ctx = LocalContext.current
    fun read() = Settings.Global.getFloat(ctx.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    var reduced by remember { mutableStateOf(read()) }
    DisposableEffect(ctx) {
        val uri = Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE)
        val obs = object : ContentObserver(Handler(Looper.getMainLooper())) { override fun onChange(self: Boolean) { reduced = read() } }
        ctx.contentResolver.registerContentObserver(uri, false, obs)
        onDispose { ctx.contentResolver.unregisterContentObserver(obs) }
    }
    return reduced
}
```

- A loader that stops moving looks hung: under reduced motion it breathes in opacity, and a wait past 10 seconds adds a word ("Laden") beside it.
- Test with the OS setting on and with `data-motion="reduced"` forced. The proof spec checks that nothing exceeds 120ms under the OS setting `[proof]`.

## 13. Feels laggy?

Work down the list; stop at the first hit.

1. Press has a delay: it must apply at 0ms with `transition-duration: 0ms` on the active state.
2. A menu or tooltip feels late: it is on control instead of micro, or fades after a chosen item.
3. An exit feels slow: it uses the enter time; exits run at 0.7x.
4. Something sticks while dragging: a transition is still on the dragged element.
5. Release stalls: a tween or duration-based spring lost the velocity. Release overshoots: the spring is unclamped.
6. Hover flickers on touch: wrap hover styles in `@media (hover: hover)`.
7. Janks on a large list, or the whole page crawls: it animates layout, `transition: all`, a blur or a shadow.
8. Everything animates on load or refetch: the first frame must be still; a cached repaint never staggers.
9. A number restarts: updates are not coalesced.
10. Reanimated stutters: work runs on the JS thread; move it into worklets. A fade vanishes on a phone: pass `ReduceMotion.Never`.
11. It shifts after it animates: a box is not reserved; fix the layout first (`layout-stability.md`).
12. It simply feels slow: a small thing uses a large tier; re-pick from section 2.

## 14. Motion review checklist

- [ ] Every curve is house, heavy (travel only), icon (icon only) or the linear hold fill; no inline bezier.
- [ ] Every duration is a token from section 2; exits are 0.7x and only for things that leave; two-state moves are symmetric.
- [ ] Press 0ms in and 120ms out; focus line 0ms; tooltip 0ms in the skip window; drag 1:1.
- [ ] The first frame is still; stagger is first visit only, 25ms, cap 8; the page body enters at 240 and exits at 80.
- [ ] Springs only on gesture release, with velocity and a clamp, physics keys only.
- [ ] Only transform and opacity animate, plus fold, ground colour at hover duration and the sidebar track; no `transition-all`.
- [ ] Numbers roll only on change, coalesce, reserve width, never tween unknown. Shell and header stay still on navigation.
- [ ] Reduced motion keeps 120ms fades, the linear hold fill and opacity-only loaders, and removes the rest, on every platform.
- [ ] No layout shift across any animation (proof spec `[proof]`).
