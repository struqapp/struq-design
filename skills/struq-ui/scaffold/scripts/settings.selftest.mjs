// Self-test for src/domain/settings.ts: whatever sits in localStorage, sanitizeSettings gives settings the screen can trust, per field.
// Run: node scripts/settings.selftest.mjs (Node 22.18 or newer runs the .ts file as it is).
import { sanitizeSettings, maskKey } from "../src/domain/settings.ts";

let failed = 0;
const check = (name, ok) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
};

const d = sanitizeSettings(undefined);
check("nothing stored gives the defaults", d.language === "nl" && d.timezone === "Europe/Amsterdam" && typeof d.apiKey === "string");
check("a string or an array is not settings", sanitizeSettings("x").language === "nl" && sanitizeSettings([1]).language === "nl");

const bad = sanitizeSettings({ language: "fr", timezone: "Mars/Olympus", baseUrl: 7, apiKey: 12345, notify: { dueMail: "yes", weekMail: true }, quiet: { on: 1, from: "03:00", to: "08:00" } });
check("an unknown language falls back to its default", bad.language === "nl");
check("an unknown zone falls back to its default", bad.timezone === "Europe/Amsterdam");
check("a non-string address falls back", bad.baseUrl === d.baseUrl);
check("a non-string key falls back and masks without crashing", typeof bad.apiKey === "string" && maskKey(bad.apiKey).length > 0);
check("a non-boolean flag falls back, a valid one stays", bad.notify.dueMail === d.notify.dueMail && bad.notify.weekMail === true);
check("quiet: a non-boolean falls back, an hour not on offer falls back, a valid hour stays", bad.quiet.on === d.quiet.on && bad.quiet.from === d.quiet.from && bad.quiet.to === "08:00");

const good = sanitizeSettings({ language: "en", timezone: "Asia/Singapore", apiKey: null, baseUrl: "https://x.nl", quiet: { on: true, from: "21:00", to: "06:00" } });
check("valid values pass through, a removed key stays removed", good.language === "en" && good.timezone === "Asia/Singapore" && good.apiKey === null && good.baseUrl === "https://x.nl" && good.quiet.on && good.quiet.from === "21:00");
check("a field that is wrong never spoils its neighbours", sanitizeSettings({ language: 5, timezone: "Europe/London" }).timezone === "Europe/London");

if (failed) {
  console.error(`settings selftest: ${failed} failed`);
  process.exit(1);
}
console.log("settings selftest: all passed");
