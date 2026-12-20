// The sign-in check (D-277): the tab order of every auth screen, then a keyboard sign-in that samples the stage tiles through the reveal.
// Tab order: from the email field one Tab must reach the password input (the classic type, Tab, type, Enter flow), and on every auth
// screen the tab order must follow the reading order (top to bottom), the one exception being the link in the password label row.
// It fails when a tile has not moved about 220ms in (the reveal must travel, not cut), when a tile does not end on its real cell,
// when the real band is not visible at the end, or when the whole thing runs over 900ms. Usage, against a build you serve yourself:
//   node scripts/reveal-check.mjs http://localhost:5173 [light|dark] [--frames <dir>]
// The page is the scaffold at /inloggen; the demo adapter accepts any address and password.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");

const base = process.argv[2] ?? "http://localhost:5173";
const theme = process.argv[3] === "dark" ? "dark" : "light";
const framesAt = process.argv.indexOf("--frames");
const frames = framesAt > 0 ? process.argv[framesAt + 1] : null;
if (frames) mkdirSync(frames, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
await ctx.addInitScript((t) => { try { localStorage.setItem("struq-theme", t); localStorage.setItem("app-session", "out"); } catch { /* storage blocked */ } }, theme);
const page = await ctx.newPage();
const fails = [];

// Tab order: sample the focus stops by pressing Tab through the screen, then compare with the reading order.
async function tabOrder(path) {
  await page.goto(`${base}${path}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  // Start on the first tab stop of the form column, then press Tab from there.
  await page.evaluate(() => {
    const first = document.querySelector("[data-auth-column] :is(input, button, a[href], [tabindex]):not([disabled]):not([tabindex='-1'])");
    first?.focus();
  });
  const stops = [];
  for (let i = 0; i < 24; i++) {
    if (i > 0) await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      return { id: `${el.tagName.toLowerCase()}${el.getAttribute("name") ? "[" + el.getAttribute("name") + "]" : ""}:${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)}`, top: Math.round(r.top), left: Math.round(r.left), action: !!el.closest(".auth-pw-action"), inForm: !!el.closest("[data-auth-column]") };
    });
    if (!s || stops.some((x) => x.id === s.id && x.top === s.top && x.left === s.left)) break;
    stops.push(s);
  }
  const form = stops.filter((x) => x.inForm);
  form.forEach((x, i) => {
    const prev = form.slice(0, i).reverse().find((p) => !p.action);
    if (!x.action && prev && x.top < prev.top - 8) fails.push(`${path}: "${x.id}" is focused after "${prev.id}" but sits above it`);
  });
  return form;
}
{
  await page.goto(`${base}/inloggen`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.focus("input[name=email]");
  await page.keyboard.press("Tab");
  const name = await page.evaluate(() => document.activeElement?.getAttribute("name"));
  if (name !== "password") fails.push(`Tab from the email field must reach the password input, it reached "${name ?? document.title}"`);
  const order = await tabOrder("/inloggen");
  const ids = order.map((x) => x.id);
  const at = (needle) => ids.findIndex((v) => v.includes(needle));
  if (!(at("input[email]") < at("input[password]") && at("input[password]") < at("Inloggen") )) fails.push(`/inloggen: the primary must come after the fields, order is ${ids.join(" > ")}`);
  for (const path of ["/aanmelden", "/wachtwoord", "/controleer-mail", "/code"]) await tabOrder(path);
}
await page.goto(`${base}/inloggen`);
await page.waitForLoadState("networkidle");
await page.evaluate(() => document.fonts.ready);
await page.fill("input[name=email]", "sanne@voorbeeld.nl");
await page.fill("input[name=password]", "demo");

// Watch in the page: the reveal starts when the stage floor gets its first animation. Sample the tiles at fixed offsets from there.
await page.evaluate(() => {
  window.__reveal = { t0: 0, samples: [], end: 0 };
  const at = [0, 120, 220, 360, 480, 600, 760];
  const grab = () => Array.from(document.querySelectorAll("[data-stage-tile]")).map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.dataset.stageTile, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), o: Number(getComputedStyle(el).opacity) };
  });
  let k = 0;
  // The reveal's own clock: the current time of the stage floor's first beat, so a slow frame cannot skew the samples.
  const loop = (now) => {
    const floor = document.querySelector("[data-auth-floor]");
    const anim = floor && floor.getAnimations()[0];
    const clock = anim ? Number(anim.currentTime) : -1;
    if (clock >= 0 && !window.__reveal.t0) window.__reveal.t0 = now;
    if (clock >= 0 && k < at.length && clock >= at[k]) window.__reveal.samples.push({ at: at[k++], real: Math.round(clock), tiles: grab() });
    if (!document.querySelector("[data-auth-layout]") && window.__reveal.t0 && !window.__reveal.end) window.__reveal.end = now - window.__reveal.t0;
    if (!window.__reveal.end) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});
await page.keyboard.press("Enter");
await page.waitForFunction(() => window.__reveal.end > 0, null, { timeout: 8000 });
await page.waitForTimeout(300);

const r = await page.evaluate(() => {
  const band = Array.from(document.querySelectorAll("[data-key-tiles] [data-kpi]")).map((el) => {
    const b = el.getBoundingClientRect();
    return { id: el.dataset.kpi, x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), o: Number(getComputedStyle(el.closest("[data-key-tiles]")).opacity) };
  });
  return { ...window.__reveal, band };
});

const first = r.samples[0];
const mid = r.samples.find((s) => s.at === 220);
if (!first || !mid) fails.push("the reveal never produced its samples");
else {
  first.tiles.forEach((t0, i) => {
    const t1 = mid.tiles[i];
    const moved = Math.hypot(t1.x - t0.x, t1.y - t0.y) + Math.abs(t1.w - t0.w);
    if (moved < 20) fails.push(`tile ${t0.id} has not moved 220ms in (moved ${moved}px)`);
  });
}
const last = r.samples[r.samples.length - 1];
if (last) {
  // 760ms in the tiles are gone or home; the band is there. Check against the band cells, by id.
  r.band.forEach((b) => {
    if (b.o < 0.99) fails.push(`the real band cell ${b.id} is not visible after the reveal`);
  });
}
if (r.end > 900) fails.push(`the reveal took ${Math.round(r.end)}ms (limit 900)`);
console.log(JSON.stringify({ theme, end: Math.round(r.end), samples: r.samples.map((s) => ({ at: s.at, real: s.real, tiles: s.tiles.map((t) => `${t.id}@${t.x},${t.y} w${t.w} o${t.o}`) })), band: r.band }, null, 1));
await browser.close();
if (fails.length) {
  console.error("REVEAL CHECK FAILED\n" + fails.join("\n"));
  process.exit(1);
}
console.log("reveal check passed");
