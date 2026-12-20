# Changelog

## Unreleased

A second skill ships beside the Struq skill: the Struq UI skill, for app and dashboard screens.

- `skills/struq-ui/`: calm, consistent app UI on the web, the desktop, React Native, SwiftUI and Compose. Exact
  tokens, motion and copy rules, a starter kit of React components, a scaffold that runs on day one, the sign-in
  screens and the reveal into the dashboard, and `canon-check.mjs` plus a Playwright proof as gates.
- It is its own npm package, `@struq/ui`, built from `packages/ui/`: `npx @struq/ui@latest` installs it into the
  same tools as the Struq skill, and `remove` takes it out again. `@struq/skill` is unchanged and ships only
  `skills/struq`.
- `examples/struq-ui-gallery/` is the kit's own gallery, every screen in both themes. It is not shipped.

## 0.6.0 (2026-11-26)

The skill shows instead of tells: finished reference builds to copy, and every site ships complete. Blocks and canon come from Struq main d0df7a45.

- `examples/`: three reference builds on one skeleton (`lib/site.ts`, one page of scenes, one signature, one close).
  Halden for shops, Van Rijn for trades (no 3D: a roof drawn in section), Oostwerk for agencies (a canal at night
  fills the first screen). A build reads the nearest one first.
- Every site ships finished: `blocks.mjs finish` writes the favicon, app icons, link previews, metadata, JSON-LD,
  sitemap, robots, manifest, llms.txt and a styled not-found page; `references/identity.md` is the method for a real
  logo; `init` installs Struq Icons; the footers carry a small, removable "Made with Struq" line.
- The first screen is a hard default: the signature full screen and moving within a second, with a preloader, a
  transition and a menu curtain in one motion language.
- 3D is a choice, never a default; the one stop names the signature's medium and offers the version without.
- Kit: `World`, `BeatCamera`, `Framed`, `useBeats` for one world behind the page; `Pendant`, `LeverMachine`, `Vessel`;
  `kit/drawn` `RoofSection`; `Close` shape `order` as a finished ending; 44px doors and menus.
- Checks: look fails type over the 3D object and phone doors under 44px, warns on sparse stops and small phone text;
  check fails a site without its finishing files and a selling site with no way to buy.
- The phone is half the build; the art-direction review names every flat stretch.

## 0.5.5 (2026-11-18)

The centrepiece lands and the run ends at RESULT: PASS. Blocks and canon come from Struq main d6e1e9eb.

- A centrepiece that fails the check is fixed or swapped, never removed, and a run is not done until `check.mjs` prints
  RESULT: PASS.
- `image-to-fullbleed`: the words part to the margins and stay in the frame, in the ink the photo takes, over a veil
  that settles before the edge reaches them. The closing line rises out of a mask.
- `project-stack`: each card deepens its veil only as far as its photo needs, so the labels read on pale photos.
- `look.mjs` judges text a script is fading in at the colours it settles to, lets a scripted zoom pass the screen
  edges, and no longer takes a hairline seam as the ground behind a word.
- `blocks.mjs arc` writes the temperament on `<body>`, and logging a step ticks its checklist line.

## 0.5.4 (2026-11-15)

The middle of the page comes from designed scenes. Blocks and canon come from Struq main f65e9208.

- Eight middle scenes in `kit/middle`, three variants each: `ServicesList`, `ProcessStrip`, `PlaceHours`, `WorkIndex`,
  `GalleryRun`, `ProductRow`, `Programme` and `SubjectPlate`. Each fills only what the brief gives; an empty slot
  changes the layout and never shows a placeholder, and there is no slot for a price, an hour or a date you would
  have to guess.
- SKILL.md sends agents to the scenes for the middle of the page, and `blocks.mjs add <scene>` prints the import and
  the variants, so the scene is used, not rewritten.
- Two new motion primitives, `FollowFrame` and `Track`.
- Every block and the quiet kit follow the site's temperament; `Statement` shows in full ink with reduced motion.
- The README shows the same brief built with and without the skill.

## 0.5.3 (2026-11-15)

Proven against the same model building the same brief without the skill: eight one-line briefs, both on Haiku, and
every site built with the skill was clearly better. Blocks and canon come from Struq main f98bd198.

### Direction
- The hand is smaller, so the deal is the variety: two languages, one light and one dark palette, two type pairings,
  three openings, one centerpiece and three lenses the idea starts from.
- An own scene can be the centerpiece when the dealt one does not fit the brief.
- Every site sets a temperament on `<body>` (crisp, weighted or slow), and each language has a default.

### Parts
- Motion primitives in `kit/motion`: RevealText, Rise, MaskWipe, ImageCurtain, HoverLink, Pressable and ScrubLine,
  timed by the temperament, with reduced motion and descender-safe masks built in. Close in three shapes.
- Subject pieces in `kit/subject`: Document, AppScreen, Ticket, PatternPaper (with notes that never overprint) and
  SectionDrawing.
- Middle scenes in `kit/middle`: ServicesList, ProcessStrip and PlaceHours, three variants each, with fallbacks so a
  thin brief never shows an empty slot or an invented fact.
- WebGL heroes and backgrounds never go black on resize.

### Checks
- The approval gate reads every approval entry: a "Reply: pending" line logged before the stop no longer hides the
  client's answer.
- An invitation needs a door, a stand-in name fails unless the brief gives the name, and every art-direction ask is
  answered Built or Refused; a Built answer that says a quoted text was removed is checked against the site.
- Motion written outside the kit is flagged, and an own header passes without a wordmark.

## 0.5.2 (2026-11-14)

The README is rebuilt as a landing page in the struq.app look. Nothing in the skill's behaviour changes.

- The README shows the launch film, a storyboard of one build, the showcase sites built with the skill, an English
  blocks reel, three canon directions, the MCP and its seven tools, and Struq Icons, each in light and dark.
- On npm the README art loads from jsDelivr, pinned to this version's tag.
- The repository gained community files, issue forms and a pull request template.

## 0.5.1 (2026-11-12)

Struq moved to struq.app; the MCP is at https://struq.app/api/mcp. Old struq.nl links redirect.

- If you connected the Struq MCP before, sign in once more: the plugin and every install snippet now point at
  `https://struq.app/api/mcp`, and the old connection does not carry over.
- `images.mjs` reads the packs from struq.app and falls back to struq.nl when struq.app gives a network error or a
  non-2xx answer, so it works on either side of the move. Its output and `lib/struq-images.ts` keep their shape; the
  credit links to struq.app/photos.
- `check.mjs` flags hotlinked images on either domain and accepts a credit to struq.app/photos.
- Every link to the website (README, plugin manifests, package metadata, the installer, the icons reference) points
  at struq.app.

## 0.5.0 (2026-11-12)

The film grammar. The skill plans a site as one film before it installs a block: one motion language, one idea, one
motif, a storyboard of scenes, and the handovers between them. Blocks and canon come from Struq main 95e54a2.

### Plan
- `STRUQ.md` carries a treatment: the motion language (weight, cut or curtain), the idea as a point of view, the
  client's trade words as its lexicon, the motif and the storyboard. `references/film.md` holds one worked treatment
  per language, with no block picks to copy.
- `blocks.mjs arc <language>` prints the storyboard skeleton for a language; `blocks.mjs list` prints each block's
  film role, energy and pins.

### Gate
- `canon.mjs` and `blocks.mjs add` wait until the plan passes and your reply is logged. They refuse a frame from
  another language, a block the storyboard does not name, and a page transition on a one-route site.

### Blocks
- The film fields on every admitted block (role, home, motif, energy, pins, `clockProp`). Every clock is off until a
  prop turns it on; the gate preloader and page transition default to a hairline ring, and the gate family hands the
  curtain to the hero behind it.
- Composed quiet scenes in the kit (`Statement`, `PhotoText`, `Rows`, `Close`), each marked with `data-scene`; `add`
  points quiet slots at them.
- Line and character masks keep descenders: 0.3em above and 0.35em below.

### Check
- The film check runs on the plan (`check.mjs --plan`) and on the built page: live clocks, pinned screens, loud scenes
  side by side, full-bleed reveals and foreign metaphors.
- A heading of your own that clips its descenders fails.

### Images
- Sector words match their compounds, everyday words no longer pick a sector pack, and a sector pack keeps its photos.

### Plugin
- The plugin's SKILL.md and catalogue follow the treatment and the film section.

## 0.4.3 (2026-11-12)

The skill itself is unchanged; this release carries the new README to npm.

### Docs
- The README is rebuilt around what the skill shows: an animated banner, the three with-and-without pairs with a
  plain-words reveal under each, the blocks as a moving catalogue, and the reference material in collapsed sections.
  Every image comes in a light and a dark version and loads from jsDelivr, because npm cannot show an SVG served
  from raw.githubusercontent.com.
- The blind-review counts are gone from the README for good.

## 0.4.2 (2026-11-10)

Two bugs from the first Haiku build on 0.4.1, both past a passing check.

### Images
- `images.mjs` no longer keeps a photo another pack left behind. A file is kept only when the last run downloaded it
  from the same source; slot files the new run did not write are removed. Before, switching packs left old photos
  under the new pack's alts and captions.
- `struq-pack.json` records each file's size.

### Check
- `check.mjs` fails on a photo whose size differs from the one `images.mjs` recorded.
- New tell: notes to the client on the page ("volgen zodra de studio ze aanlevert", "coming soon", "[telefoon]").
  Leave the missing fact out and list it under Assumptions. In `references/tells.md` too.

## 0.4.1 (2026-11-08)

### Blocks
- Refreshed from Struq main: page-transition-stack, menu-curtain and footer-reveal list `lenis` among their packages (they reach it through the kit's SmoothScroll), and a corrected comment in `kit/HeroCanvas.tsx`.

### Plugin
- `plugin/`: a lean Claude plugin for the plugin directory, Markdown and JSON only plus one PNG icon. It connects the Struq MCP (`https://struq.nl/api/mcp`, OAuth) and carries an MCP-first SKILL.md, the block catalogue as JSON and the references, with every script step rewritten to a tool call. Not in the npm package.
- `scripts/build-plugin.mjs` builds it from the full skill and `scripts/plugin/`; `release-blocks.mjs` runs it at every release, and `--check` reports drift.
- `test/plugin.test.mjs` fails on a file type the directory refuses, a `#!` first line, a package manager file, text that is not clean UTF-8, a manifest field off the allowlist, credentials in `.mcp.json`, or a stale `plugin/`.
- The root `plugin.json` drops `displayName`, `documentationUrl` and `supportUrl`, which the directory reported as unrecognised.

## 0.4.0 (2026-11-08)

The skill is rebuilt around Struq's admitted block catalogue. The agent sets the direction and the order and writes the copy; the blocks carry the motion.

### Blocks
- `skills/struq/blocks/`: the 44 admitted blocks from Struq staging 3680053 (4 preloaders, 3 page transitions, 2 headers, 5 heroes, 3 WebGL backgrounds, 9 showpieces, 1 scene transition, 15 sections, 2 footers), each with the files it imports and its three variants, plus the kit. Candidates (the two cursors, before-after) stay out.
- `blocks/CATALOG.md` and `catalog.json`: slug, kind, title, what it does, variants, packages, exports and files, generated.
- `scripts/release-blocks.mjs` (repo only, not shipped): copies the admitted set, the kit and the canon from a Struq git ref at release. A copy, never an import.
- `blocks.mjs list | init | add <slug>` replaces `recipes.mjs`: a block lands in `components/struq/` with everything it imports, in Struq's layout, and its packages are installed. `init` leaves the WebGL hero layer out until a block needs three.
- The nine 0.3 toonstuk files and the 0.3 recipe components are gone: all nine showpieces were admitted as blocks, and every recipe component lives on in the kit.

### Direction
- `canon.mjs` works offline from `canon/canon.json` (33 palettes with the sixteen values nudged on 2026-11-08, 10 pairings, each face's real weight range) and writes the token block Struq's lab and `struq_richting` give: the surface ladder held on the ground's hue, oklab mixes, `--photo-ground`, the field and inverse roles, the accent's ink by contrast, the pairing's display weight and faces. `app/fonts.ts` carries the lab's own Google Fonts requests. A test holds the output to the lab's, value for value.
- The design systems, arcs and niche packets are gone; the order of a studio site is taught in SKILL.md.

### Instructions
- SKILL.md is rewritten lean: the four MCP tools (`struq_richting`, `struq_blokken`, `struq_blok`, `struq_controle`) beside their offline equivalents, an eight-step checklist, the order of a studio site with the blocks for each slot, how to pick blocks and variants, and the lessons that make the blocks feel high end.
- `references/craft.md` (clip from numbers, whole pixels, decode before show, scroll-tied and reversing, the `.sq-js` gate with its 3 s fallback, the measured calm side under a light veil, light display weights, real faces measured) and `references/tells.md` (the combined tell list) replace 35 references.
- Struq Icons is the default; Phosphor light is the one fallback.

### Check
- `check.mjs` checks what a page owes its blocks: the `sq-js` gate and `data-blocks` scope in the layout, at least one block, a hero with its photo, a header, a footer, one contrast scene, and a heavy display weight only at a poster pairing. Tells scan your own files, not the admitted blocks; glow joins the list. The build line checks are gone.

## 0.3.0 (2026-11-06)

The skill is rebuilt around one critical path a small model can follow: a Build checklist ticked in STRUQ.md, tested components instead of hand-written plumbing, and scripts that check the result.

### The critical path
- One Build checklist in SKILL.md, ticked in STRUQ.md; `check.mjs` fails while a line is open.
- Exactly one stop for approval, with the materials request ("Akkoord? Heb je een logo, foto's of echte cijfers, stuur ze nu."). The build request is not the approval: the user's reply is logged word for word as `Step 2 Approval` with a `Reply:` line, and `check.mjs` fails without it.
- Every site keeps STRUQ-LOG.md (append only), written by the agent with `log.mjs` and by the scripts themselves.

### Struq's canon and the beeldbank
- `canon.mjs`: Struq's palettes, pairings and design systems written into the project (OKLCH tokens, Google and Fontshare fonts), with Struq's overrides (no Inter, free stand-ins for commercial faces).
- `images.mjs`: a beeldbank pack downloaded and verified, graded fallback plates when struq.nl is unreachable, so no frame is ever empty.
- `packs.mjs`: the pack rule Struq's MCP uses. A sector word picks its pack (whole words), a product launch without one gets `vitrine` with the hero scene carrying the product, vehicle words never pull a brief to freight (`transit` is logistics only), anything else gets `halide`.
- `images.mjs --brief`: picks the pack by that rule and leaves out the photos whose alt names a subject the client does not do (a fish restaurant gets no flour and dough from `proof`), best fits first. Captions are written from the alts.
- `STRUQ_API_BASE` points the scripts at staging for tests; users never set it.

### Recipes
- Lenis on the GSAP ticker, SplitText hero, Reveal, MediaFrame (curtain reveal and parallax), HorizontalGallery and PinnedZoom showpieces, MagneticButton, Cursor.
- HeroCanvas with three scenes (contours, ripple, dots) at the ambient-backdrop bar: quiet zones behind `[data-quiet]` copy, pointer presence, a slow clock, a DPR cap and pixel budget, a still frame on phones and under reduced motion. Contours runs two passes and drifts at Vapor's pace.
- The cursor stays hidden until a real pointer travels, rests out of sight when the pointer rests, and never shows on touch or under reduced motion.

### Showpieces (toonstuk)
- Eight award-tier showpieces in `cinematic/showpieces/`, named by stable slug: image-to-fullbleed, panel-wipe, scrub-connector, project-stack, manifesto-scrub, fill-rows, wordmark-finale and pixel-resolve. Each pins and scrubs on the one clock, holds on its key frames, and has a composed still for phones and reduced motion.
- SKILL.md picks one lead showpiece and at most one supporting move by the kind of client, honours a showpiece the user names, and closes every site with the wordmark finale. The direction rules: two or three full-strength canon colours, display type at 12 to 20vw, one italic accent, full-bleed photography, one idea per screen, scale, mask and clip transitions.
- The cursor becomes a round accent label ("Bekijk") over anything marked `data-cursor`.
- images.mjs reads Dutch compounds in the alt (meelsporen, broodkorst) when it leaves out off-subject photos.

### The opener and the contrast scene
- toonstuk-hero-opener: the first screen is the beeldbank photo edge to edge (the ripple layer in it, a flat scrim), with the display line at 16 to 19vw across it or as a split wordmark, one short lead and a large rectangular CTA. On scroll it pins, scales down and darkens while the next section slides over it.
- Every site has one contrast scene, at most two: scene-inverse or scene-field remaps the tokens inside a section. canon.mjs writes the palette's inverse and field roles, or swaps text and ground until the canon has them.
- check.mjs fails a hand-built hero line under 10vw, and a site with no contrast scene or more than two.

### Round two fixes
- canon.mjs resolves every staging pairing: a canon face Google lists under its family ("Big Shoulders Display" as "Big Shoulders") is found, and a pairing's italic accent face loads as the third face (italic only). fontVariables carries every face to the layout.
- No photos that pretend: when the brief's sector words point at no pack, images.mjs keeps only the photos whose alt names something the brief is about, writes imageFit, and the opener goes typographic over the WebGL scene when none fit. The approval stop asks for the client's photos. check.mjs fails off-topic photos.
- check.mjs fails a display heading in an overflow-hidden box and an image reference past the pack; media captions (figcaption, data-caption) may be small and tracked, section eyebrows still may not.
- The scrub connector sizes its words and bar with one clamp(), no breakpoint ladder and no px.
- A long display word in a narrow column beside a lifted image is flagged as clipped; manifesto chips load eagerly and must show a subject, not a texture.

### The MCP build line
- With the Struq MCP connected, SKILL.md runs an explicit build line: bouwplan, the one approval stop with the plan's needs, projectschil, motion, achtergrond, and one sectiespec per arc row before that row is written. log.mjs mcp records each call; check.mjs fails fewer sectiespec calls than arc rows, and an approval stop outside bouwplan to projectschil.
- A pack or photos from the plan that do not fit the brief go through the same photo rule: none ship off-topic.
- The dots and contours scenes have a visibility floor on dark grounds, so a photo-less opener still carries the screen.

### Rules and the check
- One combined tell list (Struq's tells 1.2.0, the slop audit, Roy's rules), with `check.mjs` as its executable form: eyebrows and uppercase labels, gradients, tinted fills, pills and live dots, mono, default faces, blue and purple, dashes, Struq's generic CTAs ("Neem contact op", "Meer informatie", "Aan de slag" and the rest) stat rows (20+, 51+, 99%) and more.
- The hero carries a pack photo; the WebGL field is atmosphere beside or behind the copy, held by the quiet zone; every page has a header wordmark (`data-wordmark`); the client's product is never modelled from primitives. `check.mjs` fails each.
- No eyebrows anywhere in the references; the niche packets are back from deck-design with Struq's overrides.
