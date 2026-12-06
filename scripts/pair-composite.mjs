// One with-and-without pair image, and its provenance line, written in the same step.
//
// The README pairs (assets/readme/proof/*.webp) could not be traced to the run that made them. This script is the only
// way a pair gets exported: it reads the two runs' result.json, builds the image with ffmpeg and appends one line to
// assets/readme/proof/PAIRS.md. It refuses when either run has no result.json, so a pair with no run behind it cannot
// be exported.
//
//   node scripts/pair-composite.mjs --with <run folder> --plain <run folder> --out <file> \
//        [--with-still desktop-00.jpg] [--plain-still desktop-00.jpg] \
//        --crop x,y,w,h [--plain-crop x,y,w,h] --width 1624 --height 1024 --gutter 24 \
//        [--left "With the Struq skill"] [--right "Without"] [--pairs <PAIRS.md>]
//
// A run folder is <showcases>/proof/phase-1/<run>/<brief>/<label>/ (result.json beside shots/). The with side must be
// a run with the skill (plain false), the plain side a plain run (plain true), both of the same brief.
//
// Clip bank pairs and any composite made by another tool: add --record-only and give --out as the file that tool
// already wrote. Nothing is built. The size is read from the file with ffprobe, and the same refusal and the same line
// apply. --with-still and --plain-still then name the source files (stills or clips) as given.
//
// The line is a table row. It carries what the export decided: run, skill version and trial flag as result.json says,
// the stills, the crop box, the export size, the gutter and the labels. The labels are recorded, not drawn.

import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const PAIRS_HEADER = [
  '# Pair provenance',
  '',
  'One line per exported pair image or clip, written by `scripts/pair-composite.mjs` at export. The latest line for a',
  'file is the one that holds. A trial run says so: its skill is not a release.',
  '',
  '| File | Exported | With-skill run | Skill version | Trial | Plain run | Stills (with / plain) | Crop (with / plain) | Export | Gutter | Labels (left / right) |',
  '|---|---|---|---|---|---|---|---|---|---|---|',
  '',
].join('\n');

const BOX = /^\d+,\d+,\d+,\d+$/;

export function parseArgs(argv) {
  const flags = new Set(['record-only']);
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`Unexpected argument ${a}`);
    const key = a.slice(2);
    if (flags.has(key)) out[key] = true;
    else {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`--${key} needs a value`);
      out[key] = v;
    }
  }
  return out;
}

// Reads a run's record. Throws, and so refuses the export, when there is none or it does not say what we need.
export function readRun(dir, side) {
  const file = join(dir, 'result.json');
  if (!existsSync(file)) throw new Error(`Refused: no result.json in ${dir}. A pair needs the run behind each side.`);
  let r;
  try {
    r = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`Refused: ${file} is not valid JSON (${e.message}).`);
  }
  for (const k of ['run', 'brief', 'label']) {
    if (typeof r[k] !== 'string' || !r[k]) throw new Error(`Refused: ${file} has no "${k}".`);
  }
  if (typeof r.plain !== 'boolean') throw new Error(`Refused: ${file} does not say whether the run is plain.`);
  if (side === 'with' && r.plain) throw new Error(`Refused: ${file} is a plain run, the with side needs a run with the skill.`);
  if (side === 'plain' && !r.plain) throw new Error(`Refused: ${file} is a run with the skill, the plain side needs a plain run.`);
  if (!r.plain && (typeof r.skillVersion !== 'string' || !r.skillVersion)) {
    throw new Error(`Refused: ${file} has no skillVersion.`);
  }
  return {
    path: `${r.run}/${r.brief}/${r.label}`,
    brief: r.brief,
    skillVersion: r.plain ? null : r.skillVersion,
    trial: r.plain ? null : r.trial === true,
  };
}

export function parseBox(text, name) {
  if (!BOX.test(text)) throw new Error(`${name} must be x,y,w,h in whole pixels, got "${text}".`);
  const [x, y, w, h] = text.split(',').map(Number);
  if (w < 1 || h < 1) throw new Error(`${name} has no area.`);
  return { x, y, w, h, text };
}

export function buildFilter({ withBox, plainBox, width, height, gutter, paper = '#fbf8f2' }) {
  const panel = (width - gutter) / 2;
  const crop = (b) => `crop=${b.w}:${b.h}:${b.x}:${b.y},scale=${panel}:${height}`;
  return [
    `[0:v]${crop(withBox)}[a]`,
    `[1:v]${crop(plainBox)}[b]`,
    `color=c=${paper}:s=${gutter}x${height}[g]`,
    '[a][g][b]hstack=inputs=3',
  ].join(';');
}

export function pairLine({ file, date, withRun, plainRun, withStill, plainStill, withBox, plainBox, width, height, gutter, left, right }) {
  const cell = (s) => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
  return (
    '| ' +
    [
      file,
      date,
      withRun.path,
      withRun.skillVersion,
      withRun.trial ? 'yes' : 'no',
      plainRun.path,
      `${withStill} / ${plainStill}`,
      `${withBox.text} / ${plainBox.text}`,
      `${width}x${height}`,
      `${gutter}`,
      `${left} / ${right}`,
    ]
      .map(cell)
      .join(' | ') +
    ' |'
  );
}

const real = {
  ffmpeg: (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' }),
  probe: (file) => {
    const t = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' });
    const [w, h] = t.trim().split(',').map(Number);
    return { width: w, height: h };
  },
};

export function run(argv, { tools = real, now = () => new Date() } = {}) {
  const a = parseArgs(argv);
  for (const k of ['with', 'plain', 'out']) if (!a[k]) throw new Error(`--${k} is required.`);
  const record = a['record-only'] === true;

  // The refusal comes first: nothing is built or written for a pair with no run behind it.
  const withRun = readRun(a.with, 'with');
  const plainRun = readRun(a.plain, 'plain');
  if (withRun.brief !== plainRun.brief) {
    throw new Error(`Refused: the sides are different briefs (${withRun.brief} and ${plainRun.brief}).`);
  }

  const withStill = a['with-still'] ?? 'desktop-00.jpg';
  const plainStill = a['plain-still'] ?? 'desktop-00.jpg';
  if (!record) {
    for (const [dir, still] of [[a.with, withStill], [a.plain, plainStill]]) {
      if (!existsSync(join(dir, 'shots', still))) throw new Error(`Refused: no still ${still} in ${join(dir, 'shots')}.`);
    }
  }

  if (!a.crop) throw new Error('--crop x,y,w,h is required (with --record-only: the box the other tool used).');
  const withBox = parseBox(a.crop, '--crop');
  const plainBox = parseBox(a['plain-crop'] ?? a.crop, '--plain-crop');
  const gutter = Number(a.gutter);
  if (!Number.isInteger(gutter) || gutter < 0) throw new Error('--gutter is required, in whole pixels.');
  const left = a.left ?? 'With the Struq skill';
  const right = a.right ?? 'Without';

  const out = resolve(a.out);
  let width, height;
  if (record) {
    if (!existsSync(out)) throw new Error(`Refused: --record-only needs the exported file, ${out} is not there.`);
    ({ width, height } = tools.probe(out));
  } else {
    width = Number(a.width);
    height = Number(a.height);
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 1) {
      throw new Error('--width and --height are required, in whole pixels.');
    }
    if ((width - gutter) % 2 !== 0 || width - gutter < 2) throw new Error('Width minus gutter must be an even number.');
    mkdirSync(dirname(out), { recursive: true });
    tools.ffmpeg([
      '-i', join(a.with, 'shots', withStill),
      '-i', join(a.plain, 'shots', plainStill),
      '-filter_complex', buildFilter({ withBox, plainBox, width, height, gutter }),
      '-frames:v', '1', ...(out.endsWith('.webp') ? ['-c:v', 'libwebp', '-quality', '80'] : []), out,
    ]);
  }

  const pairs = resolve(a.pairs ?? join(dirname(out), 'PAIRS.md'));
  const line = pairLine({
    file: basename(out), date: now().toISOString().slice(0, 10),
    withRun, plainRun, withStill, plainStill, withBox, plainBox, width, height, gutter, left, right,
  });
  if (!existsSync(pairs)) writeFileSync(pairs, PAIRS_HEADER);
  const body = readFileSync(pairs, 'utf8');
  appendFileSync(pairs, (body.endsWith('\n') ? '' : '\n') + line + '\n');
  return { out, pairs, line };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { out, pairs, line } = run(process.argv.slice(2));
    console.log(`${out}\n${pairs}\n${line}`);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
