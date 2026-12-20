// struq-ui kit: canon-proof.spec.ts
// The proof gate of references/enforcement.md section 3, a Playwright template. It implements D-099 (zero layout
// shift), D-090 (no page scroll), D-011 (panel limits), D-140 (word budgets), D-081 (reduced motion), D-121 (focus
// outline), D-024 and D-029 (colour contrast) and D-017 (every state fixture).
//
// HOW TO ADAPT
//   1. Copy this file into the app's e2e folder (e2e/, not src/: the app's own typecheck and lint must not see it).
//      Install @playwright/test and @axe-core/playwright, and run the app as a build (npm run build, then
//      npx vite preview, port 4173).
//   2. Fill in ROUTES below: one entry per screen, replacing the example. Set CANON_BASE_URL if the app is not on
//      http://localhost:4173. `pageScroll: true` lets a route scroll its document; an app inside AppShell never scrolls
//      its document (the body is the one scroll region, D-090), so every route keeps it false. `applies` lists the
//      fixtures the screen declares (D-223); the others show "Niet van toepassing" in the switcher and are skipped here.
//   3. The app must honour ?state=<fixture> (fixtures.ts does) and the theme-boot keys struq-theme and struq-motion.
//   4. `refetch` and `switchTab` are optional selectors the layout-shift test clicks; the defaults pick the first
//      unselected tab. Add `data-panel`, `data-figure`, `data-tab`, `data-action`, `data-actions` and `data-budget`
//      to your own components the way the kit components do. A route with a SplitView sets `split` to the storage key
//      of its pane choice and the two toggle labels.
//   5. Run: npx playwright test canon-proof
//   6. For a quick run, narrow the matrix with comma lists: CANON_ROUTES (names or paths), CANON_FIXTURES, CANON_WIDTHS,
//      CANON_THEMES. Unset means everything.
//   7. A harness that owns its routes elsewhere (the gallery's scripts/proof.mjs) points CANON_ROUTES_FILE at a JSON file
//      shaped { "routes": [ ...the Route objects below... ] }; ROUTES then comes from that file and the list below is unused.

import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// vite preview serves the build on 4173.
const BASE = process.env.CANON_BASE_URL ?? "http://localhost:4173";

const ALL = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected", "no-reading"] as const;
type Fixture = (typeof ALL)[number];
type Route = {
  name: string;
  path: string;
  pageScroll?: boolean;
  refetch?: string;
  switchTab?: string;
  applies?: readonly Fixture[];
  /**
   * A route with a SplitView: the pane toggle proof runs on it. `storageKey` is where the app keeps the pane choice
   * ("1" open, "0" closed); `hide` and `show` are the toggle's accessible names in each state (icon-only, D-240).
   */
  split?: { storageKey: string; hide: string; show: string };
  /**
   * The route opens on a modal that covers the screen (the confirm takeover, D-267, shown from a fixture state in the address). The
   * exercise step then works inside the modal, since the screen behind it takes no clicks.
   */
  modal?: boolean;
  /**
   * A screen outside the app shell (sign in, the one-time code): it has no header, so the header check is skipped. Every other check runs.
   */
  bare?: boolean;
};

// FILL IN YOUR ROUTES: one entry per screen of the app. This single example is only a shape to copy. Each screen declares
// the fixtures it renders (D-223): list the ones that apply and leave out the rest (a screen with nothing polled has no
// "stale", a screen with nothing measured has no "no-reading").
const ROUTES: Route[] = loadRoutes() ?? [
  { name: "Home", path: "/", applies: ALL },
  // { name: "Settings", path: "/settings", applies: ["normal", "stress", "empty", "loading", "unreachable", "unauthorised", "rejected"] },
  // { name: "Inbox", path: "/inbox", applies: ["normal", "stress", "empty", "loading"], split: { storageKey: "app-split", hide: "Chat verbergen", show: "Chat tonen" } },
];

/** CANON_ROUTES_FILE: a JSON file { routes: Route[] } that replaces the list above (used by harnesses such as the gallery's). */
function loadRoutes(): Route[] | null {
  const file = process.env.CANON_ROUTES_FILE;
  return file ? (JSON.parse(readFileSync(file, "utf8")) as { routes: Route[] }).routes : null;
}

// Optional filters for a quick run (step 6). An unset variable keeps the full matrix.
const only = (v?: string) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : null);
const onlyRoutes = only(process.env.CANON_ROUTES);
const onlyFixtures = only(process.env.CANON_FIXTURES);
const onlyWidths = only(process.env.CANON_WIDTHS);
const onlyThemes = only(process.env.CANON_THEMES);
const ROUTES_RUN = onlyRoutes ? ROUTES.filter((r) => onlyRoutes.includes(r.name) || onlyRoutes.includes(r.path)) : ROUTES;
const FIXTURES = onlyFixtures ? ALL.filter((f) => onlyFixtures.includes(f)) : ALL;
const WIDTHS = ([360, 768, 1280, 1920] as const).filter((w) => !onlyWidths || onlyWidths.includes(String(w)));
const THEMES = (["light", "dark"] as const).filter((t) => !onlyThemes || onlyThemes.includes(t));

const LIMITS = { figures: 4, tabs: 4, headerActions: 3, barActions: 2, primary: 1 };
const BUDGETS: Record<string, number> = { title: 8, label: 2, button: 3 };

async function open(page: Page, route: Route, fixture: string, theme: string, width: number, extra = "") {
  await page.addInitScript((t) => {
    try {
      window.localStorage.setItem("struq-theme", t);
    } catch {
      /* storage blocked */
    }
    // Sum every layout-shift entry and name what moved, so a failure points at the element (D-099).
    type Shift = { value: number; sources?: { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }[] };
    const w = window as unknown as { __cls: number; __shifts: string[] };
    w.__cls = 0;
    w.__shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Shift[]) {
        w.__cls += entry.value;
        for (const s of entry.sources ?? []) {
          const el = s.node instanceof Element ? s.node : s.node?.parentElement;
          const name = el ? `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""}` : "(node gone)";
          const r = (q: DOMRectReadOnly) => `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`;
          w.__shifts.push(`${name} ${r(s.previousRect)} -> ${r(s.currentRect)}`);
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  }, theme);
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ colorScheme: theme as "light" | "dark" });
  await page.goto(`${BASE}${route.path}${route.path.includes("?") ? "&" : "?"}state=${fixture}${extra}`);
  await page.waitForLoadState("networkidle");
  // Settle the skeleton delay (200ms) and the minimum show (300ms) before anything is measured.
  await page.waitForTimeout(700);
}

for (const route of ROUTES_RUN) {
  for (const fixture of FIXTURES) {
    if (route.applies && !route.applies.includes(fixture)) continue;
    for (const width of WIDTHS) {
      for (const theme of THEMES) {
        const id = `${route.name} / ${fixture} / ${width} / ${theme}`;

        test.describe(id, () => {
          test("console is clean, nothing shifts, the page does not scroll", async ({ page }) => {
            const errors: string[] = [];
            page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
            page.on("pageerror", (e) => errors.push(e.message));
            await open(page, route, fixture, theme, width);

            // Exercise: a tab switch, a hover and a refetch. Entries flagged hadRecentInput count too (D-099).
            const area = route.modal ? page.locator('[role="alertdialog"], [role="dialog"]') : page;
            const tab = route.switchTab ?? '[role="tab"][aria-selected="false"]';
            if (await area.locator(tab).first().isVisible().catch(() => false)) await area.locator(tab).first().click();
            const control = area.locator("button:not([aria-disabled='true'])").first();
            if (await control.isVisible().catch(() => false)) await control.hover();
            if (route.refetch && (await page.locator(route.refetch).first().isVisible().catch(() => false))) await page.locator(route.refetch).first().click();
            await page.waitForTimeout(800);

            const { cls, shifts } = await page.evaluate(() => {
              const w = window as unknown as { __cls: number; __shifts: string[] };
              return { cls: w.__cls, shifts: w.__shifts };
            });
            expect(cls, `summed layout-shift entries; moved: ${shifts.join("; ") || "none named"}`).toBe(0);
            expect(errors, "console errors").toEqual([]);
            if (!route.pageScroll) {
              const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
              expect(overflow, "document scroll overflow in px").toBeLessThanOrEqual(1);
            }
          });

          test("the header fits: nothing is cut off, the title is whole", async ({ page }) => {
            await open(page, route, fixture, theme, width);
            const problems = await page.evaluate((bare) => {
              const out: string[] = [];
              const header = document.querySelector<HTMLElement>("header.header");
              if (!header) return bare ? [] : ["no header"];
              if (header.scrollWidth > header.clientWidth + 1) out.push(`header scrolls: ${header.scrollWidth} > ${header.clientWidth}`);
              const title = header.querySelector<HTMLElement>(".hdr-title");
              if (title && title.scrollWidth > title.clientWidth + 1) out.push("title is cut off");
              const box = header.getBoundingClientRect();
              header.querySelectorAll<HTMLElement>("button, a, [role=tab]").forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.width && (r.right > box.right + 1 || r.left < box.left - 1)) out.push(`${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 20)} is outside the header`);
              });
              return out;
            }, route.bare === true);
            expect(problems).toEqual([]);
          });

          test("panel limits and word budgets hold", async ({ page }) => {
            await open(page, route, fixture, theme, width);
            const report = await page.evaluate((budgets) => {
              const out: string[] = [];
              const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
              document.querySelectorAll<HTMLElement>("[data-panel]").forEach((p) => {
                const name = p.dataset.panel;
                const count = (sel: string) => p.querySelectorAll(sel).length;
                const figures = count("[data-key-row] [data-figure]");
                const tabs = count("[data-tab]");
                const header = count('[data-actions="header"] [data-action]');
                const bar = count('[data-actions="bar"] [data-action]');
                const primary = count('button[data-variant="primary"]');
                if (figures > 4) out.push(`${name}: ${figures} figures`);
                if (tabs > 4) out.push(`${name}: ${tabs} tabs`);
                if (header > 3) out.push(`${name}: ${header} header actions`);
                if (bar > 2) out.push(`${name}: ${bar} bar actions`);
                if (primary > 1) out.push(`${name}: ${primary} primary actions`);
              });
              document.querySelectorAll<HTMLElement>("[data-budget]").forEach((el) => {
                const kind = el.dataset.budget ?? "";
                const max = budgets[kind];
                if (max && words(el.textContent ?? "") > max) out.push(`${kind} "${el.textContent}" exceeds ${max} words`);
              });
              return out;
            }, BUDGETS);
            expect(report, `limits: ${JSON.stringify(LIMITS)}`).toEqual([]);
          });

          test("every focus stop shows a 2px outline", async ({ page }) => {
            await open(page, route, fixture, theme, width);
            const missing: string[] = [];
            await page.keyboard.press("Tab");
            for (let i = 0; i < 60; i++) {
              const info = await page.evaluate(() => {
                const el = document.activeElement as HTMLElement | null;
                if (!el || el === document.body) return null;
                // A composite field (the composer) shows focus on its card, marked data-focus-host, not on the inner input (D-241).
                const own = getComputedStyle(el);
                const host = el.closest("[data-focus-host]") as HTMLElement | null;
                const cs = own.outlineStyle !== "none" && parseFloat(own.outlineWidth) >= 2 ? own : host ? getComputedStyle(host) : own;
                return { tag: el.tagName.toLowerCase(), name: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 24), width: parseFloat(cs.outlineWidth), style: cs.outlineStyle };
              });
              if (!info) break;
              if (!(info.width >= 2 && info.style !== "none")) missing.push(`${info.tag} "${info.name}"`);
              await page.keyboard.press("Tab");
            }
            expect(missing, "focused elements without a 2px outline").toEqual([]);
          });

          test("colour contrast passes", async ({ page }) => {
            await open(page, route, fixture, theme, width);
            const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
            expect(results.violations.map((v) => v.nodes.map((n) => n.target.join(" ")).slice(0, 5))).toEqual([]);
          });
        });
      }
    }
  }

  // Rev 4 structure checks (D-229, D-236, D-233): one fixture, one theme, one width each.
  test(`${route.name}: a section has no box of its own, a module has no hairline`, async ({ page }) => {
    await open(page, route, "normal", "light", 1280);
    const report = await page.evaluate(() => {
      const out: string[] = [];
      const sides = (cs: CSSStyleDeclaration) => [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(parseFloat);
      document.querySelectorAll<HTMLElement>('[data-panel][data-frame="section"]').forEach((el) => {
        const cs = getComputedStyle(el);
        const clear = /^rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)$|^transparent$/.test(cs.backgroundColor);
        if (!clear) out.push(`section ${el.dataset.panel} has a background ${cs.backgroundColor}`);
        if (sides(cs).some((w) => w > 0)) out.push(`section ${el.dataset.panel} has a border`);
        if (cs.boxShadow !== "none") out.push(`section ${el.dataset.panel} has a shadow`);
      });
      document.querySelectorAll<HTMLElement>('[data-panel][data-frame="module"]').forEach((el) => {
        const cs = getComputedStyle(el);
        if (sides(cs).some((w) => w > 0)) out.push(`module ${el.dataset.panel} has a border`);
        if (cs.boxShadow !== "none") out.push(`module ${el.dataset.panel} has a shadow`);
      });
      return out;
    });
    expect(report).toEqual([]);
  });

  test(`${route.name}: a scrolled region carries data-fade`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 480 });
    await open(page, route, "normal", "light", 1280);
    await page.setViewportSize({ width: 1280, height: 480 });
    const result = await page.evaluate(async () => {
      const el = document.querySelector<HTMLElement>("#body");
      if (!el) return { scrollable: false, before: "", mid: "", end: "" };
      // Settle first: right after a resize the layout is mid-frame (a list screen's context has not yet yielded its room), so
      // the overflow seen then is not the overflow the screen keeps.
      const settle = () => new Promise((r) => setTimeout(r, 150));
      await settle();
      if (el.scrollHeight <= el.clientHeight + 120) return { scrollable: false, before: "", mid: "", end: "" };
      const before = el.dataset.fade ?? "";
      el.scrollTop = Math.floor((el.scrollHeight - el.clientHeight) / 2);
      await settle();
      const mid = el.dataset.fade ?? "";
      el.scrollTop = el.scrollHeight;
      await settle();
      return { scrollable: true, before, mid, end: el.dataset.fade ?? "" };
    });
    test.skip(!result.scrollable, "the screen does not overflow at 480px high");
    expect(result.before, "at the top").toBe("bottom");
    expect(result.mid, "in the middle").toBe("both");
    expect(result.end, "at the end").toBe("top");
  });

  if (route.split) {
    test(`${route.name}: toggling the pane moves nothing outside the canvas`, async ({ page }) => {
      await open(page, route, "normal", "light", 1280, "&noop=1");
      await page.evaluate((k) => window.localStorage.removeItem(k), route.split!.storageKey);
      await page.reload();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(500);
      const rects = () =>
        page.evaluate(() => {
          const r = (sel: string) => {
            const b = document.querySelector(sel)?.getBoundingClientRect();
            return b ? [b.left, b.top, b.width, b.height].map((n) => Math.round(n * 10) / 10) : null;
          };
          return { sidebar: r(".sidebar"), shell: r(".shell"), stage: r(".stage") };
        });
      const before = await rects();
      const toggle = page.locator("[data-pane-toggle]");
      // The pane toggle is icon-only (D-240): its name lives in aria-label and the tooltip, never as visible text.
      await expect(toggle).toHaveAttribute("aria-label", route.split!.hide);
      const prop = await page.evaluate(() => getComputedStyle(document.querySelector(".pane-inner") as Element).transitionProperty);
      expect(prop, "the pane only moves and fades").not.toMatch(/width|inline-size|height|margin|left|grid/);
      await toggle.click();
      await page.waitForTimeout(700);
      await expect(page.locator("[data-pane-toggle]")).toHaveAttribute("aria-label", route.split!.show);
      const closed = await rects();
      expect(closed.sidebar).toEqual(before.sidebar);
      expect(closed.shell).toEqual(before.shell);
      expect(closed.stage).toEqual(before.stage);
      expect(await page.evaluate((k) => window.localStorage.getItem(k), route.split!.storageKey)).toBe("0");
      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect(page.locator("[data-pane-toggle]")).toHaveAttribute("aria-label", route.split!.show);
      await page.locator("[data-pane-toggle]").click();
      await page.waitForTimeout(700);
      expect(await rects()).toEqual(before);
    });
  }

  // Reduced motion needs only one fixture and width: nothing may animate over 120ms and nothing may translate or scale.
  test(`${route.name}: reduced motion leaves only a short fade`, async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}${route.path}${route.path.includes("?") ? "&" : "?"}state=normal`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(700);
    const offenders = await page.evaluate(() => {
      const out: string[] = [];
      const secs = (v: string) => v.split(",").map((s) => (s.trim().endsWith("ms") ? parseFloat(s) : parseFloat(s) * 1000));
      document.querySelectorAll<HTMLElement>("*").forEach((el) => {
        const cs = getComputedStyle(el);
        const long = (d: string, n: string) => (n === "none" || n === "" ? false : secs(d).some((x) => x > 120));
        if (long(cs.transitionDuration, cs.transitionProperty)) out.push(`${el.tagName.toLowerCase()}.${el.className} transition ${cs.transitionDuration}`);
        if (cs.animationName !== "none" && secs(cs.animationDuration).some((x) => x > 120) && !el.closest(".sqi")) out.push(`${el.tagName.toLowerCase()}.${el.className} animation ${cs.animationDuration}`);
      });
      return out.slice(0, 10);
    });
    await ctx.close();
    // A loader may keep its slow opacity breathe (D-173); it is an .sqi icon and is excluded above.
    expect(offenders).toEqual([]);
  });
}
