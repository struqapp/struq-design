// Builds the @struq/ui tarball's contents from the repository, and takes them away again.
//
//   node pack.mjs         before npm pack or publish (prepack): copies skills/struq-ui to skill/, the licence, and
//                         the skill's README with every relative link made absolute for the npm page
//   node pack.mjs clean   after it (postpack)
//
// The README's art loads from jsDelivr pinned to this version's tag, ui-v<version>, which never changes once
// published. So a release is: bump the version in package.json, commit, tag ui-v<version>, push the tag, then
// npm publish from this folder.

import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const SKILL = 'skills/struq-ui';
const REPO = 'https://github.com/struqapp/struq-design';
const GENERATED = ['skill', 'README.md', 'LICENSE'];

/** The skill's README with each relative link resolved: art to the pinned CDN, everything else to GitHub. */
export function packReadme(text, version) {
  const cdn = `https://cdn.jsdelivr.net/gh/struqapp/struq-design@ui-v${version}/`;
  const absolute = (link) => {
    if (/^(https?:|mailto:|#)/.test(link)) return link;
    const path = posix.normalize(posix.join(SKILL, link)).replace(/\/$/, '');
    return path.startsWith('assets/') ? cdn + path : `${REPO}/tree/main/${path}`;
  };
  return text
    .replace(/\b(src|srcset|href)="([^"]+)"/g, (_, attr, link) => `${attr}="${absolute(link)}"`)
    .replace(/\]\(([^)\s]+)\)/g, (_, link) => `](${absolute(link)})`);
}

function pack() {
  const { version } = JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8'));
  for (const name of GENERATED) rmSync(join(HERE, name), { recursive: true, force: true });
  cpSync(join(ROOT, SKILL), join(HERE, 'skill'), { recursive: true });
  cpSync(join(ROOT, 'LICENSE'), join(HERE, 'LICENSE'));
  writeFileSync(join(HERE, 'README.md'), packReadme(readFileSync(join(ROOT, SKILL, 'README.md'), 'utf8'), version));
  console.log(`@struq/ui ${version}: skill, README and licence in place, art pinned to ui-v${version}`);
}

function clean() {
  for (const name of GENERATED) if (existsSync(join(HERE, name))) rmSync(join(HERE, name), { recursive: true, force: true });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'clean') clean();
  else pack();
}
