// The two small pieces every inspector uses: a label and value row, and a value that opens a menu. Shared by the inspector of
// every list; a further list's inspector uses them too.
import type { ReactNode } from "react";
import { Icon, Menu, type MenuItem } from "@kit/components";
import { glyphOf, meanings, type MeaningId } from "../domain/registry";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rec-field">
      <span className="rec-field-label">{label}</span>
      <div className="rec-field-value">{children}</div>
    </div>
  );
}

/** The title of an inspector section: its registry glyph bare before the word, like a panel title (D-259). The word is the meaning's. */
export function SectionTitle({ id, meaning }: { id: string; meaning: MeaningId }) {
  return (
    <h4 id={id} className="t-heading rec-heading">
      <span className="panel-glyph" aria-hidden="true">
        <Icon glyph={glyphOf(meaning)} size="md" />
      </span>
      {meanings[meaning].word.nl}
    </h4>
  );
}

/** A value that opens a menu: quiet at rest, a ground on hover, so it reads as text first and a control second. */
export function Pick({ label, items, children }: { label: string; items: readonly MenuItem[]; children: ReactNode }) {
  return <Menu title={label} items={items} trigger={<button type="button" className="ctl rec-pick" aria-label={label}>{children}</button>} />;
}
