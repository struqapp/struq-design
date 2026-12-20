#!/usr/bin/env node
// struq-ui kit: canon-check.mjs
// The static gate of references/enforcement.md section 2. Zero dependencies, Node 20 or newer.
// Rules (decision in brackets): no-dashes (D-141), raw-colour (D-020), raw-motion (D-070, D-071), tw-arbitrary (D-020,
// D-060), transition-all (D-077), shadow (D-040, D-041), blur-glass (D-040), gradient (D-032), title-attr (D-127),
// opacity-disabled (D-124), heavy-weight (D-052), uppercase (D-053), raw-z (D-066), small-text (D-052), side-stripe
// (D-034), banned-icons (D-110, D-203), banned-glyph and direct-icons (D-211, D-227), dismiss-twin (D-261), unsafe-danger
// (D-217, D-267), plus allow-reason (an allow comment without a reason, section 4).
//
//   node canon-check.mjs <dirs or files...> [--baseline canon-baseline.json] [--update-baseline] [--json]
//
// Skips node_modules, dist, build, generated and .git. no-dashes reads every text file. The code rules read source and
// style files (ts, tsx, js, jsx, css, scss, html); scripts (.mjs, .cjs) and .json and .md are checked for dashes only.
// motion.ts is the one file allowed to hold duration and ease literals. A rule is waived for one line with a comment on
// that line or the line before: `canon-allow: <rule> <reason>`; the reason is mandatory. `canon-allow: plot <reason>`
// anywhere in a file waives `gradient` for that whole file.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, relative, resolve, sep } from "node:path";

const SKIP_DIRS = new Set(["node_modules", "dist", "build", "generated", ".git", ".next", "coverage", "test-results", "playwright-report", ".turbo"]);
const TEXT_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".scss", ".html", ".json", ".md", ".mdx", ".swift", ".kt", ".txt", ".yml", ".yaml", ".svg"]);
const CODE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".html"]);
const DASHES = /[\u2014\u2013\u2015]/;

// ---------------------------------------------------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------------------------------------------------

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const baselinePath = opt("--baseline");
const updateBaseline = flag("--update-baseline");
const asJson = flag("--json");
const targets = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--baseline");
if (targets.length === 0) {
  console.error("usage: node canon-check.mjs <dirs or files...> [--baseline file] [--update-baseline] [--json]");
  process.exit(2);
}

// ---------------------------------------------------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------------------------------------------------

function walk(path, out) {
  if (!existsSync(path)) {
    console.error(`canon-check: path not found: ${path}`);
    process.exit(2);
  }
  const st = statSync(path);
  if (st.isFile()) {
    if (TEXT_EXT.has(extname(path))) out.push(path);
    return;
  }
  for (const name of readdirSync(path)) {
    if (SKIP_DIRS.has(name)) continue;
    walk(join(path, name), out);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Comment stripping: blank comments, keep strings, keep line and column positions
// ---------------------------------------------------------------------------------------------------------------------

function stripComments(text, ext) {
  const slashComments = ext !== ".css" && ext !== ".scss" && ext !== ".html";
  const blockComments = ext !== ".html";
  const htmlComments = ext === ".html";
  const out = text.split("");
  const blank = (from, to) => {
    for (let k = from; k < to; k++) if (out[k] !== "\n") out[k] = " ";
  };
  let i = 0;
  let quote = null;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (quote) {
      if (c === "\\") i += 2;
      else {
        if (c === quote) quote = null;
        i++;
      }
      continue;
    }
    if (htmlComments && text.startsWith("<!--", i)) {
      const end = text.indexOf("-->", i + 4);
      const stop = end < 0 ? text.length : end + 3;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (blockComments && c === "/" && n === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? text.length : end + 2;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (slashComments && c === "/" && n === "/" && (i === 0 || text[i - 1] !== ":")) {
      let stop = text.indexOf("\n", i);
      if (stop < 0) stop = text.length;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      // A lone apostrophe in prose (html or css text) is not a string start.
      if (ext !== ".html" && ext !== ".css" && ext !== ".scss") quote = c;
      else if (c !== "'") quote = c;
    }
    i++;
  }
  return out.join("");
}

// ---------------------------------------------------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------------------------------------------------

const px = (value, unit) => (unit === "px" ? value : value * 16);

/** Each rule: (line, ctx) -> array of matched snippets. ctx has ext, lines, index. */
const LINE_RULES = [
  {
    id: "raw-colour",
    files: (f) => !/(^|[\\/])tokens\.json$/.test(f),
    test(line) {
      const hits = [];
      const hex = /(?<![&\w#-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])/g;
      for (const m of line.matchAll(hex)) hits.push(m[0]);
      const fn = /(?<![\w-])(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/g;
      for (const m of line.matchAll(fn)) hits.push(m[0]);
      return hits;
    },
  },
  {
    id: "raw-motion",
    files: (f) => !/(^|[\\/])motion\.ts$/.test(f),
    test(line, ctx) {
      const hits = [];
      if (/cubic-bezier\(/.test(line)) hits.push("cubic-bezier()");
      if (/\b(?:transition|animation)(?:-duration|-delay)?\b/.test(line) || /(?:^|[\s{;])(?:duration|delay)\s*:/.test(line)) {
        const stripped = line.replace(/var\([^)]*\)/g, "");
        for (const m of stripped.matchAll(/(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g)) if (parseFloat(m[1]) !== 0) hits.push(m[0]);
      }
      if (ctx.ext !== ".css" && ctx.ext !== ".scss" && ctx.ext !== ".html") {
        if (/\b(?:duration|delay|transitionDuration|animationDuration)\s*:\s*[\d.]+/.test(line)) hits.push("duration literal");
        if (/\bease\s*:\s*(?:\[|["'`])/.test(line)) hits.push("ease literal");
      }
      return hits;
    },
  },
  {
    id: "tw-arbitrary",
    files: (f) => /\.(tsx|jsx|html)$/.test(f),
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/(?<![\w-])(?:[a-z0-9-]+:)*-?(?:bg|text|border|ring|fill|stroke|outline|shadow|z|rounded|duration|delay|ease|p[xytblrse]?|m[xytblrse]?|w|h|size|gap|top|left|right|bottom|inset|leading|tracking|font|min-w|min-h|max-w|max-h)-\[[^\]\s]+\]/g)) hits.push(m[0]);
      return hits;
    },
  },
  {
    id: "transition-all",
    test(line) {
      const hits = [];
      if (/transition\s*:\s*all\b/.test(line) || /transition-property\s*:\s*all\b/.test(line)) hits.push("transition: all");
      if (/(?<![\w-])transition-all(?![\w-])/.test(line)) hits.push("transition-all");
      return hits;
    },
  },
  {
    id: "shadow",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/(?<![\w-])(box-shadow|text-shadow|drop-shadow|boxShadow|textShadow)\s*[:(]\s*([^;}\n]*)/g)) {
        const v = m[2].trim().replace(/[;,"'`]+$/, "");
        if (!/^(?:var\(--shadow-float\)|none)$/.test(v)) hits.push(`${m[1]}: ${v}`.slice(0, 60));
      }
      for (const m of line.matchAll(/(?<![\w-])(?:[a-z-]+:)*(?:drop-)?shadow-(?:xs|sm|md|lg|xl|2xl|inner|\[[^\]]+\])(?![\w-])/g)) hits.push(m[0]);
      return hits;
    },
  },
  {
    id: "blur-glass",
    test(line) {
      const hits = [];
      if (/backdrop-filter|backdropFilter|backdrop-blur/.test(line)) hits.push("backdrop-filter");
      if (/(?<![\w-])filter\s*:[^;}]*blur\(/.test(line)) hits.push("filter: blur()");
      if (/(?<![\w-])(?:[a-z-]+:)*blur-(?:xs|sm|md|lg|xl|2xl|3xl|\[[^\]]+\])(?![\w-])/.test(line)) hits.push("blur class");
      return hits;
    },
  },
  {
    id: "gradient",
    test(line, ctx) {
      if (ctx.plot) return [];
      const hits = [];
      for (const m of line.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/g)) hits.push(m[0]);
      if (/(?<![\w-])bg-(?:gradient-to-|linear-|radial-|conic-)/.test(line)) hits.push("bg-gradient class");
      return hits;
    },
  },
  {
    id: "heavy-weight",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/(?:font-weight|fontWeight)\s*:\s*["']?(?:([7-9]\d\d)|(bold|bolder))\b/g)) hits.push(m[0]);
      for (const m of line.matchAll(/(?<![\w-])font\s*:\s*(?:(?:italic|oblique|normal)\s+)?(?:[7-9]00|bold)\b/g)) hits.push(m[0]);
      if (/(?<![\w-])(?:[a-z-]+:)*font-(?:bold|extrabold|black)(?![\w-])/.test(line)) hits.push("font-bold class");
      return hits;
    },
  },
  {
    id: "uppercase",
    test(line) {
      const hits = [];
      if (/text-transform\s*:\s*uppercase/.test(line) || /textTransform\s*:\s*["']uppercase/.test(line)) hits.push("text-transform: uppercase");
      if (/(?<=["'`\s])uppercase(?=["'`\s])/.test(line) && /class/i.test(line)) hits.push("uppercase class");
      return hits;
    },
  },
  {
    id: "raw-z",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/z-index\s*:\s*(-?\d+)/g)) hits.push(m[0]);
      for (const m of line.matchAll(/\bzIndex\s*:\s*(-?\d+)/g)) hits.push(m[0]);
      for (const m of line.matchAll(/(?<![\w-])(?:[a-z-]+:)*-?z-(?:\[-?\d+\]|\d+)(?![\w-])/g)) hits.push(m[0]);
      return hits;
    },
  },
  {
    id: "small-text",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/font-size\s*:\s*(\d*\.?\d+)(px|rem|em)\b/g)) if (px(parseFloat(m[1]), m[2]) < 12) hits.push(m[0]);
      for (const m of line.matchAll(/(?<![\w-])font\s*:[^;]*?(\d*\.?\d+)(px|rem)\s*\//g)) if (px(parseFloat(m[1]), m[2]) < 12) hits.push(m[0].slice(0, 40));
      for (const m of line.matchAll(/\bfontSize\s*:\s*(\d+)\b(?!\s*[*+/-])/g)) if (parseFloat(m[1]) < 12) hits.push(m[0]);
      for (const m of line.matchAll(/(?<![\w-])text-\[(\d*\.?\d+)(px|rem)\]/g)) if (px(parseFloat(m[1]), m[2]) < 12) hits.push(m[0]);
      return hits;
    },
  },
  {
    id: "side-stripe",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/border-(?:left|right|inline-start|inline-end)(?:-width)?\s*:\s*(\d*\.?\d+)px/g)) if (parseFloat(m[1]) > 1) hits.push(m[0]);
      for (const m of line.matchAll(/(?<![\w-])(?:[a-z-]+:)*border-(?:l|r|s|e)-(?:[2-9]|\d{2,}|\[[^\]]+\])(?![\w-])/g)) hits.push(m[0]);
      return hits;
    },
  },
  {
    id: "banned-icons",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/["'`](lucide-react|lucide-static|@heroicons\/[\w-]+|react-icons(?:\/[\w-]+)?|@iconify\/[\w-]+|@iconify-icons\/[\w-]+|iconify-icon)["'`/]/g)) hits.push(m[1]);
      if (/@struq\/icons[^"'`\s)]*tokens(?:-neutral)?\.css/.test(line)) hits.push("@struq/icons tokens css");
      return hits;
    },
  },
  {
    // D-227: the glyph family has no sparkles, wand, robot or zap; they read as AI decoration (anti-patterns.md).
    // It reads icon identifiers only (import specifiers, JSX component names, an icon or glyph prop value, a glyph name
    // string next to the word glyph or icon). A word inside a string or JSX text is content, never an icon: the Dutch
    // product "Wandklok" and a shop that sells "Robot stofzuigers" pass.
    id: "banned-glyph",
    test(line, ctx) {
      const hits = [];
      const NAME = "(?:Sparkles?|Wand\\w*|Magic\\w*|Robot|Bot|Zap)";
      const banned = new RegExp(`^${NAME}$`);
      let specifiers = null;
      if (ctx.inImport) {
        const end = line.indexOf("}");
        specifiers = end >= 0 ? line.slice(0, end) : line;
        if (end >= 0) ctx.inImport = false;
      } else {
        const m = line.match(/^\s*import\s+(?:type\s+)?(?:\w+\s*,\s*)?\{([^}]*)(\})?/);
        if (m) {
          specifiers = m[1];
          if (!m[2]) ctx.inImport = true;
        }
        const d = line.match(new RegExp(`^\\s*import\\s+(${NAME})\\b`));
        if (d) hits.push(d[1]);
      }
      if (specifiers !== null) {
        for (const part of specifiers.split(",")) for (const n of part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)) if (banned.test(n.trim())) hits.push(n.trim());
      }
      for (const m of line.matchAll(new RegExp(`<\\/?(${NAME})(?=[\\s/>.])`, "g"))) hits.push(m[1]);
      for (const m of line.matchAll(new RegExp(`\\b(?:icon|glyph|leading|trailing|component)\\w*\\s*[:=]\\s*\\{?\\s*(${NAME})(?![\\w"'\`-])`, "gi"))) if (banned.test(m[1])) hits.push(m[1]);
      if (/\b(?:glyph|icon)/i.test(line)) for (const m of line.matchAll(/["'`](sparkles?|wand|magic|robot|bot|zap)["'`]/g)) hits.push(m[1]);
      return hits;
    },
  },
  {
    // D-243 (an owner ruling): an icon never sits on a filled tile. A class list that names a glyph or icon wrapper
    // together with a surface class paints a square behind the icon.
    id: "icon-tile",
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/className=\{?["'`]([^"'`]*)["'`]/g)) {
        const cls = m[1].split(/\s+/);
        if (cls.some((c) => /(glyph|icon)/.test(c)) && cls.some((c) => /^s-(0|1|2|3|float)$/.test(c))) hits.push(m[1]);
      }
      return hits;
    },
  },
  {
    // D-211, D-227: only the kit's glyphs.tsx imports @struq/icons; every other file asks the registry for a glyph name.
    id: "direct-icons",
    files: (f) => !/(^|[\\/])glyphs\.tsx$/.test(f),
    test(line) {
      const hits = [];
      for (const m of line.matchAll(/["'`](@struq\/icons(?:\/[^"'`]*)?)["'`]/g)) if (!/\.css$/.test(m[1])) hits.push(m[1]);
      return hits;
    },
  },
];

/** title= on an intrinsic (lowercase) JSX or HTML element. A component prop named title is not an attribute. */
function titleAttrHits(lines, i) {
  const line = lines[i];
  if (!/(?<![\w-])title\s*=\s*[{"'`]/.test(line)) return [];
  for (let k = i; k >= Math.max(0, i - 14); k--) {
    const open = lines[k].match(/<([A-Za-z][\w.-]*)(?=[\s>/]|$)/g);
    if (!open) continue;
    const tag = open[open.length - 1].slice(1);
    // The tag opened last on or before this line owns the attribute, unless it closed before reaching it.
    const tail = k === i ? lines[k].slice(0, lines[k].search(/(?<![\w-])title\s*=/)) : lines[k];
    const lastOpen = tail.lastIndexOf(`<${tag}`);
    if (lastOpen < 0) continue;
    if (/>\s*$/.test(tail.slice(lastOpen)) && k !== i) continue;
    return /^[a-z]/.test(tag) ? [`title= on <${tag}>`] : [];
  }
  return [];
}

/** CSS: an opacity declaration inside a rule whose selector mentions disabled. */
function cssOpacityDisabled(stripped) {
  const hits = [];
  const stack = [];
  let seg = 0;
  let line = 1;
  for (let i = 0; i < stripped.length; i++) {
    const c = stripped[i];
    if (c === "\n") line++;
    if (c === "{") {
      stack.push({ sel: stripped.slice(seg, i), line });
      seg = i + 1;
    } else if (c === "}") {
      stack.pop();
      seg = i + 1;
    } else if (c === ";") {
      const decl = stripped.slice(seg, i);
      if (/^\s*opacity\s*:/.test(decl) && stack.some((s) => /disabled/.test(s.sel))) hits.push({ line, text: decl.trim() });
      seg = i + 1;
    }
  }
  return hits;
}

// ---------------------------------------------------------------------------------------------------------------------
// Scan
// ---------------------------------------------------------------------------------------------------------------------

const files = [];
for (const t of targets) walk(resolve(t), files);
const unique = [...new Set(files)].sort();
const cwd = process.cwd();
const rel = (f) => relative(cwd, f).split(sep).join("/");

const findings = [];
const allows = [];
const selfName = basename(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

for (const file of unique) {
  const ext = extname(file);
  const raw = readFileSync(file, "utf8");
  const rawLines = raw.split(/\r?\n/);
  const name = rel(file);

  // Allow comments, on the raw text.
  const allowAt = new Map(); // line index -> [{rule, reason}]
  let plot = false;
  rawLines.forEach((l, i) => {
    const m = l.match(/canon-allow:\s*([a-z-]+)(.*)$/);
    if (!m) return;
    const reason = m[2].replace(/(\*\/|-->|\*\)|\}\s*)\s*$/, "").trim();
    if (basename(file) === selfName && /<rule>/.test(l)) return;
    if (!reason) {
      findings.push({ file: name, line: i + 1, rule: "allow-reason", text: `canon-allow: ${m[1]} has no reason` });
      return;
    }
    if (!allowAt.has(i)) allowAt.set(i, []);
    allowAt.get(i).push({ rule: m[1], reason, line: i + 1 });
    if (m[1] === "plot") plot = true;
  });
  const waived = (rule, i) => {
    for (const k of [i, i - 1]) {
      for (const a of allowAt.get(k) ?? []) {
        if (a.rule === rule || (rule === "gradient" && a.rule === "plot")) {
          if (!allows.some((x) => x.file === name && x.line === a.line && x.rule === a.rule)) allows.push({ file: name, line: a.line, rule: a.rule, reason: a.reason });
          return true;
        }
      }
    }
    return false;
  };
  const push = (rule, i, text) => {
    if (waived(rule, i)) return;
    findings.push({ file: name, line: i + 1, rule, text: String(text).trim().slice(0, 100) });
  };

  // no-dashes: every text file, every character.
  rawLines.forEach((l, i) => {
    if (DASHES.test(l)) push("no-dashes", i, l);
  });

  if (!CODE_EXT.has(ext) || basename(file) === selfName) {
    if (plot) allows.push(...[]);
    continue;
  }

  const stripped = stripComments(raw, ext);
  const lines = stripped.split(/\r?\n/);
  const ctx = { ext, plot };
  for (const rule of LINE_RULES) {
    if (rule.files && !rule.files(name)) continue;
    lines.forEach((l, i) => {
      for (const hit of rule.test(l, ctx)) push(rule.id, i, `${hit}   ${rawLines[i]}`);
    });
  }
  if (ext === ".tsx" || ext === ".jsx" || ext === ".html") {
    lines.forEach((l, i) => {
      for (const hit of titleAttrHits(lines, i)) push("title-attr", i, hit);
    });
  }
  // D-261: a dismiss twin reads "Terug" when the confirm verb is itself annuleren. A JSX "Annuleren" in a file that also
  // names a domain cancel ("Bestelling annuleren") is the clash; dismissLabel() in kit/components/copy.ts picks the word.
  if (ext === ".tsx" || ext === ".jsx") {
    const domainCancel = /[A-Za-z\u00C0-\u017F]+\s+annuleren\b/.test(stripped);
    if (domainCancel) {
      lines.forEach((l, i) => {
        if (/>\s*Annuleren\s*</.test(l) || /\{\s*["\x27`]Annuleren["\x27`]\s*\}/.test(l)) push("dismiss-twin", i, rawLines[i]);
      });
    }
  }
  // D-217, D-267: a danger action is safe by default. In a file that names the `Action` type or `useActions`, an object literal with
  // `danger: true` and a `run` must also declare `heavy` (the takeover) or `safe` ("undo" or "hold"); with neither, the registry
  // opens the takeover with a default text and warns in development, so the check asks the author to say it. Only the literal's own top-level
  // keys count (a nested `safe:` hides nothing), and a `run` that delegates to `runAction(...)` is exempt. The kit's own `danger?: boolean` type line never matches.
  if (ext === ".ts" || ext === ".tsx" || ext === ".js" || ext === ".jsx") {
    if (/\b(Action|ActionResult|useActions)\b/.test(stripped)) {
      for (const h of unsafeDangerHits(stripped)) push("unsafe-danger", h, rawLines[h]);
    }
  }
  if (ext === ".css" || ext === ".scss") {
    for (const h of cssOpacityDisabled(stripped)) push("opacity-disabled", h.line - 1, h.text);
  } else {
    lines.forEach((l, i) => {
      if (/disabled/i.test(l) && /opacity/i.test(l)) push("opacity-disabled", i, rawLines[i]);
    });
  }
}

/**
 * The literal's own top-level properties, as a map from key to the text of its value (a method's whole text, a shorthand's own name).
 * Nested objects, arrays, calls and function bodies are skipped, so a `safe:` or `heavy` inside a nested part never counts as the
 * literal's own. `body` starts at the literal's opening brace.
 */
function ownProps(body) {
  const props = new Map();
  let depth = 0;
  let i = 0;
  let key = null;
  let valueFrom = -1;
  const close = (to) => {
    if (key !== null) props.set(key, body.slice(valueFrom, to));
    key = null;
  };
  const skipString = (q) => {
    for (i++; i < body.length && body[i] !== q; i++) if (body[i] === "\\") i++;
  };
  for (; i < body.length; i++) {
    const c = body[i];
    if (c === '"' || c === "'" || c === "`") { skipString(c); continue; }
    if ("({[".includes(c)) { depth++; continue; }
    if (")}]".includes(c)) {
      depth--;
      if (depth === 0) { close(i); break; }
      continue;
    }
    if (depth !== 1) continue;
    if (c === ",") { close(i); continue; }
    if (key === null && /[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][\w$]*/.exec(body.slice(i));
      let id = m[0];
      let j = i + id.length;
      // `async run()`, `get x()`: the word before the name is a modifier, not the key.
      const after = body.slice(j).match(/^\s*([A-Za-z_$][\w$]*)\s*(?=[(:,}])/);
      if ((id === "async" || id === "get" || id === "set") && after) { id = after[1]; j = j + after[0].length; }
      key = id;
      valueFrom = j;
      i = j - 1;
    }
  }
  return props;
}

/**
 * Line indexes of `danger: true` inside an action-like object literal (it has its own `run`) that declares neither `heavy` nor
 * `safe` as its own top-level keys. A nested `safe:` or `heavy` does not hide a hit. A `run` that hands over to `runAction(...)`
 * is not a hit: runAction routes a danger action through the takeover itself (a hand-written menu item that delegates).
 */
function unsafeDangerHits(text) {
  const out = [];
  const re = /\bdanger\s*:\s*true\b/g;
  let m;
  while ((m = re.exec(text))) {
    let depth = 0;
    let start = -1;
    for (let i = m.index; i >= 0; i--) {
      const c = text[i];
      if (c === "}") depth++;
      else if (c === "{") {
        if (depth === 0) { start = i; break; }
        depth--;
      }
    }
    if (start < 0) continue;
    const own = ownProps(text.slice(start));
    if (!own.has("run")) continue;
    if (own.has("heavy") || own.has("safe")) continue;
    if (/\brunAction\s*\(/.test(own.get("run"))) continue;
    out.push(text.slice(0, m.index).split("\n").length - 1);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Baseline ratchet
// ---------------------------------------------------------------------------------------------------------------------

const counts = {};
for (const f of findings) {
  counts[f.file] ??= {};
  counts[f.file][f.rule] = (counts[f.file][f.rule] ?? 0) + 1;
}

if (updateBaseline) {
  const path = baselinePath ?? "canon-baseline.json";
  writeFileSync(path, JSON.stringify(counts, null, 2) + "\n");
  console.log(`canon-check: baseline written to ${path} (${findings.length} findings in ${Object.keys(counts).length} files)`);
  process.exit(0);
}

let failing = findings;
if (baselinePath) {
  const base = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, "utf8")) : {};
  failing = findings.filter((f) => (counts[f.file][f.rule] ?? 0) > (base[f.file]?.[f.rule] ?? 0));
}

// ---------------------------------------------------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------------------------------------------------

if (asJson) {
  console.log(JSON.stringify({ scanned: unique.length, failing, allows, counts }, null, 2));
} else {
  for (const f of failing) console.log(`${f.file}:${f.line} ${f.rule}  ${f.text}`);
  if (allows.length) {
    console.log(`\nallow comments in use (${allows.length}), list them in the pull request:`);
    for (const a of allows) console.log(`  ${a.file}:${a.line} ${a.rule}  ${a.reason}`);
  }
  const byRule = {};
  for (const f of failing) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
  const summary = Object.entries(byRule).map(([r, n]) => `${r} ${n}`).join(", ");
  console.log(`\ncanon-check: ${unique.length} files scanned, ${failing.length} ${baselinePath ? "new " : ""}findings${summary ? ` (${summary})` : ""}`);
}
process.exit(failing.length ? 1 : 0);
