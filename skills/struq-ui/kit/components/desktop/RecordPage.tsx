// struq-ui kit: components/desktop/RecordPage.tsx
// Implements D-260 (a record opens as its own page from a list, the third depth after the row and the inspector): the page
// header holds a back button, the record's name and its status at the left, the sub-views as one centred segmented control in
// the middle and the one primary action with an overflow menu at the right; under it a strip of up to four facts (label over
// value) and a pager "3 van 47" with previous and next that keeps the list's order and filter; then the body in panels. j and k
// step through the list, Esc goes back to the list. It builds on D-234 (an object view leaves the header title to the object:
// the name sits in the header's title cell and is the page's one h1), D-101 (the header's slots fold, so the primary action
// becomes its icon when the header is tight), D-012 (one ink primary, at the far right), D-216 and D-124 (a disabled step says why),
// D-122 (the selected view is a ground and weight 500 with its width reserved), D-200 (bare letters are dead while a text field
// has focus) and D-079 (a layer leaving does not keep its keys).
// The inspector stays the preview (D-254, D-258): a record is where the user goes to work on one thing, not a replacement for it.

import { useIsPresent } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyEvent, type ReactNode } from "react";
import { isDev } from "../../env";
import { HeaderAction, HeaderSlot, useShell } from "../AppShell";
import { IconButton } from "../IconButton";
import { Menu, type MenuItems } from "../Menu";
import type { PanelAction } from "../Panel";
import { cx, useLocale } from "../util";
import { desktopCopy } from "./copy";

/** The most facts a record's strip holds (D-011: one glance, at most four). */
export const RECORD_FACTS = 4;

export type RecordFact = {
  id: string;
  /** One or two words, above the value. */
  label: string;
  value: ReactNode;
  /** Makes the fact a control: its value opens this menu, the same one the field's row in the inspector opens (a fact is said once, and
   *  the strip is where it is edited). Leave it out for a fact that only reads. */
  menu?: MenuItems;
  /** The menu's name when it is not the label: "Status wijzigen". */
  menuLabel?: string;
};

export type RecordTab = { id: string; label: string };

export type RecordPager = {
  /** Zero-based place in the list. */
  index: number;
  total: number;
  /** The list's name when the order is a filtered one: "Bezig". Shown as "3 van 47 in Bezig". */
  scope?: string;
  /** Steps to the previous and next record of the list. Leave one out at an end: that step shows disabled. */
  onPrev?(): void;
  onNext?(): void;
};

export type RecordPageProps = {
  /** The record's name. It is the page's h1, drawn in the header (D-234). */
  title: string;
  /** The record's status: a Mark. Beside the name in the header. */
  status?: ReactNode;
  /** Back to the list, with the words for it ("Terug naar Taken"). Esc does the same. */
  back: { label: string; run(): void };
  /** The sub-views, centred in the header. At most 3, one or two words each. */
  tabs?: readonly RecordTab[];
  tab?: string;
  onTab?(id: string): void;
  /** The one primary action, at the right of the header. */
  action?: PanelAction;
  /** The overflow menu at the far right: the record's own actions, the same list the row menu shows. */
  menu?: MenuItems;
  /** Up to four facts under the header. */
  facts?: readonly RecordFact[];
  /** The place in the list the record was opened from. */
  pager?: RecordPager;
  /** The body: panels. */
  children: ReactNode;
  className?: string;
};

const typing = (el: EventTarget | null): boolean => {
  const n = el as HTMLElement | null;
  if (!n?.tagName) return false;
  if (n.isContentEditable || n.tagName === "TEXTAREA" || n.tagName === "SELECT") return true;
  return n.tagName === "INPUT" && !["button", "checkbox", "radio", "range", "submit", "reset"].includes((n as HTMLInputElement).type);
};

/** A layer above the page (a menu, a dialog, a popover) owns the key: the page does not act under it. */
const layerOpen = (): boolean => !!document.querySelector('[role="menu"], [role="dialog"], [role="alertdialog"], [data-radix-popper-content-wrapper]');

function Tabs({ tabs, value, onChange, label }: { tabs: readonly RecordTab[]; value: string; onChange(id: string): void; label: string }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const move = (e: ReactKeyEvent, i: number) => {
    const last = tabs.length - 1;
    const to = e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(tabs[to].id);
    refs.current[to]?.focus();
  };
  return (
    <div className="segmented s-2 rp-tabs" role="tablist" aria-label={label}>
      {tabs.map((tb, i) => (
        <button
          key={tb.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`rp-tab-${tb.id}`}
          aria-controls={`rp-panel-${tb.id}`}
          aria-selected={tb.id === value}
          tabIndex={tb.id === value ? 0 : -1}
          className={cx("segment", "ctl", tb.id === value && "s-0")}
          data-label={tb.label}
          data-budget="label"
          data-tab={tb.id}
          onClick={() => onChange(tb.id)}
          onKeyDown={(e) => move(e, i)}
        >
          {tb.label}
        </button>
      ))}
    </div>
  );
}

export function RecordPage({ title, status, back, tabs, tab, onTab, action, menu, facts, pager, children, className }: RecordPageProps) {
  const t = desktopCopy[useLocale()];
  const shell = useShell();
  const present = useIsPresent();
  const setObjectView = shell?.setObjectView;
  // An object view: the header's title cell is ours, so the name is the page's one h1 (D-234).
  useLayoutEffect(() => {
    if (!present) return;
    setObjectView?.(true);
    return () => setObjectView?.(false);
  }, [setObjectView, present]);

  if (isDev) {
    if ((facts?.length ?? 0) > RECORD_FACTS) throw new Error(`RecordPage "${title}": ${facts?.length} facts exceeds ${RECORD_FACTS} (D-260)`);
    if ((tabs?.length ?? 0) > 3) throw new Error(`RecordPage "${title}": ${tabs?.length} sub-views exceeds 3 (D-260)`);
  }

  // j and k step, Esc goes back. Read through a ref so the listener binds once; dead while a field, a menu or a dialog has the key.
  const live = useRef({ back, pager });
  live.current = { back, pager };
  useEffect(() => {
    if (!present) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || layerOpen()) return;
      const { back: b, pager: p } = live.current;
      if (e.key === "Escape") {
        e.preventDefault();
        b.run();
      } else if (e.key === "j" || e.key === "J") {
        if (p?.onNext) {
          e.preventDefault();
          p.onNext();
        }
      } else if (e.key === "k" || e.key === "K") {
        if (p?.onPrev) {
          e.preventDefault();
          p.onPrev();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [present]);

  const current = tab ?? tabs?.[0]?.id;
  return (
    <>
      <HeaderSlot slot="title">
        <div className="rp-headline">
          <IconButton glyph="arrow-left" label={back.label} keys="escape" size="xl" onClick={back.run} />
          <h1 className="t-title rp-title" data-budget="title">{title}</h1>
          {status ? <span className="rp-status">{status}</span> : null}
        </div>
      </HeaderSlot>
      {tabs && tabs.length > 1 && current ? (
        <HeaderSlot slot="centre">
          <Tabs tabs={tabs} value={current} onChange={(id) => onTab?.(id)} label={t.recordTabs} />
        </HeaderSlot>
      ) : null}
      {action || menu ? (
        <HeaderSlot slot="actions">
          {action ? <HeaderAction action={{ kind: "primary", ...action }} /> : null}
          {menu ? <Menu title={t.recordMore} heading={title} items={menu} trigger={<IconButton glyph="more" label={t.recordMore} size="lg" />} /> : null}
        </HeaderSlot>
      ) : null}
      <div className={cx("rp", className)} data-record-page="">
        {facts?.length ? (
          <dl className="rp-facts" aria-label={t.recordFacts} data-facts="">
            {facts.map((f) => (
              <div className="rp-fact" key={f.id} data-fact={f.id}>
                <dt className="t-meta rp-fact-label">{f.label}</dt>
                <dd className="rp-fact-value">
                  {f.menu ? (
                    <Menu title={f.menuLabel ?? f.label} items={f.menu} align="start" trigger={<button type="button" className="ctl rp-fact-pick" aria-label={f.menuLabel ?? f.label}>{f.value}</button>} />
                  ) : (
                    f.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {pager ? (
          <div className="rp-pager" role="group" aria-label={t.recordPager}>
            <span className="t-meta t-num rp-pager-count" role="status">{t.pagerOf(pager.index + 1, pager.total, pager.scope)}</span>
            <IconButton glyph="chevron-left" label={t.recordPrev} keys="k" size="lg" disabledReason={pager.onPrev ? undefined : t.recordFirst} onClick={pager.onPrev} />
            <IconButton glyph="chevron-right" label={t.recordNext} keys="j" size="lg" disabledReason={pager.onNext ? undefined : t.recordLast} onClick={pager.onNext} />
          </div>
        ) : null}
        <div className="rp-body" role={tabs && tabs.length > 1 ? "tabpanel" : undefined} id={current ? `rp-panel-${current}` : undefined} aria-labelledby={tabs && tabs.length > 1 && current ? `rp-tab-${current}` : undefined}>
          {children}
        </div>
      </div>
    </>
  );
}
