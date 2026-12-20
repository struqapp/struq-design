// why: `npx @struq/ui` writes into people's home folders like the Struq installer does; these pin that it writes
// only the struq-ui folder, only for tools that are present (or named), leaves the Struq skill alone, knows the same
// tools as the Struq installer, and that its npm README carries no link that only works inside the repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packReadme } from '../packages/ui/pack.mjs';

const UI = fileURLToPath(new URL('../packages/ui/cli.mjs', import.meta.url));
const STRUQ = fileURLToPath(new URL('../cli/struq.mjs', import.meta.url));
const README = fileURLToPath(new URL('../skills/struq-ui/README.md', import.meta.url));

function home(...tools) {
  const dir = mkdtempSync(join(tmpdir(), 'struq-ui-home-'));
  for (const tool of tools) mkdirSync(join(dir, tool), { recursive: true });
  return dir;
}

function cli(file, dir, args = [], cwd = dir) {
  return spawnSync(process.execPath, [file, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, HOME: dir, USERPROFILE: dir },
  });
}

const ui = (...parts) => join(...parts, 'struq-ui', 'SKILL.md');

test('installs the Struq UI skill for every tool it finds, and only those', () => {
  const dir = home('.claude', '.codex');
  const result = cli(UI, dir);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(ui(dir, '.claude', 'skills')));
  assert.ok(existsSync(ui(dir, '.agents', 'skills')));
  assert.ok(!existsSync(ui(dir, '.cursor', 'skills')));
  assert.ok(!existsSync(join(dir, '.claude', 'skills', 'struq')), 'the Struq skill is its own package');
  assert.match(result.stdout, /\/struq-ui <screen>/);
  assert.match(result.stdout, /\$struq-ui <screen>/);
});

test('--project and a tool flag install into the current folder for that tool', () => {
  const dir = home('.claude');
  const project = join(dir, 'app');
  mkdirSync(project);
  const result = cli(UI, dir, ['--project', '--cursor'], project);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(ui(project, '.agents', 'skills')));
  assert.ok(!existsSync(ui(dir, '.claude', 'skills')), 'the home folder is left alone');
});

test('remove takes out struq-ui and leaves the Struq skill in place', () => {
  const dir = home('.claude');
  cli(STRUQ, dir);
  cli(UI, dir);
  const result = cli(UI, dir, ['remove']);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(join(dir, '.claude', 'skills', 'struq-ui')));
  assert.ok(existsSync(join(dir, '.claude', 'skills', 'struq', 'SKILL.md')));
});

test('running it again replaces the old copy instead of mixing files', () => {
  const dir = home('.claude');
  cli(UI, dir);
  const stale = join(dir, '.claude', 'skills', 'struq-ui', 'removed-in-a-later-version.md');
  writeFileSync(stale, 'old');
  cli(UI, dir);
  assert.ok(!existsSync(stale));
});

test('it knows the same tools as the Struq installer', () => {
  const flags = (file) => cli(file, home(), ['--help']).stdout.match(/only for one tool: (.+)/)[1];
  assert.equal(flags(UI), flags(STRUQ));
});

test('an unknown option stops with a pointer to --help', () => {
  const result = cli(UI, home(), ['--claud']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /@struq\/ui@latest --help/);
});

test('the npm README has no relative link left, and its art is pinned to the version tag', () => {
  const packed = packReadme(readFileSync(README, 'utf8'), '9.9.9');
  const links = [...packed.matchAll(/(?:\b(?:src|srcset|href)="([^"]+)"|\]\(([^)\s]+)\))/g)].map((m) => m[1] ?? m[2]);
  assert.ok(links.length > 10);
  for (const link of links) assert.match(link, /^(https:\/\/|#|mailto:)/, `relative link left: ${link}`);
  assert.match(packed, /cdn\.jsdelivr\.net\/gh\/struqapp\/struq-design@ui-v9\.9\.9\/assets\/readme\/struq-ui\//);
});
