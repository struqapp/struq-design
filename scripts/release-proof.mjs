#!/usr/bin/env node
// Release gate: the published skill must have a proof record of exactly that version.
//
//   node scripts/release-proof.mjs --showcases <path to the Deckdot/struq-showcases checkout>
//   node scripts/release-proof.mjs --showcases <path> --version 0.6.0     skip npm, check this version
//   STRUQ_SHOWCASES=<path> npm run release:proof
//
// why: proof waves run on a local skill folder and are marked trial, and nothing checked the package a stranger
// actually installs. 0.5.5 shipped with no run behind it. This reads the version npm serves (`npm view @struq/skill
// version`) and requires, in Deckdot/struq-showcases at proof/phase-1/release-<version>/:
//
//   <brief>/<label>/result.json   for each of the twelve standing briefs (proof/phase-1/BRIEFS.md), twice over:
//                                 one run with the skill: "plain": false, no "trial": true, "run" equal to
//                                 release-<version>, "skillVersion" equal to <version>;
//                                 one plain run (label plain-<model>-<n>): "plain": true, no "trial": true
//   CONTACT.png                   the whole run on one sheet (non-empty; stills are in Git LFS, so a pointer counts)
//
// It exits 1 and lists every gap when anything is missing or mismatched, so a release or launch step that runs it
// stops there. It reads files only: it never writes, never runs a build, never talks to GitHub. Run it after
// `npm publish` and the proof wave on that version, and again as the last step before launch day.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The twelve standing briefs, version 1 of proof/phase-1/BRIEFS.md. A version 2 of the set changes this list.
export const BRIEFS = [
  "guesthouse",
  "law",
  "saas",
  "restaurant",
  "plumber",
  "fashion",
  "conference",
  "photographer",
  "charity",
  "ceramics",
  "bakery",
  "yoga",
];
export const PACKAGE = "@struq/skill";

/** The version npm serves for the package, or throws with the reason. */
export function publishedVersion() {
  try {
    return execFileSync("npm", ["view", PACKAGE, "version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch (error) {
    throw new Error(`npm view ${PACKAGE} version failed: ${String(error.stderr || error.message).trim().split("\n")[0]}`);
  }
}

function readResult(file) {
  try {
    return { result: JSON.parse(readFileSync(file, "utf8")) };
  } catch (error) {
    return { error: error.code === "ENOENT" ? "missing" : `not valid JSON (${error.message})` };
  }
}

const dirs = (path) =>
  existsSync(path) ? readdirSync(path, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];

/**
 * Check one version against a showcases checkout. Returns { record, problems }: the record folder checked and one
 * plain sentence per gap. No problems means the record is complete.
 */
export function checkRecord(showcases, version) {
  const run = `release-${version}`;
  const record = join(showcases, "proof", "phase-1", run);
  const problems = [];
  if (!existsSync(record)) {
    return { record, problems: [`no record folder: proof/phase-1/${run}/ does not exist`] };
  }

  const sheet = join(record, "CONTACT.png");
  if (!existsSync(sheet) || statSync(sheet).size === 0) problems.push(`${run}/CONTACT.png is missing or empty`);

  for (const brief of BRIEFS) {
    const labels = dirs(join(record, brief));
    if (labels.length === 0) {
      problems.push(`${run}/${brief}/ has no run`);
      continue;
    }
    const skilled = [];
    const plain = [];
    const rejected = [];
    for (const label of labels) {
      const at = `${run}/${brief}/${label}/result.json`;
      const { result, error } = readResult(join(record, brief, label, "result.json"));
      if (error) {
        rejected.push(`${at} is ${error}`);
        continue;
      }
      if (result.trial === true) {
        rejected.push(`${at} is marked trial, and a trial never counts`);
        continue;
      }
      if (result.run !== run) {
        rejected.push(`${at} says run "${result.run}", not "${run}"`);
        continue;
      }
      if (result.brief !== brief) {
        rejected.push(`${at} says brief "${result.brief}", not "${brief}"`);
        continue;
      }
      if (result.plain === true) {
        plain.push(label);
      } else if (result.skillVersion === version) {
        skilled.push(label);
      } else {
        rejected.push(`${at} says skillVersion "${result.skillVersion}", the published version is "${version}"`);
      }
    }
    if (skilled.length === 0) problems.push(`${run}/${brief}: no run with the skill on ${version}`, ...rejected);
    else if (plain.length === 0) problems.push(`${run}/${brief}: no plain run`, ...rejected);
  }
  return { record, problems };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : fallback;
  };
  const showcases = opt("--showcases", process.env.STRUQ_SHOWCASES);
  const fail = (lines) => {
    console.error(lines.join("\n"));
    process.exit(1);
  };
  if (!showcases || !existsSync(showcases)) {
    fail([
      "No Deckdot/struq-showcases checkout to read: pass --showcases <path> or set STRUQ_SHOWCASES.",
      "Next: clone Deckdot/struq-showcases and point this at it.",
    ]);
  }
  let version = opt("--version");
  if (!version) {
    try {
      version = publishedVersion();
    } catch (error) {
      fail([error.message, "Next: check the network and that the package is public, or pass --version."]);
    }
  }
  const { record, problems } = checkRecord(resolve(showcases), version);
  if (problems.length) {
    fail([
      `No proof record for ${PACKAGE}@${version} (${problems.length} gap${problems.length === 1 ? "" : "s"}):`,
      ...problems.map((p) => `  - ${p}`),
      `Next: run the twelve briefs on the published version into proof/phase-1/release-${version}/, then run this again.`,
    ]);
  }
  console.log(`Proof record complete for ${PACKAGE}@${version}: ${BRIEFS.length} briefs, each with a skill run and a plain run, and CONTACT.png (${record}).`);
}
