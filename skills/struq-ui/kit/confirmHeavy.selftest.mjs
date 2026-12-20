// struq-ui kit: confirmHeavy.selftest.mjs
// Self-test for components/confirmHeavy.ts (D-267, D-275). Run: node confirmHeavy.selftest.mjs
// Needs Node 22.18 or newer (type stripping); the file imports only types, so no browser or React is involved.
import assert from "node:assert/strict";
import { confirmHeavy, currentConfirm, defaultHeavy, registerConfirmHost } from "./components/confirmHeavy.ts";

let n = 0;
const ok = (cond, label) => {
  assert.ok(cond, label);
  n += 1;
};
const opts = { title: "Weg?", consequence: "Weg.", confirmLabel: "Verwijderen" };
const settled = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r("pending"), 50))]);

// No host: the ask is told at once, it never waits for ever (the console line is expected).
{
  const log = console.error;
  console.error = () => {};
  ok((await settled(confirmHeavy(opts))) === false, "an ask without a host resolves false");
  console.error = log;
}

// A host unmounts while an ask is open: the ask settles false, and no stale ask comes back when a host mounts again.
{
  const off = registerConfirmHost();
  const ask = confirmHeavy(opts);
  ok(currentConfirm() !== null, "the ask is current while the host is mounted");
  off();
  ok((await settled(ask)) === false, "the open ask settles false when the last host unmounts");
  ok(currentConfirm() === null, "nothing is left current");
  const again = registerConfirmHost();
  ok(currentConfirm() === null, "a host that mounts later finds no stale ask");
  again();
}

// Two hosts (a remount overlap): the ask survives until the last one goes.
{
  const a = registerConfirmHost();
  const b = registerConfirmHost();
  const ask = confirmHeavy(opts);
  a();
  ok(currentConfirm() !== null && (await settled(ask)) === "pending", "one host left: the ask stays open");
  b();
  ok((await settled(ask)) === false, "the last host leaves: the ask settles false");
}

// A second ask settles the first with false; settle(true) resolves true once.
{
  const off = registerConfirmHost();
  const first = confirmHeavy(opts);
  const second = confirmHeavy(opts);
  ok((await settled(first)) === false, "a second ask settles the first with false");
  currentConfirm().settle(true);
  currentConfirm()?.settle(false);
  ok((await settled(second)) === true, "settle(true) resolves true");
  off();
}

// The default text: heavy by default, medium when the single safe: "hold" route asks for it.
{
  const action = { id: "x", label: "Item verwijderen", glyph: "delete", run: () => {} };
  ok(defaultHeavy(action, [1, 2, 3]).hold === undefined, "the default takeover is the heavy hold");
  ok(defaultHeavy(action, [1], "nl", "medium").hold === "medium", "the medium hold is asked for by name");
  ok(defaultHeavy(action, [1, 2, 3]).consequence === "3 geselecteerd.", "the count is the line for several targets");
}

console.log(`confirmHeavy.selftest: ${n} assertions passed`);
