// struq-ui kit: components/auth/reveal.ts
// Implements D-272, D-273 and D-277: the one choreographed entrance in the app, as one continuous move. After a successful sign-in
// (a 400ms beat: the check draws in 240ms, then a short read) the stage becomes the dashboard. The stage floor is drawn in the
// sidebar's surface, so it contracts into the sidebar; the form column is already the canvas, so it does not travel and only its
// content fades. Beats, in milliseconds from the start of the reveal:
//
//   0     the form's content fades out                               micro 120   ease
//   0     the stage floor contracts into the sidebar (scaleX,        travel 440  ease-heavy
//         origin at the start edge)
//   0+    each stage tile travels to its real cell, at its real      travel 440  ease-heavy, 25ms apart (cap 8)
//         size; its tones arrive over the last 200ms
//   0     the wordmark, the promise and the curves fade               control 200 ease
//   240   the backdrop (the canvas surface) lets go                   control 200 ease
//   240   the floor fades and the sidebar's content fades in          control 200 ease
//   240   the header fades in                                         control 200 ease
//   320+  the rest of the canvas rises 6px, 25ms apart (cap 8)        control 200 ease
//   end of travel: the real band takes over from the tiles (a 120ms crossfade of identical content)
//
// About 760ms in all. Only transform and opacity animate; the figures are already at their final values, so nothing claims a change
// that did not happen (D-024). Without travelling tiles (showcase, field, a phone) the stage simply fades and the real band's
// meters grow by scaleX and its sparks draw once. Any key, click or tap completes it at once. Reduced motion is one 120ms
// crossfade of the whole overlay. Plain DOM and the Web Animations API, no React: SignInReveal.tsx wires it to a component.

import { motion as t } from "../../generated/tokens";
import { cssEase } from "../../motion";

/** The beats of the reveal, from the tokens, so a doc and a test can read the same table. */
export const REVEAL = {
  /** The form's content. */
  column: t.duration.micro,
  /** The stage floor and the tiles: one window. */
  travel: t.duration.travel,
  fade: t.duration.control,
  tileStep: t.stagger.step,
  /** The second half: the backdrop lets go, the sidebar's content and the header fade in. */
  headerAt: 240,
  riseAt: 320,
  riseDur: t.duration.control,
  riseStep: t.stagger.step,
  riseCap: t.stagger.cap,
  swap: t.duration.micro,
  /** The tile's tones arrive over its last 200ms of travel. */
  tones: t.duration.control,
  reduced: t.reduced.fade,
} as const;

const FLAG = "struq-reveal";

/** Mark that a sign-in just happened. The reveal plays once for it and never on a reload (a session flag, D-272). */
export function markRevealPending(): void {
  try {
    window.sessionStorage.setItem(FLAG, "pending");
  } catch {
    /* storage blocked: the in-memory phase still plays it once */
  }
}

/** True once per sign-in: reads and clears the flag. */
export function consumeReveal(): boolean {
  try {
    const on = window.sessionStorage.getItem(FLAG) === "pending";
    window.sessionStorage.removeItem(FLAG);
    return on;
  } catch {
    return true;
  }
}

/** Drop a stale flag, for example at app start, so a reload never replays. */
export function clearReveal(): void {
  try {
    window.sessionStorage.removeItem(FLAG);
  } catch {
    /* nothing to clear */
  }
}

export type RevealHandle = {
  /** Finish every beat at once and clean up. Safe to call twice. */
  complete(): void;
  /** Stop without finishing (an unmount): cancels the beats and runs no callback. */
  abort(): void;
  done: Promise<void>;
};

type Opts = {
  /** Reduced motion: one short crossfade. */
  reduced: boolean;
  /** How the stage tile ids map to their place in the dashboard. Default: the [data-kpi] cell outside the auth layout. */
  target?: (id: string) => HTMLElement | null;
  onDone(): void;
};

const outside = (el: Element) => !el.closest("[data-auth-layout]");
/** Laid out and not hidden. An inert ancestor does not count against it: the workspace stays inert under the overlay until the reveal is done. */
const visible = (el: HTMLElement | null): el is HTMLElement => !!el && el.getClientRects().length > 0 && !el.closest("[hidden]");
const sign = () => (getComputedStyle(document.documentElement).direction === "rtl" ? -1 : 1);

/** Wait until the dashboard's band has laid out, up to `ms`. Resolves with the elements, or null. */
async function waitFor<T>(find: () => T | null, ms: number): Promise<T | null> {
  const end = performance.now() + ms;
  for (;;) {
    const v = find();
    if (v) return v;
    if (performance.now() > end) return null;
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
  }
}

function drawVisuals(root: HTMLElement, anims: Animation[]) {
  root.querySelectorAll<HTMLElement>(".meter-fill").forEach((fill) => {
    const end = getComputedStyle(fill).transform;
    anims.push(fill.animate([{ transform: "scaleX(0)" }, { transform: end === "none" ? "scaleX(1)" : end }], { duration: REVEAL.travel, easing: cssEase.heavy, fill: "backwards" }));
  });
  root.querySelectorAll<SVGPathElement>(".chart-line").forEach((p) => {
    p.setAttribute("pathLength", "1");
    anims.push(p.animate([{ strokeDasharray: "1", strokeDashoffset: 1 }, { strokeDasharray: "1", strokeDashoffset: 0 }], { duration: REVEAL.travel, easing: cssEase.heavy, fill: "backwards" }));
  });
}

export function playSignInReveal(opts: Opts): RevealHandle {
  const layout = document.querySelector<HTMLElement>("[data-auth-layout]");
  const anims: Animation[] = [];
  let finished = false;
  let aborted = false;
  let resolveDone: () => void = () => {};
  const done = new Promise<void>((r) => (resolveDone = r));

  const cleanup = () => {
    window.removeEventListener("keydown", skip, true);
    window.removeEventListener("pointerdown", skip, true);
    window.removeEventListener("click", skip, true);
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    cleanup();
    // The overlay goes first: cancelling its beats would show it whole for the frame before React removes it.
    if (layout) layout.style.visibility = "hidden";
    anims.forEach((a) => a.cancel());
    if (!aborted) opts.onDone();
    resolveDone();
  };
  const complete = () => {
    if (finished) return;
    anims.forEach((a) => {
      try {
        a.finish();
      } catch {
        /* an animation that cannot finish is cancelled below */
      }
    });
    finish();
  };
  function skip(e: Event) {
    if (e.type === "keydown" && (e as KeyboardEvent).key === "Tab") return;
    complete();
  }
  window.addEventListener("keydown", skip, true);
  window.addEventListener("pointerdown", skip, true);
  window.addEventListener("click", skip, true);

  if (!layout) {
    queueMicrotask(finish);
    return { complete, abort: () => ((aborted = true), finish()), done };
  }

  if (opts.reduced) {
    const a = layout.animate([{ opacity: 1 }, { opacity: 0 }], { duration: REVEAL.reduced, easing: cssEase.standard, fill: "forwards" });
    anims.push(a);
    a.onfinish = finish;
    return { complete, abort: () => ((aborted = true), finish()), done };
  }

  void (async () => {
    const tiles = Array.from(layout.querySelectorAll<HTMLElement>("[data-stage-tile]")).filter((tile) => visible(tile));
    const find = opts.target ?? ((id: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-key-tiles] [data-kpi="${id}"]`)).find(outside) ?? null);
    // The real band must have laid out; give it a moment, then fall back to a plain reveal.
    const targets = tiles.length ? await waitFor(() => {
      const found = tiles.map((tile) => find(tile.dataset.stageTile ?? ""));
      return found.every(visible) ? (found as HTMLElement[]) : null;
    }, 1500) : null;
    if (aborted || finished) return;

    const sidebar = document.querySelector<HTMLElement>(".sidebar");
    const sidebarInner = sidebar?.querySelector<HTMLElement>(".sidebar-inner") ?? null;
    const header = document.querySelector<HTMLElement>("header.header");
    const tabbar = document.querySelector<HTMLElement>(".tabbar");
    const page = document.querySelector<HTMLElement>(".page");
    const add = (el: Element | null, frames: Keyframe[], delay: number, duration: number, easing: string) => {
      if (!el) return null;
      const a = el.animate(frames, { delay, duration, easing, fill: "both" });
      anims.push(a);
      return a;
    };

    // The form's content fades; its surface already is the canvas, so nothing travels.
    add(layout.querySelector("[data-auth-form]"), [{ opacity: 1 }, { opacity: 0 }], 0, REVEAL.column, cssEase.standard);
    // The still parts of the stage: the wordmark, the promise, the curves (and every tile when none travels).
    layout.querySelectorAll("[data-stage-box] > *").forEach((el) => {
      if (targets && el.classList.contains("auth-stage-tiles")) return;
      add(el, [{ opacity: 1 }, { opacity: 0 }], 0, REVEAL.fade, cssEase.standard);
    });

    // The floor contracts into the sidebar when the two share a height; otherwise (a strip on top, a phone) it fades.
    const floor = layout.querySelector<HTMLElement>("[data-auth-floor]");
    const side = sidebar && visible(sidebar) ? sidebar.getBoundingClientRect() : null;
    const floorBox = floor?.getBoundingClientRect();
    const contracts = !!(floor && floorBox && side && floorBox.height >= window.innerHeight * 0.9 && side.width < floorBox.width);
    if (floor && floorBox) {
      if (contracts && side) {
        floor.style.transformOrigin = sign() === 1 ? "0 50%" : "100% 50%";
        add(floor, [{ transform: "scaleX(1)" }, { transform: `scaleX(${side.width / floorBox.width})` }], 0, REVEAL.travel, cssEase.heavy);
        add(floor, [{ opacity: 1 }, { opacity: 0 }], REVEAL.headerAt, REVEAL.fade, cssEase.standard);
      } else {
        add(floor, [{ opacity: 1 }, { opacity: 0 }], 0, REVEAL.fade, cssEase.standard);
      }
    }
    // The canvas surface under everything lets go once the floor is nearly home; it is the colour the real canvas already has.
    add(layout.querySelector("[data-auth-backdrop]"), [{ opacity: 1 }, { opacity: 0 }], REVEAL.headerAt, REVEAL.fade, cssEase.standard);

    // The tiles travel to their cells at their real size; their tones arrive over the last 200ms.
    let travelEnd = 0;
    const bands = new Set<HTMLElement>();
    if (targets) {
      const layer = tiles[0].parentElement as HTMLElement;
      const origin = layer.getBoundingClientRect();
      tiles.forEach((tile, i) => {
        const to = targets[i].getBoundingClientRect();
        const from = tile.getBoundingClientRect();
        const w0 = tile.offsetWidth || 1;
        const delay = Math.min(i, REVEAL.riseCap - 1) * REVEAL.tileStep;
        const s0 = from.width / w0;
        const s1 = to.width / w0;
        const fx = from.left - origin.left;
        const fy = from.top - origin.top;
        const tx = to.left - origin.left;
        const ty = to.top - origin.top;
        add(tile, [{ translate: `${fx}px ${fy}px`, scale: String(s0) }, { translate: `${tx}px ${ty}px`, scale: String(s1) }], delay, REVEAL.travel, cssEase.heavy);
        add(tile.querySelector("[data-tile-ink]"), [{ opacity: 1 }, { opacity: 0 }], delay + REVEAL.travel - REVEAL.tones, REVEAL.tones, cssEase.standard);
        add(tile.querySelector("[data-tile-line]"), [{ opacity: 1 }, { opacity: 0 }], delay + REVEAL.travel - REVEAL.tones, REVEAL.tones, cssEase.standard);
        travelEnd = Math.max(travelEnd, delay + REVEAL.travel);
        const band = targets[i].closest<HTMLElement>("[data-key-tiles]");
        if (band) bands.add(band);
      });
      // The band is invisible until the tiles land, then the two swap in 120ms: identical content in an identical place.
      bands.forEach((band) => {
        add(band, [{ opacity: 0 }, { opacity: 0, offset: travelEnd / (travelEnd + REVEAL.swap) }, { opacity: 1 }], 0, travelEnd + REVEAL.swap, cssEase.standard);
      });
      tiles.forEach((tile, i) => {
        const delay = Math.min(i, REVEAL.riseCap - 1) * REVEAL.tileStep;
        add(tile, [{ opacity: 1 }, { opacity: 1, offset: (travelEnd - delay) / (travelEnd - delay + REVEAL.swap) }, { opacity: 0 }], delay, travelEnd - delay + REVEAL.swap, cssEase.standard);
      });
    } else {
      // No tiles to carry: the real band's figures stay at their values, its meters grow and its sparks draw.
      document.querySelectorAll<HTMLElement>("[data-key-tiles]").forEach((band) => {
        if (!outside(band) || !visible(band)) return;
        drawVisuals(band, anims);
      });
    }

    // The sidebar's content and the header fade in as the floor lets go; the canvas rises with the stagger (the band is not a riser).
    add(sidebarInner, [{ opacity: 0 }, { opacity: 1 }], REVEAL.headerAt, REVEAL.fade, cssEase.standard);
    add(tabbar, [{ opacity: 0 }, { opacity: 1 }], REVEAL.headerAt, REVEAL.fade, cssEase.standard);
    add(header, [{ opacity: 0 }, { opacity: 1 }], REVEAL.headerAt, REVEAL.fade, cssEase.standard);
    const rise = page ? Array.from(page.querySelectorAll<HTMLElement>("[data-reveal-rise]")) : [];
    const risers = (rise.length ? rise : page ? (Array.from(page.children) as HTMLElement[]) : []).filter((el) => !el.matches("[data-key-tiles]") && !el.querySelector("[data-key-tiles]"));
    risers.forEach((el, i) => {
      add(el, [{ opacity: 0, transform: `translateY(${t.distance.row}px)` }, { opacity: 1, transform: "translateY(0)" }], REVEAL.riseAt + Math.min(i, REVEAL.riseCap - 1) * REVEAL.riseStep, REVEAL.riseDur, cssEase.standard);
    });

    // The whole overlay goes when the last beat has played.
    const last = anims.reduce((m, a) => {
      const timing = a.effect?.getComputedTiming();
      return Math.max(m, Number(timing?.endTime ?? 0));
    }, 0);
    const end = layout.animate([{ opacity: 1 }, { opacity: 1 }], { duration: last, fill: "both" });
    anims.push(end);
    end.onfinish = finish;
  })();

  return { complete, abort: () => ((aborted = true), finish()), done };
}
