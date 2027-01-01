---
name: struq
description: "Websites at the level of an Awwwards Site of the Day or an FWA of the Day, for coding agents: one strong idea, confident art direction, choreographed motion and real-time 3D that serves the concept, the bar set by studios like Active Theory, Lusion, Resn, Immersive Garden, Locomotive, Obys and Basement Studio. Composed from Struq's hardened blocks through the Struq MCP (preloaders, page transitions, headers, heroes, WebGL backgrounds, showpieces, sections and footers, each with real variants) plus recipes for glass, light, shaders and scroll choreography. struq_direction gives the palette, type pairing and photo pack as tokens, fonts and photos; struq_block hands over each block and its kit as files; struq_check returns the check against the AI tells. Use when designing, building, redesigning or auditing a marketing, studio, agency or portfolio site that must feel cinematic and custom instead of templated. Stack: Next.js App Router + Tailwind v4."
argument-hint: "[brief] | redesign <path> | audit <path-or-url>"
---

# Struq

<!-- section: The bar -->

This plugin works through the Struq MCP, which it connects for you (sign in once through `/mcp`). The catalogue is
`struq_blocks`, or [catalog.json](catalog.json) in this folder when you only need to read it; the craft that makes the
blocks feel high end is [references/craft.md](references/craft.md); real-time 3D, shaders and choreography are
[references/realtime.md](references/realtime.md); the tell list is [references/tells.md](references/tells.md). The full offline version, with the blocks, canon and scripts on disk, is
`npx @struq/skill`.

| Invocation | Mode |
|---|---|
| `/struq:struq <brief>` | **Build**: the checklist below, start to finish. |
| `/struq:struq redesign <path>` | Keep the brand, copy and components ([references/triage.md](references/triage.md)); swap in blocks where the page is weakest, then run the checklist from step 3. |
| `/struq:struq audit <path-or-url>` | Change nothing. Run `struq_check`'s detectors on the files, report every FAIL and WARN and the three fixes with the most visual payoff. Never a numeric score. |

For a dashboard or product UI keep the tokens, faces and tells; drop the preloader, Lenis and the pinned pieces.

<!-- section: Rules that never bend -->

## The four tools

| Need | Tool | What comes back |
|---|---|---|
| A direction | `struq_direction(brief)`, or with `palette` and `type` ids, or `light` | The palette and pairing, the token block as CSS, the font stylesheet URLs, the photo pack with every photo's alt, size and calm side, the icon set, and the reason in plain words. |
| What blocks exist | `struq_blocks(kind?, query?)` | Every admitted block with its variants. [catalog.json](catalog.json) is the same list at this plugin's release. |
| A block as files | `struq_block(slug, variant?)` | The block, every file it imports, the kit and its `blocks.css`, each with its target path; the packages to install, the props, a usage example and the one-time setup. |
| The tell check | `struq_check()` | The detectors and rules. Run them on your own files; Struq never reads your code. |

Put every file `struq_block` returns at its target under `components/struq/`, exactly as given, so the relative imports
hold. Follow its setup lines once per project. Put `struq_direction`'s token block in `app/globals.css` after the
`blocks.css` import and its font URLs in the layout. Note each tool call in `STRUQ-LOG.md`: the tool, what you asked
for, what you took.

## Build checklist

Copy this into `STRUQ.md` under the plan and tick each line as you finish it. Keep `STRUQ-LOG.md` from the first
step: append only, one entry per step with what you did and why.

```
## Build checklist
- [ ] 1 Project: Next.js App Router + Tailwind v4
- [ ] 2 Treatment and approval: the treatment and storyboard in STRUQ.md within the budgets; the one stop sent and answered
- [ ] 3 Canon: struq_direction's token block and fonts written
- [ ] 4 Images: only photos whose alt fits the client, placed with their alt and calm side
- [ ] 5 Scenes: frames and the centerpiece taken with struq_block, every other scene built as the storyboard says, composed in app/page.tsx with real copy
- [ ] 6 Build: the project's production build passes
- [ ] 7 Look: 390 and 1440 screenshots and one full scroll, fixes made (or "Verify: not seen, no browser")
- [ ] 8 Check: struq_check's detectors find no FAIL
```

**1 Project.** Work in the user's Next.js App Router project with Tailwind v4. In an empty folder, ask the user to
create one (create-next-app with TypeScript, Tailwind and the App Router) or create it with their approval. Your own
layout and stylesheet stay; merge the setup lines from `struq_block` into them.

**2 Treatment and the one stop.** Call `struq_direction` with the brief in the user's words; never invent a palette or
pairing while the canon has one that fits. Palette by the brief's mood, then its sector; a cool palette (blue, purple,
teal) only for a brand that is that colour, declared as `Cool hue: declared because <brand colour>`. The ground follows this client's world, never a house look:
dark only for a reason the brief gives (the night, a screen, a stage), and on a food, drink, hospitality or craft
brief no cream ground. The brand's own
colours and faces beat the canon: write them into the same token names. Pairing by temperament: Fraunces
(serif-editorial) warm and premium, Newsreader literate, Sora calm and architectural, Urbanist soft and current, Bodoni
Moda for fashion, Big Shoulders (condensed-poster) for a campaign at poster scale, Unbounded for a wide agency voice;
ask again with `palette` or `type` to change one. Then pick the language, cast the brief into its arc (The film,
below; swap at most one scene; a block the user names goes in first) and write the treatment at the top of STRUQ.md,
every line filled:

```
# STRUQ.md: <name>
Brief: <one line: what, for whom, where>
Idea: <one sentence the whole site is about>
Language: <weight | cut | curtain>
Motif: <line | frame | aperture | cut | word | field>: <what it is in this client's world and how it changes down the page>
Lexicon: <three to five words or numbers from the client's own world; every label, counter and caption uses these, never film or studio jargon the client does not own>
Palette: <id> (<mood>)
Ground: <light | dark> because <what in this client's world sits on this ground>
Type: <pairing id>: <display> + <body>
Images: pack <id> (or the client's photos, then pack <id>)
Centerpiece: <block>: <why this is this site's one moment>
Tone arc: <ground per scene, for example paper, paper, paper, ink, paper, field>
Storyboard:
1. Arrival   (frame)  <preloader of the language> | lands on: <what>
2. Opening   (loud)   <block:variant> | on screen: <...> | enters: <...> | hands over: <...>
3. <scene>   (quiet)  <block:variant or "own scene"> | on screen: <...> | enters: <...> | hands over: <...>
...
N. Close     (quiet)  <block or own scene> | echoes the opening: <how> | footer: <block>
Assumptions: <every drafted line and every fact left out>
Verify: <filled in at step 7>
```

Then **stop once**, in the user's language, and show the treatment, never a list of block slugs: idea, language,
motif and centerpiece in plain words; the storyboard as numbered lines, one sentence each of what the visitor sees;
palette, type and pack on one line; then "Akkoord? Heb je een logo, foto's of echte cijfers, stuur ze nu." (English:
"Approve? If you have a logo, photos or real numbers, send them now."). The build request is not the approval. Log
the reply word for word. Any yes builds the treatment; what they send replaces the matching pick; a veto changes only
what it names. Never ask twice. When no pack shows the client's product, add: "Ik heb geen foto's van je <product>:
stuur ze, dan komen ze in de hero."

**3 Canon.** Write `struq_direction`'s token block after the `blocks.css` import in `app/globals.css`, in place of any
earlier token block, and load every font URL it returns in the layout. Never drop a weight it asks for: each URL
carries the face's real range. It is the block Struq's lab judged every block in.

**4 Images.** Read the alts of the pack `struq_direction` returned and keep only the photos that fit the client. Save
the ones you use under `public/images/` (or allow the host in `images.remotePatterns`) and keep each photo's src, alt,
width, height and calm side together in `lib/struq-images.ts`, in the shape the blocks read (`StruqImage` in
`components/struq/kit/images.ts`). With no fitting pack, use no stock photos and let a background block carry the
hero. Set the title, description and `lang` in the layout.

**5 Scenes.** Take the language's frames and the centerpiece first with `struq_block(slug, variant)`, then each scene
as its storyboard line says; install the packages each names and read its props and usage. Fill every label, counter
and caption from the lexicon; wrap the tone arc's ink or field scenes in `scene-inverse` or `scene-field`. When
several blocks each bring `blocks.css`, keep one file with the kit base once and every block's marked sections. Own
scenes and glue use the kit (`Reveal`, `MediaFrame`, `SplitHeadline`) and the craft rules.

**6 to 8.** The production build passes (fix your code, never delete a block to get green). Look at the production
build at 390 and 1440 and scroll it once: the preloader lands on the hero, every frame fills, each pin engages and
releases without a jump, nothing overflows at 390, scrolling back reverses. Never claim you saw what you did not. Then
run `struq_check`'s detectors on your files until nothing fails.

<!-- section: The film -->

<!-- section: What makes it feel high end -->

<!-- section: When something goes wrong -->
