// struq-ui kit: components/AppShell.tsx
// Implements D-100 (sidebar 240 open, 56 as a rail; rail below lg, drawer below md), D-193 (below md a coarse pointer
// gets the tab bar and a fine pointer gets the drawer; no shell change at sm or xl), D-101 (header 56 with fixed
// slots: leading, title, tabs, status, global, actions; the fold order is labelled actions, then icons, then the tabs
// drop to a second row, and the title never moves), D-103 and D-104 (one nav registry feeds the sidebar, the tab bar
// of at most 4 places plus "Meer", and the palette), D-195 (one needs-you badge), D-079 (still chrome: only the body
// rises 6px on navigation), D-171 and D-093 (the sidebar column animates on ease-heavy while its neighbours stay
// frozen), D-094 (data-nav is decided on the first render, from the saved choice and the breakpoint, before paint)
// and D-090 (the body is the one named scroll region). See references/shell-and-layout.md sections 1 and 4.
// D-254 and D-255 add two things for the desktop working surface: a pane that may sit on the canvas's
// end edge (`side: "end"`, with a width the user can drag) whose toggle then sits beside the global controls, at the
// pane's edge (D-240); and `fill`, which a working surface asks for so the body stops scrolling and the surface fills
// it, scrolling its own list inside (D-090, D-236).
// D-260 adds two header slots for a record page: `centre` (the sub-views as one centred segmented control, in the tabs' grid
// area, so the two never share a header) and `title` (in an object view the header's title cell takes the record's back button,
// name and status, so the name sits in the header and the page has one h1).

import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { variants } from "../motion";
import { useScrollFade } from "./scrollFade";
import { Button } from "./Button";
import { copy } from "./copy";
import { FoldContext, useFold, type Fold } from "./fold";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { assertOneBadge, isActive, splitTabs, visiblePlaces, type Place } from "./nav";
import { Sheet } from "./Sheet";
import { Tooltip } from "./Tooltip";
import type { PanelAction } from "./Panel";
import { useCoarsePointer, useLocale, useMedia } from "./util";

export type NavMode = "open" | "rail" | "drawer" | "tabbar";

const NAV_KEY = "struq-nav";

function readNavPref(): "open" | "rail" | null {
  try {
    const v = window.localStorage.getItem(NAV_KEY);
    return v === "open" || v === "rail" ? v : null;
  } catch {
    return null;
  }
}

/** The shell mode for this render: the saved choice at md and above, the breakpoint otherwise (D-100, D-193). */
export function useNavMode(): { mode: NavMode; toggle(): void } {
  const md = useMedia("(min-width: 48rem)");
  const lg = useMedia("(min-width: 64rem)");
  const coarse = useCoarsePointer();
  const [pref, setPref] = useState<"open" | "rail" | null>(readNavPref);
  const mode: NavMode = !md ? (coarse ? "tabbar" : "drawer") : (pref ?? (lg ? "open" : "rail"));
  const toggle = useCallback(() => {
    const next = mode === "open" ? "rail" : "open";
    setPref(next);
    try {
      window.localStorage.setItem(NAV_KEY, next);
    } catch {
      /* storage blocked: the choice lasts until reload */
    }
  }, [mode]);
  return { mode, toggle };
}

/**
 * Measures the header and returns the fold level (D-101). Each level is tried by writing data-fold and reading
 * whether the row still fits; CSS does the folding, so the answer is exact and never waits for React. It re-runs on
 * every width change and whenever `deps` change (a different screen brings different actions).
 */
function useHeaderFold(host: RefObject<HTMLElement | null>, deps: readonly unknown[]): { fold: Fold; refold(): void } {
  const [fold, setFold] = useState<Fold>(0);
  const fitRef = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const fit = () => {
      let chosen: Fold = 2;
      for (const f of [0, 1] as const) {
        el.dataset.fold = String(f);
        const title = el.querySelector<HTMLElement>(".hdr-title");
        if (el.scrollWidth <= el.clientWidth + 1 && (!title || title.scrollWidth <= title.clientWidth + 1)) {
          chosen = f;
          break;
        }
      }
      el.dataset.fold = String(chosen);
      setFold(chosen);
    };
    fitRef.current = fit;
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // A webfont that arrives late changes text widths: measure again (D-094).
    document.fonts?.addEventListener("loadingdone", fit);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener("loadingdone", fit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, ...deps]);
  const refold = useCallback(() => fitRef.current(), []);
  return { fold, refold };
}

// ---------------------------------------------------------------------------
// Navigation items: one rendering for the sidebar, the drawer and the "Meer" sheet
// ---------------------------------------------------------------------------

type NavProps = {
  places: readonly Place[];
  path: string;
  hrefFor(to: string): string;
  onNavigate(to: string): void;
};

function NavItem({ place, active, hrefFor, onNavigate, rail }: { place: Place; active: boolean; hrefFor(to: string): string; onNavigate(to: string): void; rail?: boolean }) {
  const t = copy[useLocale()];
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(place.to);
  };
  const item = (
    <a href={hrefFor(place.to)} className="ctl nav-item" aria-current={active ? "page" : undefined} data-place={place.id} onClick={go}>
      <span className="nav-icon"><Icon glyph={place.icon} size="xl" /></span>
      <span className="nav-label" data-budget="label">{place.label}</span>
      {place.needsYou ? (
        <span className="nav-badge t-label" data-meaning="needs-you">
          <span aria-hidden="true">{place.needsYou}</span>
          <span className="sr-only">{t.needsYou(place.needsYou)}</span>
        </span>
      ) : null}
    </a>
  );
  return rail ? <Tooltip side="right" content={place.label}>{item}</Tooltip> : item;
}

function NavGroups({ places, path, hrefFor, onNavigate, rail }: NavProps & { rail?: boolean }) {
  const all = visiblePlaces(places);
  const groups = (["main", "tools", "account"] as const).map((g) => ({ g, items: all.filter((p) => p.group === g) })).filter((x) => x.items.length);
  return (
    <>
      {groups.map(({ g, items }) => (
        <div className="nav-group" key={g} data-group={g}>
          {items.map((p) => (
            <NavItem key={p.id} place={p} active={isActive(p, path)} hrefFor={hrefFor} onNavigate={onNavigate} rail={rail} />
          ))}
        </div>
      ))}
    </>
  );
}

function Brand({ name }: { name: string }) {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true" />
      <span className="brand-name t-strong">{name}</span>
    </div>
  );
}

function Sidebar({ brand, mode, toggle, ...nav }: NavProps & { brand: string; mode: "open" | "rail"; toggle: ReactNode }) {
  const t = copy[useLocale()];
  return (
    <aside className="sidebar s-1" data-mode={mode}>
      <div className="sidebar-inner">
        <Brand name={brand} />
        <nav className="nav" aria-label={t.mainNav}>
          <NavGroups {...nav} rail={mode === "rail"} />
        </nav>
        {/* The sidebar's own toggle lives in the sidebar, centred on the rail, so it keeps one x on every screen and
            never sits beside a pane toggle in the header (D-101, D-233). */}
        <div className="sidebar-foot">{toggle}</div>
      </div>
    </aside>
  );
}

function Drawer({ brand, open, onOpenChange, ...nav }: NavProps & { brand: string; open: boolean; onOpenChange(open: boolean): void }) {
  const t = copy[useLocale()];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="drawer-scrim" variants={variants.scrim} initial="hidden" animate="visible" exit="exit" />
            </D.Overlay>
            <D.Content asChild forceMount aria-describedby={undefined}>
              <motion.div className="drawer s-1" initial={{ x: "-100%" }} animate={{ x: 0, transition: variants.sheet.visible.transition }} exit={{ x: "-100%", transition: variants.sheet.exit.transition }}>
                <D.Title className="sr-only">{t.menu}</D.Title>
                <Brand name={brand} />
                <nav className="nav" aria-label={t.mainNav}>
                  <NavGroups {...nav} onNavigate={(to) => { onOpenChange(false); nav.onNavigate(to); }} />
                </nav>
              </motion.div>
            </D.Content>
          </D.Portal>
        ) : null}
      </AnimatePresence>
    </D.Root>
  );
}

// ---------------------------------------------------------------------------
// Tab bar (D-104)
// ---------------------------------------------------------------------------

function TabBar({ places, path, hrefFor, onNavigate }: NavProps) {
  const t = copy[useLocale()];
  const { tabs, more } = splitTabs(places);
  const [sheet, setSheet] = useState(false);
  const moreActive = more.some((p) => isActive(p, path));
  const badge = more.find((p) => p.needsYou)?.needsYou;
  return (
    <>
      <nav className="tabbar s-1" aria-label={t.mainNav}>
        {tabs.map((p) => (
          <a
            key={p.id}
            href={hrefFor(p.to)}
            className="ctl tabbar-item"
            aria-current={isActive(p, path) ? "page" : undefined}
            data-place={p.id}
            onClick={(e) => {
              if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              onNavigate(p.to);
            }}
          >
            <span className="tabbar-icon">
              <Icon glyph={p.icon} size="2xl" />
              {p.needsYou ? <span className="nav-badge t-label" data-meaning="needs-you"><span aria-hidden="true">{p.needsYou}</span><span className="sr-only">{t.needsYou(p.needsYou)}</span></span> : null}
            </span>
            <span className="t-label tabbar-label" data-budget="label">{p.label}</span>
          </a>
        ))}
        {more.length ? (
          <button type="button" className="ctl tabbar-item" aria-haspopup="dialog" aria-expanded={sheet} aria-current={moreActive ? "true" : undefined} onClick={() => setSheet(true)}>
            <span className="tabbar-icon">
              <Icon glyph="more" size="2xl" />
              {badge ? <span className="nav-badge t-label" data-meaning="needs-you"><span aria-hidden="true">{badge}</span><span className="sr-only">{t.needsYou(badge)}</span></span> : null}
            </span>
            <span className="t-label tabbar-label" data-budget="label">{t.moreTab}</span>
          </button>
        ) : null}
      </nav>
      {more.length ? (
        <Sheet open={sheet} onOpenChange={setSheet} title={t.moreSheetTitle}>
          <nav className="nav nav-sheet" aria-label={t.moreSheetTitle}>
            <NavGroups places={more} path={path} hrefFor={hrefFor} onNavigate={(to) => { setSheet(false); onNavigate(to); }} />
          </nav>
        </Sheet>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// Header (D-101)
// ---------------------------------------------------------------------------

/**
 * An action for the header actions slot. It is a labelled button at fold 0 and an icon-only button with a tooltip
 * from fold 1 (D-101, D-114). The same `data-action` attribute the panel uses, so the limit of 3 is counted the same.
 */
export function HeaderAction({ action }: { action: PanelAction }) {
  const fold = useFold();
  const button = (
    <Button
      variant={action.kind ?? "secondary"}
      glyph={action.glyph}
      pending={action.pending}
      disabledReason={action.disabledReason}
      aria-label={action.label}
      onClick={action.run}
      data-action={action.id}
    >
      {action.label}
    </Button>
  );
  return fold >= 1 ? <Tooltip content={action.label} keys={action.keys}>{button}</Tooltip> : button;
}

type Slots = { status: HTMLElement | null; tabs: HTMLElement | null; actions: HTMLElement | null; centre: HTMLElement | null; title: HTMLElement | null; fold: Fold; refold(): void };
const SlotsContext = createContext<Slots | null>(null);

export type HeaderSlotName = "status" | "tabs" | "actions" | "centre" | "title";

/**
 * Renders its children into one of the header's slots (D-101): the tabs, the status (freshness), the actions, the centre (D-260, a
 * record page's sub-view control) or, in an object view only, the title cell (D-260). A
 * screen owns the state of its own header controls and declares them where it declares its body, so there is no
 * second copy of that state in the shell. Only the screen that is present renders into the header; while a screen
 * leaves, its controls are already gone, so the header never shows two sets at once (D-079).
 */
export function HeaderSlot({ slot, children }: { slot: HeaderSlotName; children: ReactNode }) {
  const ctx = useContext(SlotsContext);
  const present = useIsPresent();
  const host = ctx?.[slot] ?? null;
  const refold = ctx?.refold;
  useLayoutEffect(() => {
    refold?.();
  });
  if (!ctx || !host || !present) return null;
  return createPortal(<FoldContext.Provider value={ctx.fold}>{children}</FoldContext.Provider>, host);
}

function Header({ title, lead, global, objectView, children }: { title: string; lead?: ReactNode; global?: ReactNode; objectView?: boolean; children: (slots: Slots) => ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<HTMLElement | null>(null);
  const [tabs, setTabs] = useState<HTMLElement | null>(null);
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const [centre, setCentre] = useState<HTMLElement | null>(null);
  const [titleHost, setTitleHost] = useState<HTMLElement | null>(null);
  const { fold, refold } = useHeaderFold(ref, [title, objectView]);
  const slots = useMemo<Slots>(() => ({ status, tabs, actions, centre, title: titleHost, fold, refold }), [status, tabs, actions, centre, titleHost, fold, refold]);
  return (
    <FoldContext.Provider value={fold}>
      <SlotsContext.Provider value={slots}>
        <header className="header" ref={ref} data-fold={fold} data-lead={lead ? "on" : "off"} data-object={objectView ? "" : undefined}>
          {lead ? <div className="hdr-lead">{lead}</div> : null}
          {objectView ? <div className="hdr-title" ref={setTitleHost} /> : <h1 className="t-title hdr-title" data-budget="title">{title}</h1>}
          <div className="hdr-tabs" ref={setTabs} />
          <div className="hdr-centre" ref={setCentre} />
          <div className="hdr-status" ref={setStatus} />
          <div className="hdr-global">{global}</div>
          <div className="hdr-actions" data-actions="header" ref={setActions} />
        </header>
        {children(slots)}
      </SlotsContext.Provider>
    </FoldContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// AppShell
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Side pane (D-228, D-233)
// ---------------------------------------------------------------------------

/** What a SplitView tells the shell: the noun for the toggle, and the persisted choice (used from lg up). */
export type PaneRegistration = {
  noun: string;
  open: boolean;
  onOpenChange(open: boolean): void;
  /** Which edge of the canvas the pane sits on. Default "start" (D-233); "end" is the inspector (D-254). */
  side?: "start" | "end";
  /** The pane's width in px when the user has dragged it, otherwise null for the token width. */
  width?: number | null;
};

type ShellContextValue = {
  setPane(reg: PaneRegistration | null): void;
  /** Where a SplitView portals its pane: the inline pane from lg up, the drawer's body below it. Null while not shown. */
  paneHost: HTMLElement | null;
  setObjectView(on: boolean): void;
  /** A working surface asks the body to fill the canvas instead of scrolling (D-254). */
  setFill(on: boolean): void;
};
const ShellContext = createContext<ShellContextValue | null>(null);

/** The shell's slots for SplitView and ObjectHead. Null outside an AppShell. */
export const useShell = () => useContext(ShellContext);

/**
 * The header's leading control: the pane toggle. Icon-only (D-240): its glyph and its place at the pane's edge say what
 * it does; the name ("Chat verbergen") lives in the tooltip and the accessible name, never as visible text. A pane on
 * the end edge uses the drawn right-hand pair (`rail`, `rail-close`), never a mirrored start glyph.
 */
function PaneToggle({ noun, open, side, onClick }: { noun: string; open: boolean; side?: "start" | "end"; onClick(): void }) {
  const t = copy[useLocale()];
  const end = side === "end";
  return (
    <IconButton
      glyph={end ? (open ? "rail-close" : "rail") : open ? "sidebar-close" : "sidebar"}
      label={open ? t.paneHide(noun) : t.paneShow(noun)}
      size="xl"
      aria-expanded={open}
      data-pane-toggle=""
      data-pane-side={end ? "end" : undefined}
      onClick={onClick}
    />
  );
}

/** Below lg the pane is a drawer over the canvas: scrim, Esc, a focus trap and focus restored to the toggle (Radix Dialog). */
function PaneDrawer({ noun, open, onOpenChange, hostRef }: { noun: string; open: boolean; onOpenChange(open: boolean): void; hostRef(el: HTMLElement | null): void }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="drawer-scrim" variants={variants.scrim} initial="hidden" animate="visible" exit="exit" />
            </D.Overlay>
            <D.Content asChild forceMount aria-describedby={undefined}>
              <motion.div className="pane-drawer s-1" initial={{ x: "-100%" }} animate={{ x: 0, transition: variants.sheet.visible.transition }} exit={{ x: "-100%", transition: variants.sheet.exit.transition }}>
                <D.Title className="sr-only">{noun}</D.Title>
                <div className="pane-drawer-body" ref={hostRef} />
              </motion.div>
            </D.Content>
          </D.Portal>
        ) : null}
      </AnimatePresence>
    </D.Root>
  );
}

// ---------------------------------------------------------------------------
// AppShell
// ---------------------------------------------------------------------------

export type AppShellProps = {
  places: readonly Place[];
  /** The current pathname. */
  path: string;
  onNavigate(to: string): void;
  /** The href for a place, so a new-tab click keeps what the app wants kept (for example ?state=). */
  hrefFor?(to: string): string;
  brand: string;
  /** The screen name, once, in the header only (D-101). An object view leaves the header title empty and leads with its ObjectHead (D-234). */
  title: string;
  /** Fixed global controls: the palette trigger and tools. Same place on every screen (D-101). */
  global?: ReactNode;
  /** Changing it plays the body rise (D-079). */
  routeKey: string;
  children: ReactNode;
  /** Reports the mode so the app can lift the Toaster above the tab bar. */
  onMode?(mode: NavMode): void;
};

export function AppShell({ places, path, onNavigate, hrefFor = (to) => to, brand, title, global, routeKey, children, onMode }: AppShellProps) {
  const t = copy[useLocale()];
  const { mode, toggle } = useNavMode();
  const lg = useMedia("(min-width: 64rem)");
  const [drawer, setDrawer] = useState(false);
  const [pane, setPane] = useState<PaneRegistration | null>(null);
  const [paneHost, setPaneHost] = useState<HTMLElement | null>(null);
  const [paneDrawer, setPaneDrawer] = useState(false);
  const [objectView, setObjectView] = useState(false);
  const [fill, setFill] = useState(false);
  const body = useRef<HTMLElement>(null);
  const shown = useRef(routeKey);
  // Every move to another screen is a new visit, and a visit has its own page. Without it, a quick return to the screen that is
  // still fading out (Enter, then Esc) makes AnimatePresence revive that old page with its old state instead of mounting a new one.
  const [visit, setVisit] = useState({ routeKey, n: 0 });
  if (visit.routeKey !== routeKey) setVisit({ routeKey, n: visit.n + 1 });
  const pageKey = `${routeKey}#${visit.n}`;
  assertOneBadge(places);
  useScrollFade(body);

  useEffect(() => onMode?.(mode), [mode, onMode]);
  useEffect(() => {
    if (mode !== "drawer") setDrawer(false);
  }, [mode]);
  useEffect(() => {
    if (lg) setPaneDrawer(false);
  }, [lg]);
  useEffect(() => {
    if (!pane) setPaneDrawer(false);
  }, [pane]);
  // A new screen starts at the top and takes focus, so a keyboard user lands in it (D-079). It is the region that takes it, for a
  // screen reader: a region shows no focus line, only a control does (D-121), so the line is held back until focus moves on.
  const focusBody = useCallback((options?: FocusOptions) => {
    const el = body.current;
    if (!el) return;
    el.setAttribute("data-route-focus", "");
    el.addEventListener("blur", () => el.removeAttribute("data-route-focus"), { once: true });
    el.focus(options);
  }, []);
  useEffect(() => {
    if (shown.current === routeKey) return;
    shown.current = routeKey;
    body.current?.scrollTo({ top: 0 });
    focusBody({ preventScroll: true });
  }, [routeKey, focusBody]);

  const paneVisible = pane ? (lg ? pane.open : paneDrawer) : false;
  const togglePane = () => (lg ? pane?.onOpenChange(!pane.open) : setPaneDrawer((o) => !o));

  const navToggle =
    mode === "open" || mode === "rail" ? (
      <IconButton glyph={mode === "open" ? "sidebar-close" : "sidebar"} label={mode === "open" ? t.navCollapse : t.navExpand} size="xl" aria-expanded={mode === "open"} onClick={toggle} />
    ) : mode === "drawer" ? (
      <IconButton glyph="menu" label={t.menu} size="xl" aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)} />
    ) : null;
  // With a visible sidebar its toggle sits in the sidebar foot; the header leads with the pane toggle (D-233). In drawer
  // mode the sidebar is gone, so the menu button leads the header and the pane toggle follows it.
  const drawerToggle = mode === "drawer" ? navToggle : null;
  // An end-edge pane's toggle sits at the pane's edge, beside the global controls, which stay pinned to the far right (D-240).
  const endPane = !!pane && pane.side === "end" && lg;
  const lead = pane || drawerToggle ? (
    <>
      {drawerToggle}
      {pane && !endPane ? <PaneToggle noun={pane.noun} open={paneVisible} onClick={togglePane} /> : null}
    </>
  ) : null;
  const headerGlobal = endPane && pane ? (
    <>
      <PaneToggle noun={pane.noun} open={paneVisible} side="end" onClick={togglePane} />
      {global}
    </>
  ) : global;

  const nav = { places, path, hrefFor, onNavigate };
  const shellValue = useMemo<ShellContextValue>(() => ({ setPane, paneHost, setObjectView, setFill }), [paneHost]);

  return (
    <div className="shell s-floor" data-nav={mode}>
      <a className="ctl skip-link" href="#body" onClick={(e) => { e.preventDefault(); focusBody(); }}>{t.skipToContent}</a>
      {mode === "open" || mode === "rail" ? <Sidebar {...nav} brand={brand} mode={mode} toggle={navToggle} /> : null}
      {mode === "drawer" ? <Drawer {...nav} brand={brand} open={drawer} onOpenChange={setDrawer} /> : null}
      <ShellContext.Provider value={shellValue}>
        <div
          className="stage"
          data-pane={pane && lg ? (pane.open ? "open" : "closed") : "none"}
          data-pane-side={pane && lg && pane.side === "end" ? "end" : undefined}
          style={pane?.width ? ({ "--pane-size": `${pane.width}px` } as CSSProperties) : undefined}
        >
          <div className="main s-0">
            <Header title={title} lead={lead} global={headerGlobal} objectView={objectView}>
              {() => (
                <main id="body" ref={body} className="body s-0" data-scroll="body" data-fill={fill ? "" : undefined} tabIndex={0} aria-label={title}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div key={pageKey} className="page" variants={variants.pageBody} initial="hidden" animate="visible" exit="exit">
                      {children}
                    </motion.div>
                  </AnimatePresence>
                </main>
              )}
            </Header>
            {mode === "tabbar" ? <TabBar {...nav} /> : null}
          </div>
          {pane && lg ? (
            <aside className="pane" data-open={pane.open} aria-label={pane.noun}>
              <div className="pane-inner s-1" ref={setPaneHost} inert={!pane.open} />
            </aside>
          ) : null}
        </div>
        {pane && !lg ? <PaneDrawer noun={pane.noun} open={paneDrawer} onOpenChange={setPaneDrawer} hostRef={setPaneHost} /> : null}
      </ShellContext.Provider>
    </div>
  );
}
