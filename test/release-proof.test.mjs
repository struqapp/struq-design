// why: 0.5.5 was released with no proof run behind it; every wave ran on a local skill folder and was marked trial.
// release-proof.mjs fails a release or launch step unless Deckdot/struq-showcases holds a record of the exact
// published version: twelve briefs, a skill run and a plain run each, CONTACT.png.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRIEFS, checkRecord } from '../scripts/release-proof.mjs';

const SCRIPT = fileURLToPath(new URL('../scripts/release-proof.mjs', import.meta.url));
const V = '0.6.0';

function put(root, run, brief, label, result) {
  const dir = join(root, 'proof', 'phase-1', run, brief, label);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'result.json'), typeof result === 'string' ? result : JSON.stringify({ run, brief, label, ...result }));
}

/** A complete record for version V; the callback may spoil it. */
function record(spoil) {
  const root = mkdtempSync(join(tmpdir(), 'struq-proof-'));
  const run = `release-${V}`;
  mkdirSync(join(root, 'proof', 'phase-1', run), { recursive: true });
  writeFileSync(join(root, 'proof', 'phase-1', run, 'CONTACT.png'), 'png');
  for (const brief of BRIEFS) {
    put(root, run, brief, 'sonnet-1', { plain: false, skillVersion: V });
    put(root, run, brief, 'plain-sonnet-1', { plain: true });
  }
  spoil?.(root, run);
  return root;
}
const cli = (root, ...a) => spawnSync(process.execPath, [SCRIPT, '--showcases', root, '--version', V, ...a], { encoding: 'utf8' });

test('the twelve standing briefs are listed', () => {
  assert.equal(BRIEFS.length, 12);
  assert.equal(new Set(BRIEFS).size, 12);
});

test('a complete record passes', () => {
  const r = cli(record());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Proof record complete for @struq\/skill@0\.6\.0: 12 briefs/);
});

test('no record folder for the version fails', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '--showcases', record(), '--version', '0.6.1'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /proof\/phase-1\/release-0\.6\.1\/ does not exist/);
});

test('a brief with no run at all is a gap', () => {
  const root = mkdtempSync(join(tmpdir(), 'struq-proof-'));
  const run = `release-${V}`;
  mkdirSync(join(root, 'proof', 'phase-1', run), { recursive: true });
  writeFileSync(join(root, 'proof', 'phase-1', run, 'CONTACT.png'), 'png');
  const { problems } = checkRecord(root, V);
  assert.equal(problems.length, BRIEFS.length);
  assert.match(problems[0], /guesthouse\/ has no run/);
});

test('a skillVersion that is not the published one fails', () => {
  const root = record((r, run) => put(r, run, 'saas', 'sonnet-1', { plain: false, skillVersion: '0.5.5' }));
  const { problems } = checkRecord(root, V);
  assert.match(problems.join('\n'), /saas: no run with the skill on 0\.6\.0/);
  assert.match(problems.join('\n'), /skillVersion "0\.5\.5", the published version is "0\.6\.0"/);
  assert.equal(cli(root).status, 1);
});

test('a trial run never counts', () => {
  const root = record((r, run) => put(r, run, 'yoga', 'sonnet-1', { plain: false, skillVersion: V, trial: true }));
  const { problems } = checkRecord(root, V);
  assert.match(problems.join('\n'), /yoga: no run with the skill/);
  assert.match(problems.join('\n'), /marked trial/);
});

test('a local skill folder is not the published version', () => {
  const root = record((r, run) => put(r, run, 'plumber', 'sonnet-1', { plain: false, skillVersion: 'local 4f61b40 with uncommitted changes' }));
  assert.match(checkRecord(root, V).problems.join('\n'), /plumber: no run with the skill/);
});

test('a missing plain run fails', () => {
  const root = record((r, run) => put(r, run, 'bakery', 'plain-sonnet-1', { plain: false, skillVersion: V }));
  assert.deepEqual(checkRecord(root, V).problems, ['release-0.6.0/bakery: no plain run']);
});

test('a plain run marked trial does not count', () => {
  const root = record((r, run) => put(r, run, 'fashion', 'plain-sonnet-1', { plain: true, trial: true }));
  assert.match(checkRecord(root, V).problems.join('\n'), /fashion: no plain run/);
});

test('a result.json from another run or brief is refused', () => {
  const root = record((r, run) => {
    put(r, run, 'charity', 'sonnet-1', { run: 'release-0.5.5', plain: false, skillVersion: V });
    put(r, run, 'ceramics', 'sonnet-1', { brief: 'charity', plain: false, skillVersion: V });
  });
  const text = checkRecord(root, V).problems.join('\n');
  assert.match(text, /says run "release-0\.5\.5"/);
  assert.match(text, /says brief "charity", not "ceramics"/);
});

test('an unreadable result.json is a gap, not a crash', () => {
  const root = record((r, run) => put(r, run, 'conference', 'sonnet-1', '{nope'));
  assert.match(checkRecord(root, V).problems.join('\n'), /conference\/sonnet-1\/result\.json is not valid JSON/);
});

test('a missing or empty CONTACT.png fails', () => {
  const root = record((r, run) => writeFileSync(join(r, 'proof', 'phase-1', run, 'CONTACT.png'), ''));
  assert.deepEqual(checkRecord(root, V).problems, ['release-0.6.0/CONTACT.png is missing or empty']);
});

test('without a showcases checkout it refuses in two lines', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '--version', V], { encoding: 'utf8', env: { ...process.env, STRUQ_SHOWCASES: '' } });
  assert.equal(r.status, 1);
  assert.equal(r.stderr.trim().split('\n').length, 2);
});
