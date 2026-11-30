// why: the three README pair images had no record of the run behind them (issue "The README with-and-without pair
// images have no provenance record"). The composite step now writes the line itself and refuses with no result.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildFilter, PAIRS_HEADER, parseBox, run } from '../scripts/pair-composite.mjs';

function runDir(root, name, result, stills = ['desktop-00.jpg']) {
  const dir = join(root, name);
  mkdirSync(join(dir, 'shots'), { recursive: true });
  for (const s of stills) writeFileSync(join(dir, 'shots', s), 'x');
  if (result) writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
  return dir;
}
const WITH = { run: 'release-proof', brief: 'bakery', label: 'haiku-1', plain: false, skillVersion: '0.6.0', trial: false };
const PLAIN = { run: 'release-proof', brief: 'bakery', label: 'plain-haiku-1', plain: true };

function setup(withResult = WITH, plainResult = PLAIN) {
  const root = mkdtempSync(join(tmpdir(), 'pair-'));
  const out = join(root, 'out');
  mkdirSync(out);
  return { root, with: runDir(root, 'w', withResult), plain: runDir(root, 'p', plainResult), out: join(out, 'bakery.webp') };
}
const argv = (s, extra = []) => ['--with', s.with, '--plain', s.plain, '--out', s.out, '--crop', '0,0,1440,900', '--width', '1624', '--height', '1024', '--gutter', '24', ...extra];
const fakeTools = (calls) => ({
  ffmpeg: (args) => { calls.push(args); writeFileSync(args.at(-1), 'img'); },
  probe: () => ({ width: 1080, height: 1920 }),
});
const day = () => new Date('2026-11-30T10:00:00Z');

test('exports the image and appends one line read from result.json', () => {
  const s = setup();
  const calls = [];
  const r = run(argv(s), { tools: fakeTools(calls), now: day });
  assert.equal(calls.length, 1);
  assert.ok(existsSync(s.out));
  const text = readFileSync(r.pairs, 'utf8');
  assert.ok(text.startsWith(PAIRS_HEADER));
  assert.equal(
    r.line,
    '| bakery.webp | 2026-11-30 | release-proof/bakery/haiku-1 | 0.6.0 | no | release-proof/bakery/plain-haiku-1 | desktop-00.jpg / desktop-00.jpg | 0,0,1440,900 / 0,0,1440,900 | 1624x1024 | 24 | With the Struq skill / Without |',
  );
  assert.ok(text.trimEnd().endsWith(r.line));
});

test('a trial run is written as a trial, with its skill version as the run says', () => {
  const s = setup({ ...WITH, skillVersion: 'local 4f61b40', trial: true });
  const r = run(argv(s), { tools: fakeTools([]), now: day });
  assert.match(r.line, /\| local 4f61b40 \| yes \|/);
});

test('a second export appends a second line and keeps the first', () => {
  const s = setup();
  run(argv(s), { tools: fakeTools([]), now: day });
  run(argv(s, ['--plain-crop', '10,10,1400,880']), { tools: fakeTools([]), now: day });
  const rows = readFileSync(join(s.out, '..', 'PAIRS.md'), 'utf8').split('\n').filter((l) => l.startsWith('| bakery.webp'));
  assert.equal(rows.length, 2);
  assert.match(rows[1], /0,0,1440,900 \/ 10,10,1400,880/);
});

test('refuses with no result.json on the with side, and builds and writes nothing', () => {
  const s = setup(null);
  const calls = [];
  assert.throws(() => run(argv(s), { tools: fakeTools(calls), now: day }), /no result\.json/);
  assert.equal(calls.length, 0);
  assert.ok(!existsSync(s.out));
  assert.ok(!existsSync(join(s.out, '..', 'PAIRS.md')));
});

test('refuses with no result.json on the plain side', () => {
  const s = setup(WITH, null);
  assert.throws(() => run(argv(s), { tools: fakeTools([]), now: day }), /no result\.json/);
});

test('refuses sides that are swapped, of different briefs, or without a skill version', () => {
  assert.throws(() => run(argv(setup(PLAIN, WITH)), { tools: fakeTools([]) }), /plain run, the with side/);
  assert.throws(() => run(argv(setup(WITH, { ...PLAIN, brief: 'fashion' })), { tools: fakeTools([]) }), /different briefs/);
  assert.throws(() => run(argv(setup({ ...WITH, skillVersion: undefined })), { tools: fakeTools([]) }), /no skillVersion/);
});

test('refuses a missing still, a bad crop box and an odd width minus gutter', () => {
  const s = setup();
  assert.throws(() => run(argv(s, ['--with-still', 'desktop-09.jpg']), { tools: fakeTools([]) }), /no still desktop-09\.jpg/);
  assert.throws(() => parseBox('0,0,1440', '--crop'), /x,y,w,h/);
  assert.throws(() => run(argv(s).map((v) => (v === '1624' ? '1625' : v)), { tools: fakeTools([]) }), /even number/);
});

test('record-only writes the line for a file another tool exported, reading its size and still refusing without a run', () => {
  const s = setup();
  writeFileSync(s.out.replace('.webp', '.mp4'), 'clip');
  const clip = s.out.replace('.webp', '.mp4');
  const base = ['--with', s.with, '--plain', s.plain, '--out', clip, '--crop', '0,0,1080,960', '--gutter', '0', '--with-still', 'bakery-with.webm', '--plain-still', 'bakery-plain.webm', '--record-only'];
  const calls = [];
  const r = run(base, { tools: fakeTools(calls), now: day });
  assert.equal(calls.length, 0);
  assert.match(r.line, /\| bakery\.mp4 \|.*\| bakery-with\.webm \/ bakery-plain\.webm \| 0,0,1080,960 \/ 0,0,1080,960 \| 1080x1920 \| 0 \|/);
  const bare = setup(null);
  writeFileSync(bare.out.replace('.webp', '.mp4'), 'clip');
  assert.throws(() => run(['--with', bare.with, '--plain', bare.plain, '--out', bare.out.replace('.webp', '.mp4'), '--crop', '0,0,1,1', '--gutter', '0', '--record-only'], { tools: fakeTools([]) }), /no result\.json/);
});

test('the filter crops both stills, scales to half the width less the gutter and stacks them with the gutter between', () => {
  const f = buildFilter({ withBox: parseBox('0,0,1440,900', 'c'), plainBox: parseBox('10,20,1400,880', 'c'), width: 1624, height: 1024, gutter: 24 });
  assert.equal(
    f,
    '[0:v]crop=1440:900:0:0,scale=800:1024[a];[1:v]crop=1400:880:10:20,scale=800:1024[b];color=c=#fbf8f2:s=24x1024[g];[a][g][b]hstack=inputs=3',
  );
});
