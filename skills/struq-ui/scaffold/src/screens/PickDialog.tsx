// A small dialog that asks for one choice out of a few: who gets the task, when it is due. It is a decision the action cannot
// make alone (a dialog is for a decision, D-210), so it opens from the action and closes on the pick. The options are plain
// buttons in one column, so the keyboard tabs through them and Enter picks; Esc closes.
import type { ReactNode } from "react";
import { Button, Dialog } from "@kit/components";

export type PickOption = { id: string; label: string; lead?: ReactNode; current?: boolean };

export function PickDialog({ open, title, options, onPick, onClose }: { open: boolean; title: string; options: readonly PickOption[]; onPick(id: string): void; onClose(): void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} title={title} size="sm">
      <div className="pick-list" role="group" aria-label={title}>
        {options.map((o) => (
          <Button
            key={o.id}
            variant="quiet"
            glyph={o.current ? "check" : undefined}
            className="pick-option"
            onClick={() => {
              onPick(o.id);
              onClose();
            }}
          >
            {o.lead}
            {o.label}
          </Button>
        ))}
      </div>
    </Dialog>
  );
}
