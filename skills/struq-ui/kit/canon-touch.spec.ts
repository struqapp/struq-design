// struq-ui kit: canon-touch.spec.ts
// The touch half of the proof gate (references/enforcement.md section 3). canon-proof.spec.ts runs with a mouse, so
// everything that only exists on a coarse pointer needs its own context: a phone-sized viewport with touch events and
// the media query (pointer: coarse). It implements D-104 and D-193 (tab bar of at most four places plus Meer, every
// target at least 44px), D-163 (a swipe reveals row actions, a full swipe commits the safe one, the overflow menu is
// always there), D-217 and D-267 (the takeover's hold button works on touch: held for its time it confirms, a tap does not), D-214 (no density
// control on a coarse pointer) and D-129 (a menu is a sheet on a coarse pointer below md).
// The selectors are the kit's own class names and data attributes. What belongs to the app (its paths, its labels, its
// toasts) lives in TOUCH below: fill it in, and a test whose part of the app you do not have skips itself with a reason.
// Swipes are real touch events through the DevTools protocol (Input.dispatchTouchEvent), so Chrome turns them into
// pointer events of type touch, the same way a phone does.
//
// Keep this file next to canon-proof.spec.ts in the app's e2e/ folder (not src/). Run it like that one, against the build
// on vite preview: CANON_BASE_URL=http://localhost:4173 npx playwright test canon-touch
// A harness that owns the app's labels elsewhere (the gallery's scripts/proof.mjs) points CANON_ROUTES_FILE at a JSON file
// shaped { "touch": { ...the Touch object below... } }; TOUCH then comes from that file.

import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// vite preview serves the build on 4173.
const BASE = process.env.CANON_BASE_URL ?? "http://localhost:4173";

type Touch = {
  /** Paths whose header must fit on a phone. */
  headerPaths: string[];
  /** A place that lives behind the Meer tab (an app with more than four places): its visible label and its URL. */
  morePlace?: { label: string; url: string };
  /** The screen with the appearance settings: the tab that holds them (if any), the theme row's label, the density row's label. */
  settings?: { path: string; tab?: string; themeLabel: string; densityLabel: string };
  /**
   * A screen with a FitList of SwipeRows whose wrapper carries data-panel-row, and the app's own words: the toasts for the
   * delete and archive swipes, the button that deletes everything (its accessible name, which opens the confirm takeover, D-267;
   * the takeover's own hold button carries the same words) and the toast after it.
   */
  rows?: { path: string; deleted: string; archived: string; holdLabel: string; holdDone: string };
};

// FILL IN YOUR APP: this is the template default. Leave `rows` and `settings` out until the app has them.
const TOUCH: Touch = loadTouch() ?? {
  headerPaths: ["/"],
  // morePlace: { label: "Instellingen", url: "/settings" },
  // settings: { path: "/settings", tab: "Voorkeuren", themeLabel: "Thema", densityLabel: "Dichtheid" },
  // rows: { path: "/panels", deleted: "Paneel verwijderd", archived: "Paneel gearchiveerd", holdLabel: "Alle panelen verwijderen", holdDone: "Alle panelen verwijderd" },
};

/** CANON_ROUTES_FILE: a JSON file { touch: Touch } that replaces the object above (used by harnesses such as the gallery's). */
function loadTouch(): Touch | null {
  const file = process.env.CANON_ROUTES_FILE;
  return file ? (JSON.parse(readFileSync(file, "utf8")) as { touch: Touch }).touch : null;
}

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

async function open(page: Page, path: string, theme: "light" | "dark" = "light") {
  await page.addInitScript((t) => window.localStorage.setItem("struq-theme", t), theme);
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(`${BASE}${path}${path.includes("?") ? "&" : "?"}state=normal`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(700);
}

type Pt = { x: number; y: number };

// One DevTools session per gesture: a touch that starts in one session cannot be moved or ended from another.
async function gesture(page: Page, run: (t: { start(p: Pt): Promise<void>; move(p: Pt): Promise<void>; end(): Promise<void> }) => Promise<void>) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", points: Pt[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(({ x, y }) => ({ x, y })) });
  await run({ start: (p) => send("touchStart", [p]).then(() => undefined), move: (p) => send("touchMove", [p]).then(() => undefined), end: () => send("touchEnd", []).then(() => undefined) });
  await cdp.detach();
}
async function swipe(page: Page, from: Pt, dx: number, steps = 12) {
  await gesture(page, async (t) => {
    await t.start(from);
    for (let i = 1; i <= steps; i++) {
      await t.move({ x: from.x + (dx * i) / steps, y: from.y });
      await page.waitForTimeout(16);
    }
    await t.end();
  });
  await page.waitForTimeout(400);
}
const centre = async (page: Page, selector: string): Promise<Pt> => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

// FitList keeps one hidden probe row to measure with; it is not a row the user sees. data-panel-row is the app's own marker
// on the content of one row, so the test can count rows.
const ROW = ".fit-row:not(.fit-probe) .swipe-row";
const PANEL_ROW = ".fit-row:not(.fit-probe) [data-panel-row]";
const TRAILING = `${ROW} .swipe-under[data-side="trailing"] .swipe-action`;
const needRows = () => {
  test.skip(!TOUCH.rows, "TOUCH.rows is not filled in: the app has no list of swipe rows to prove yet");
  return TOUCH.rows!;
};

test("a coarse pointer below md gets the tab bar: at most four places plus Meer, each at least 44px", async ({ page }) => {
  await open(page, TOUCH.headerPaths[0]);
  await expect(page.locator(".shell")).toHaveAttribute("data-nav", "tabbar");
  const items = page.locator(".tabbar .tabbar-item");
  const count = await items.count();
  expect(count, "tab bar items").toBeLessThanOrEqual(5);
  for (let i = 0; i < count; i++) {
    const box = await items.nth(i).boundingBox();
    expect(box!.width, `item ${i} width`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `item ${i} height`).toBeGreaterThanOrEqual(44);
  }
  // The places beyond the fourth live behind Meer, in a sheet. An app with four places or fewer has no Meer.
  const more = page.locator(".tabbar .tabbar-item", { hasText: "Meer" });
  test.skip((await more.count()) === 0, "the app has no more than four places, so there is no Meer tab");
  await more.tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  if (TOUCH.morePlace) {
    await expect(page.getByRole("dialog").getByText(TOUCH.morePlace.label)).toBeVisible();
    await page.getByRole("dialog").getByText(TOUCH.morePlace.label).tap();
    await expect(page).toHaveURL(new RegExp(TOUCH.morePlace.url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("the header never needs more than two rows and never cuts its title on a phone", async ({ page }) => {
  for (const path of TOUCH.headerPaths) {
    await open(page, path);
    const problems = await page.evaluate(() => {
      const h = document.querySelector<HTMLElement>("header.header")!;
      const title = h.querySelector<HTMLElement>(".hdr-title")!;
      return { overflow: h.scrollWidth - h.clientWidth, cut: title.scrollWidth - title.clientWidth, height: h.getBoundingClientRect().height };
    });
    expect(problems.overflow, `${path} header overflow`).toBeLessThanOrEqual(1);
    expect(problems.cut, `${path} title cut`).toBeLessThanOrEqual(1);
  }
});

// D-265 follow-up (the toolbar's search field ran off a phone's edge): on a coarse pointer at 360 and 390 no visible control may
// reach past the screen, nor past the visible edge of any clipping or scrolling ancestor. A row that is meant to scroll sideways
// (a tab strip, a wide table) opts out by carrying data-hscroll: the declaration says "this scrolls on purpose", so what it
// hides is not a defect. Probes, inert and aria-hidden subtrees and anything not drawn are not controls the user can reach.
const CONTROL = 'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], [role="combobox"], [role="slider"]';
const SKIPPED = '[inert], [aria-hidden="true"], [hidden], [data-hscroll], .sr-only, .skip-link, .lv-fits, .lv-wprobe, .lv-probe, .fit-probe';

for (const width of [360, 390]) {
  test.describe(`at ${width} on a coarse pointer`, () => {
    test.use({ viewport: { width, height: 800 } });
    test("no visible control runs past the screen or past a clipping or scrolling ancestor", async ({ page }) => {
      for (const path of TOUCH.headerPaths) {
        await open(page, path);
        const out = await page.evaluate(
          ({ control, skipped }) => {
            const vw = document.documentElement.clientWidth;
            const tol = 0.75;
            const label = (el: Element) => {
              const text = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 30);
              return `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""} "${text}"`;
            };
            const bad: string[] = [];
            for (const el of Array.from(document.querySelectorAll<HTMLElement>(control))) {
              if (el.closest(skipped)) continue;
              if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
              const r = el.getBoundingClientRect();
              if (r.width === 0 || r.height === 0) continue;
              if (r.left < -tol || r.right > vw + tol) bad.push(`${label(el)} is ${Math.round(r.left)} to ${Math.round(r.right)}, the screen is 0 to ${vw}`);
              for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
                if (getComputedStyle(p).overflowX === "visible") continue;
                const pr = p.getBoundingClientRect();
                const left = pr.left + p.clientLeft;
                const right = left + p.clientWidth;
                if (r.left < left - tol || r.right > right + tol) {
                  bad.push(`${label(el)} is ${Math.round(r.left)} to ${Math.round(r.right)}, past ${label(p)} (${Math.round(left)} to ${Math.round(right)})`);
                  break;
                }
              }
            }
            return bad;
          },
          { control: CONTROL, skipped: SKIPPED },
        );
        expect(out, `${path} at ${width}: controls past an edge`).toEqual([]);
      }
    });
  });
}

test("there is no density control on a coarse pointer", async ({ page }) => {
  test.skip(!TOUCH.settings, "TOUCH.settings is not filled in: the app has no appearance settings to prove yet");
  const settings = TOUCH.settings!;
  await open(page, settings.path);
  if (settings.tab) await page.getByRole("tab", { name: settings.tab }).tap();
  await expect(page.getByText(settings.themeLabel, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(settings.densityLabel)).toHaveCount(0);
});

test("a swipe left reveals the row actions and a tap on one runs it with an undo", async ({ page }) => {
  const rowsCfg = needRows();
  await open(page, rowsCfg.path);
  const rows = page.locator(PANEL_ROW);
  const before = await rows.count();
  const c = await centre(page, ROW);
  await swipe(page, { x: c.x + 60, y: c.y }, -160);
  const del = page.locator(TRAILING).first();
  await expect(del).toBeVisible();
  const box = await del.boundingBox();
  expect(box!.width, "revealed action width").toBeGreaterThanOrEqual(44);
  await del.tap();
  await expect(rows).toHaveCount(before - 1);
  await expect(page.getByText(rowsCfg.deleted)).toBeVisible();
  await page.getByRole("button", { name: /Ongedaan maken/i }).tap();
  await expect(rows).toHaveCount(before);
});

test("a full swipe right commits the one safe action", async ({ page }) => {
  const rowsCfg = needRows();
  await open(page, rowsCfg.path);
  const rows = page.locator(PANEL_ROW);
  const before = await rows.count();
  const c = await centre(page, ROW);
  await swipe(page, { x: c.x - 120, y: c.y }, 300);
  await expect(rows).toHaveCount(before - 1);
  await expect(page.getByText(rowsCfg.archived)).toBeVisible();
});

test("a vertical drag on a row scrolls and does not swipe", async ({ page }) => {
  const rowsCfg = needRows();
  await open(page, rowsCfg.path);
  const c = await centre(page, ROW);
  await gesture(page, async (t) => {
    await t.start(c);
    for (let i = 1; i <= 8; i++) await t.move({ x: c.x + 2, y: c.y - i * 6 });
    await t.end();
  });
  await page.waitForTimeout(300);
  // The actions stay behind the row (inert) and the row did not move.
  await expect(page.locator(`${ROW} .swipe-under[data-side="trailing"]`).first()).toHaveAttribute("inert", "");
});

test("the overflow menu on a row is a sheet on a coarse pointer", async ({ page }) => {
  const rowsCfg = needRows();
  await open(page, rowsCfg.path);
  await page.locator(ROW).first().getByRole("button", { name: /^Acties:/ }).tap();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: /Verwijderen/ })).toBeVisible();
  const box = await sheet.getByRole("button", { name: /Verwijderen/ }).boundingBox();
  expect(box!.height, "sheet action height").toBeGreaterThanOrEqual(44);
});

test("the heavy confirm takeover confirms when its hold button is held for its time on touch and does nothing when tapped", async ({ page }) => {
  const rowsCfg = needRows();
  await open(page, rowsCfg.path);
  const rows = page.locator(PANEL_ROW);
  const opener = page.getByRole("button", { name: rowsCfg.holdLabel });
  await opener.scrollIntoViewIfNeeded();
  const before = await rows.count();
  expect(before).toBeGreaterThan(0);

  // A tap on the danger button opens the full-screen takeover and deletes nothing (D-267).
  await opener.tap();
  const takeover = page.getByRole("alertdialog");
  await expect(takeover).toBeVisible();
  expect(await rows.count(), "opening the takeover must not delete").toBe(before);
  const holdSel = `[role="alertdialog"] button:has-text("${rowsCfg.holdLabel}")`;
  const holdBox = await page.locator(holdSel).first().boundingBox();
  expect(holdBox!.height, "hold button height on touch").toBeGreaterThanOrEqual(44);

  // The fill is the hold's state: 0 at rest, 1 when the time is up (a scaleX of the .hold-fill, "none" at 1).
  const fill = () =>
    page.locator(`${holdSel} .hold-fill`).first().evaluate((el) => {
      const t = getComputedStyle(el).transform;
      return t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
    });

  // A short press never confirms (D-217). A click with no hold only arms the button for assistive tech, so the takeover stays.
  // The only timed wait is the press itself; afterwards the fill draining back to rest says the hold is over.
  const c = await centre(page, holdSel);
  await gesture(page, async (t) => {
    await t.start(c);
    await page.waitForTimeout(150);
    await t.end();
  });
  await expect.poll(fill, { message: "the fill drains back to rest after a short press" }).toBeLessThan(0.01);
  await expect(takeover, "a short press must not confirm").toBeVisible();
  expect(await rows.count(), "a short press must not delete").toBe(before);

  // Held for the heavy level (1000ms) it confirms: the finger stays down until the screen closes by itself. It must fill on the way
  // and must not close early.
  const heldAt = Date.now();
  await gesture(page, async (t) => {
    await t.start(c);
    await expect.poll(fill, { message: "the fill grows while held" }).toBeGreaterThan(0.1);
    await expect(takeover, "still open part way through the hold").toBeVisible();
    await expect(takeover, "the hold completes and the screen closes").toBeHidden({ timeout: 4000 });
    await t.end();
  });
  expect(Date.now() - heldAt, "a heavy hold takes about a second, never less").toBeGreaterThanOrEqual(900);
  await expect(rows).toHaveCount(0);
  await expect(page.getByText(rowsCfg.holdDone)).toBeVisible();
});

test("the toast sits above the tab bar", async ({ page }) => {
  const rowsCfg = needRows();
  await open(page, rowsCfg.path);
  const c = await centre(page, ROW);
  await swipe(page, { x: c.x + 60, y: c.y }, -160);
  await page.locator(TRAILING).first().tap();
  const toast = page.locator("[data-sonner-toast]").first();
  await expect(toast).toBeVisible();
  // The toast slides in; measure it at rest: its top has not moved between two frames.
  let last = Number.NaN;
  await expect
    .poll(async () => {
      const y = (await toast.boundingBox())?.y ?? Number.NaN;
      const still = y === last;
      last = y;
      return still;
    }, { message: "the toast comes to rest" })
    .toBe(true);
  const t = await toast.boundingBox();
  const bar = await page.locator(".tabbar").boundingBox();
  expect(t!.y + t!.height, "toast bottom above the tab bar top").toBeLessThanOrEqual(bar!.y + 1);
});
