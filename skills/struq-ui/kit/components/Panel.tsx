// struq-ui kit: components/Panel.tsx
// Implements D-229 (box only what has bounds: frame="module", the default, is .s-1 on the canvas with card radius 12, the inset as
// padding, no hairline and no shadow; frame="section" has no box, its heading row sits 8 above the content straight on the canvas;
// never a box inside a box), D-210 and D-228 (the canvas is .s-0), D-011 (at glance depth a panel is header, key row of at most 4 figures, tabs at most 4, body, action bar
// of at most 2 actions; the header has at most 3 actions; the limits throw in development), D-012 (one ink primary,
// at the far right of its header or bar), D-102 (full width, one job, no card in a card; a container query decides
// the inner layout), D-122 (selected tab: ground, ink label at weight 500, width reserved), D-151 (a key row is one
// plain row, D-231), D-179 (the header status slot is not an action), D-140 (title at most 8 words, tab
// labels at most 2). The attributes data-panel, data-key-row, data-figure, data-tab, data-action and data-budget are
// what the proof spec reads. D-260 adds the header `link` ("Open Taken": a panel that summarises another screen opens it from its
// header, with a chevron; it is navigation, not an action, so it is not counted in the 3 header actions) and `summary` (up to
// three figures under a hairline, the panel is a summary of another screen and holds no body). See references/shell-and-layout.md
// section 3.

import { useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { iconSize, shell } from "../generated/tokens";
import { isDev } from "../env";
import type { GlyphName } from "../meanings";
import { Button, type ButtonVariant } from "./Button";
import { Figure, type FigureProps } from "./Figure";
import { Icon } from "./Icon";
import { ResultFace, type ResultFaceProps, type ResultKind } from "./ResultFace";
import { ReadState, Skeleton } from "./Skeleton";
import { useScrollFade } from "./scrollFade";
import { cx, wordCount } from "./util";

export const PANEL_LIMITS = shell.panelLimits;

export type PanelAction = {
  id: string;
  label: string;
  glyph: GlyphName;
  run(): void;
  kind?: ButtonVariant;
  disabledReason?: string;
  pending?: boolean;
  keys?: string;
};

/** `icon`: the metric's entity glyph from the registry, before its label (D-259). */
export type KeyFigure = FigureProps & { id: string; caption?: string; icon?: GlyphName };

export type PanelTab = { id: string; label: string };

/** The way into the screen a panel summarises: "Open Taken". Rendered at the far end of the header with a chevron. */
export type PanelLink = { label: string; run(): void };

export type PanelState = "ready" | "loading" | ResultKind;

export type PanelFrame = "module" | "section";

export type PanelProps = {
  id: string;
  /** "module" (default): a .s-1 card for an object with its own bounds. "section": no box, a heading and its content on the canvas (D-229). */
  frame?: PanelFrame;
  title: string;
  /**
   * The section's entity glyph from the registry (D-259): the same one the nav and the palette use for it. It sits bare before
   * the title in the title's own ink at the heading size, never on a tile (D-243). Every panel carries one; without it the
   * slot stays empty (the title does not move) and a warning shows in development.
   */
  glyph?: GlyphName;
  count?: number;
  /** One quiet phrase beside the title that every figure in the panel shares, such as the comparison basis ("vs vorige maand"). Said once here, never per cell (D-248). */
  meta?: string;
  /** The freshness control or another status slot. It does not count as an action (D-179). */
  status?: ReactNode;
  actions?: PanelAction[];
  /** The panel summarises another screen (D-260): a quiet "Open Taken" with a chevron at the far end of its header that navigates there. Not an action: it does not count in the header limit. */
  link?: PanelLink;
  /** A summary of another screen (D-260): a hairline under the header, then at most 3 figures. It has no body, so `children` is not used. Pair it with `link`. */
  summary?: boolean;
  figures?: KeyFigure[];
  /** A richer key row, such as a KpiBand. Replaces `figures`; it counts its own cells. */
  keyRow?: ReactNode;
  tabs?: PanelTab[];
  tab?: string;
  onTab?(id: string): void;
  bar?: PanelAction[];
  state?: PanelState;
  /** The twin shown while loading. Defaults to three bars. */
  skeleton?: ReactNode;
  /** Props of the ResultFace when state is a failure or empty. */
  result?: Omit<ResultFaceProps, "kind">;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

function guard(p: PanelProps) {
  const over = (what: string, n: number, max: number) => {
    if (n > max) throw new Error(`Panel "${p.id}": ${n} ${what} exceeds ${max} (D-011)`);
  };
  over("figures", p.figures?.length ?? 0, p.summary ? 3 : PANEL_LIMITS.figures);
  if (p.summary && p.children) throw new Error(`Panel "${p.id}": a summary holds figures and no body (D-260)`);
  over("tabs", p.tabs?.length ?? 0, PANEL_LIMITS.tabs);
  over("header actions", p.actions?.length ?? 0, PANEL_LIMITS.headerActions);
  over("bar actions", p.bar?.length ?? 0, PANEL_LIMITS.barActions);
  over("title words", wordCount(p.title), 8);
  p.tabs?.forEach((t) => over(`words in tab "${t.label}"`, wordCount(t.label), 2));
  p.figures?.forEach((f) => f.label && over(`words in figure label "${f.label}"`, wordCount(f.label), 2));
  over("primary actions", [...(p.actions ?? []), ...(p.bar ?? [])].filter((a) => a.kind === "primary").length, 1);
}

/** The primary sits last, at the far right (D-012). */
const primaryLast = (actions: PanelAction[]) => [...actions].sort((a, b) => Number(a.kind === "primary") - Number(b.kind === "primary"));

function ActionGroup({ actions, fallback, slot }: { actions?: PanelAction[]; fallback: ButtonVariant; slot: "header" | "bar" }) {
  if (!actions?.length) return null;
  return (
    <div className="panel-actions" data-actions={slot}>
      {primaryLast(actions).map((a) => (
        <Button
          key={a.id}
          variant={a.kind ?? fallback}
          glyph={a.glyph}
          pending={a.pending}
          disabledReason={a.disabledReason}
          keys={a.keys}
          onClick={a.run}
          data-action={a.id}
        >
          {a.label}
        </Button>
      ))}
    </div>
  );
}

function KeyRow({ figures }: { figures: KeyFigure[] }) {
  return (
    <div className="key-row" data-key-row="" role="group">
      {figures.map(({ id, caption, label, icon, ...figure }) => (
        <div className="key-cell" key={id}>
          <span className="kpi-label">
            <span className="kpi-glyph" style={{ inlineSize: iconSize.sm, blockSize: iconSize.sm }} aria-hidden="true">{icon ? <Icon glyph={icon} size="sm" /> : null}</span>
            <span className="t-meta key-label" data-budget="label">{label}</span>
          </span>
          <span className="t-figure"><Figure {...figure} /></span>
          <span className="t-meta key-caption">{caption}</span>
        </div>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: PanelTab[]; value?: string; onChange?(id: string): void }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = value ?? tabs[0]?.id;
  const move = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1;
    const to = e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange?.(tabs[to].id);
    refs.current[to]?.focus();
  };
  return (
    <div className="panel-tabs" role="tablist">
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          className="tab ctl"
          aria-selected={t.id === current}
          tabIndex={t.id === current ? 0 : -1}
          data-tab={t.id}
          data-label={t.label}
          data-budget="label"
          onClick={() => onChange?.(t.id)}
          onKeyDown={(e) => move(e, i)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function DefaultTwin() {
  return (
    <div className="panel-twin">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} block="var(--row-h)" radius="sm" />
      ))}
    </div>
  );
}

const warned = new Set<string>();

export function Panel(p: PanelProps) {
  if (isDev) {
    guard(p);
    if (!p.glyph && !warned.has(p.id)) {
      warned.add(p.id);
      console.warn(`Panel "${p.id}": no glyph. Every panel title carries its entity glyph from the registry (D-259).`);
    }
  }
  const hid = useId();
  const state = p.state ?? "ready";
  const failed = state !== "ready" && state !== "loading";
  const frame = p.frame ?? "module";
  // A boxed body with more past an edge fades there instead of showing a scroll track (D-236). A section has no box
  // and never scrolls (its content runs on), so it gets no fade: the ref goes to an element that is never mounted.
  const body = useRef<HTMLDivElement>(null);
  const unboxed = useRef<HTMLDivElement>(null);
  useScrollFade(frame === "section" ? unboxed : body);
  return (
    <section
      className={cx("panel", frame === "module" && "s-1", p.className)}
      data-frame={frame}
      style={p.style}
      aria-labelledby={hid}
      data-panel={p.id}
      data-depth="glance"
      data-state={state}
      data-summary={p.summary ? "" : undefined}
    >
      <div className="panel-inner">
      <header className="panel-head">
        <span className="panel-glyph" style={{ inlineSize: iconSize.md, blockSize: iconSize.md }} aria-hidden="true">{p.glyph ? <Icon glyph={p.glyph} size="md" /> : null}</span>
        <h2 id={hid} className="t-heading panel-title" data-budget="title">{p.title}</h2>
        {p.count != null ? <span className="t-meta panel-count">{p.count}</span> : null}
        {p.meta ? <span className="t-meta panel-meta">{p.meta}</span> : null}
        <span className="panel-status">{p.status}</span>
        <ActionGroup actions={p.actions} fallback="quiet" slot="header" />
        {p.link ? (
          <button type="button" className="ctl panel-link" data-link="" onClick={p.link.run}>
            <span data-budget="label">{p.link.label}</span>
            <Icon glyph="chevron-right" size="sm" />
          </button>
        ) : null}
      </header>
      {p.summary && failed ? null : (p.keyRow ?? (p.figures?.length ? <KeyRow figures={p.figures} /> : null))}
      {p.tabs?.length ? <Tabs tabs={p.tabs} value={p.tab} onChange={p.onTab} /> : null}
      {p.summary && !failed ? null : (
      <div ref={frame === "section" ? undefined : body} className="panel-body" data-scroll="panel">
        {failed ? (
          <ResultFace kind={state as ResultKind} {...p.result} />
        ) : (
          <ReadState pending={state === "loading"} skeleton={p.skeleton ?? (frame === "section" ? null : <DefaultTwin />)}>
            {p.children}
          </ReadState>
        )}
      </div>
      )}
      {p.bar?.length ? (
        <footer className="panel-bar">
          <ActionGroup actions={p.bar} fallback="secondary" slot="bar" />
        </footer>
      ) : null}
      </div>
    </section>
  );
}
