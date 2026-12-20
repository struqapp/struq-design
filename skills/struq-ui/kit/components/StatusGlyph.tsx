// struq-ui kit: components/StatusGlyph.tsx
// Implements D-204 (package glyphs for done, warning, error, info, blocked and offline; inline drawings for needs-you,
// waiting, working, paused, live and unknown), D-029 (a glyph in a solid tone, plus the word when there is room),
// D-014 (healthy is quiet), D-015 (unknown is a broken ring, never zero) and D-013 (screens read meanings from the
// registry). The interim shapes are exempt from "never override stroke width" because they are not from the package;
// they retire when the icon factory ports them (D-115).

import type { GlyphName, Meaning, Registry } from "../meanings";
import { useMeaning } from "./RegistryProvider";
import { Icon, type IconSizeName } from "./Icon";
import { iconSize } from "../generated/tokens";
import { Tooltip } from "./Tooltip";
import { useLocale } from "./util";

export type StatusGlyphProps = {
  glyph: GlyphName;
  size?: IconSizeName;
  /** Tone class through data-tone, so colour follows the meaning and never the screen. */
  tone?: Meaning["tone"];
};

/** One glyph in a fixed status slot, so a late swap never shifts a neighbour (D-092). */
export function StatusGlyph({ glyph, size = "md", tone }: StatusGlyphProps) {
  return (
    <span className="status-slot" data-tone={tone} style={{ inlineSize: iconSize[size], blockSize: iconSize[size] }}>
      <Icon glyph={glyph} size={size} />
    </span>
  );
}

export type MarkProps = {
  meaning: string;
  /** Show the word beside the glyph. When false the word moves into the tooltip and sr-only (D-029). */
  showWord?: boolean;
  /** Override the provider's registry for this one mark. Normally omitted (D-211). */
  registry?: Registry<Record<string, Meaning>>;
  size?: IconSizeName;
};

/**
 * Renders a registry meaning: glyph plus word when there is room, otherwise glyph plus tooltip plus sr-only. A quiet
 * meaning (healthy) renders only its sr-only word (D-014). Emits data-meaning, data-tone and data-slot for the proof
 * spec (D-013). The status slot is reserved, so nothing shifts (D-092). An alias ("delivered" for done) renders the glyph,
 * tone and slot of its target with its own word and sr text, and names the target in data-alias (see AliasMeaning).
 */
export function Mark({ meaning, showWord = true, registry, size = "md" }: MarkProps) {
  const locale = useLocale();
  const inherited = useMeaning(meaning);
  const m = registry ? registry.get(meaning) : inherited;
  const word = m.word[locale];
  if (m.quiet) {
    return (
      <span className="mark" data-meaning={meaning} data-alias={m.aliasOf} data-tone={m.tone} data-slot={m.slot} data-quiet="">
        <span className="status-slot" aria-hidden="true" style={{ inlineSize: iconSize[size], blockSize: iconSize[size] }} />
        <span className="sr-only">{m.sr[locale]}</span>
      </span>
    );
  }
  const body = (
    <span className="mark" data-meaning={meaning} data-alias={m.aliasOf} data-tone={m.tone} data-slot={m.slot} data-glyph={m.glyph}>
      <StatusGlyph glyph={m.glyph} size={size} tone={m.tone} />
      {showWord ? <span className="mark-word">{word}</span> : <span className="sr-only">{m.sr[locale]}</span>}
    </span>
  );
  return showWord ? body : <Tooltip content={m.sr[locale]}>{body}</Tooltip>;
}
