// struq-ui kit: components/CommandPalette.tsx
// Implements D-128 (a command palette on Cmd/Ctrl+K, fed by the nav registry; Esc peels one layer) and D-103 (places
// come from the registry, so the palette never has a list of its own). Radix Dialog gives focus, scroll lock and
// Escape; the combobox pattern gives the keyboard: ArrowUp and ArrowDown move the highlight, Enter runs, the input
// keeps focus. The surface enters at the surface duration with 8px of rise (D-074). Results announce through
// role="status". See references/shell-and-layout.md section 4 and states-and-components.md section 12.
// D-255: the palette also lists the active screen's registered actions (useActions) under their own group with their
// keys, and running one acts on the current selection, so Ctrl+K reaches every action. An action that needs a selection
// and has none, or is off for it, is left out rather than shown dead (D-216: the reason shows where the action is
// in reach, in the menus and the bulk bar).

import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { GlyphName } from "../meanings";
import { variants } from "../motion";
import { copy } from "./copy";
import { desktopCopy } from "./desktop/copy";
import { Icon } from "./Icon";
import { actionReason, appliesTo, KeyCaps, runAction, useActiveActions } from "./keys";
import type { Place } from "./nav";
import { cx, useLocale } from "./util";

export type PaletteItem = {
  id: string;
  label: string;
  icon: GlyphName;
  /** The group heading: "Plekken", "Acties". */
  group: string;
  keywords?: string[];
  /** Searchable words that never show: a palette row is the name and its shortcut, nothing else (D-248). */
  hint?: string;
  /** A combo from the key table, shown as keycaps. */
  keys?: string;
  run(): void;
};

/** A place is a palette item: the registry is the one list (D-103). */
export const placeItem = (place: Place, group: string, go: (to: string) => void): PaletteItem => ({
  id: `place-${place.id}`,
  label: place.label,
  icon: place.icon,
  group,
  keywords: place.keywords,
  hint: place.hint,
  run: () => go(place.to),
});

const score = (item: PaletteItem, q: string): number => {
  if (!q) return 1;
  const label = item.label.toLowerCase();
  if (label.startsWith(q)) return 3;
  if (label.includes(q)) return 2;
  return item.keywords?.some((k) => k.toLowerCase().includes(q)) || item.hint?.toLowerCase().includes(q) ? 1 : 0;
};

export function CommandPalette({ open, onOpenChange, items: given }: { open: boolean; onOpenChange(open: boolean): void; items: readonly PaletteItem[] }) {
  const locale = useLocale();
  const bound = useActiveActions();
  // Built when the palette opens, so "the selection" is the one the user left behind (D-255).
  const items = useMemo<readonly PaletteItem[]>(() => {
    if (!open) return given;
    const screen = desktopCopy[locale].groupScreen;
    const mine: PaletteItem[] = bound.flatMap((b) => {
      const targets = b.targets();
      if (!appliesTo(b.action, targets.length) || actionReason(b.action, targets, locale)) return [];
      return [{
        id: `action-${b.key}`,
        label: b.action.label,
        icon: b.action.glyph,
        group: b.group ?? screen,
        keys: b.action.keys ?? b.action.shownKeys,
        run: () => {
          runAction(b.action, b.targets());
        },
      }];
    });
    return [...given, ...mine];
  }, [open, given, bound, locale]);
  const t = copy[locale];
  const uid = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .map((item, i) => ({ item, i, s: score(item, q) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((r) => r.item);
  }, [items, query]);

  const groups = useMemo(() => {
    const out: Array<{ name: string; items: PaletteItem[] }> = [];
    for (const item of found) {
      const g = out.find((x) => x.name === item.group);
      if (g) g.items.push(item);
      else out.push({ name: item.group, items: [item] });
    }
    return out;
  }, [found]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, flat]);

  const run = (item: PaletteItem | undefined) => {
    if (!item) return;
    onOpenChange(false);
    // After the close, so focus has returned before the action moves it again.
    setTimeout(() => item.run(), 0);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (flat.length ? (a + 1) % flat.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (flat.length ? (a - 1 + flat.length) % flat.length : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, flat.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(flat[active]);
    }
  };

  const optionId = (item: PaletteItem) => `${uid}-${item.id}`;

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="palette-scrim" variants={variants.scrim} initial="hidden" animate="visible" exit="exit" />
            </D.Overlay>
            <D.Content asChild forceMount aria-describedby={undefined} onOpenAutoFocus={(e) => { e.preventDefault(); document.getElementById(`${uid}-input`)?.focus(); }}>
              <motion.div className="palette s-float" variants={variants.surface} initial="hidden" animate="visible" exit="exit">
                <D.Title className="sr-only">{t.paletteTitle}</D.Title>
                <div className="palette-search">
                  <Icon glyph="search" size="lg" />
                  <input
                    id={`${uid}-input`}
                    className="palette-input t-body"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls={`${uid}-list`}
                    aria-activedescendant={flat[active] ? optionId(flat[active]) : undefined}
                    aria-label={t.paletteTitle}
                    placeholder={t.palettePlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={onKey}
                  />
                </div>
                <div id={`${uid}-list`} ref={listRef} role="listbox" aria-label={t.paletteTitle} className="palette-list" data-scroll="palette">
                  {groups.map((g) => (
                    <div key={g.name} role="group" aria-label={g.name} className="palette-group">
                      <div className="palette-heading t-label" aria-hidden="true">{g.name}</div>
                      {g.items.map((item) => {
                        const on = flat[active] === item;
                        return (
                          <div
                            key={item.id}
                            id={optionId(item)}
                            role="option"
                            aria-selected={on}
                            className={cx("palette-option", "t-body")}
                            data-palette-item={item.id}
                            onMouseMove={() => setActive(flat.indexOf(item))}
                            onClick={() => run(item)}
                          >
                            <Icon glyph={item.icon} size="lg" />
                            <span className="palette-label">{item.label}</span>
                            {item.keys ? <KeyCaps combo={item.keys} /> : null}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  {flat.length === 0 ? <p className="palette-empty t-meta">{t.paletteEmpty}</p> : null}
                </div>
                <span role="status" className="sr-only">{t.paletteResults(flat.length)}</span>
              </motion.div>
            </D.Content>
          </D.Portal>
        ) : null}
      </AnimatePresence>
    </D.Root>
  );
}
