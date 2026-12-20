// struq-ui kit: components/Controls.tsx
// Implements D-215 (Switch: on is a --primary track with a --primary-on thumb, off is a --line-control border on the
// panel surface, a tap tweens at the control duration on the house curve, a drag release settles on the snap spring;
// Segmented: the track on .s-2, the selected segment .s-0 with ink at weight 500, radius sm inside radius md;
// settings row: icon 16, label, value in meta, chevron, min-height --row-h; section header in the label role, muted,
// sentence case), D-216 (on touch a disabled control shows its reason in its reserved message line; a control the user
// can never use is removed, not disabled), D-124 (disabled is ink, never opacity), D-121 (focus) and the form rules of
// states-and-components.md: a label that is not the placeholder, a --line-control border, 16px text on a coarse pointer,
// validation in a reserved line so a message never shifts the form (D-092). Round 3 adds TextArea (a multi-line Field with the same
// label, hint, message line, states and focus) and a Segmented that folds into one menu button when its toolbar row cannot hold it.

import * as S from "@radix-ui/react-switch";
import { animate, motion, useMotionValue } from "motion/react";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";
import { iconSize, space } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { springs, transitions, useReducedMotionSafe } from "../motion";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { Menu } from "./Menu";
import { Tooltip } from "./Tooltip";
import { cx, useCoarsePointer, useLocale } from "./util";

// ---------------------------------------------------------------------------
// Switch
// ---------------------------------------------------------------------------

const TRAVEL = space[10] - space[5] - space[1];

export type SwitchProps = {
  checked: boolean;
  onCheckedChange(checked: boolean): void;
  /** The accessible name when there is no visible label next to it. */
  label: string;
  disabledReason?: string;
  id?: string;
};

export function Switch({ checked, onCheckedChange, label, disabledReason, id }: SwitchProps) {
  const x = useMotionValue(checked ? TRAVEL : 0);
  const reduced = useReducedMotionSafe();
  const dragged = useRef(false);
  const settle = useRef<"tap" | "drag">("tap");
  const coarse = useCoarsePointer();

  useEffect(() => {
    const to = checked ? TRAVEL : 0;
    if (reduced) {
      x.set(to);
      return;
    }
    const c = animate(x, to, settle.current === "drag" ? springs.snap : transitions.control);
    settle.current = "tap";
    return () => c.stop();
  }, [checked, reduced, x]);

  const blocked = !!disabledReason;
  const root = (
    <S.Root
      id={id}
      className="switch ctl"
      checked={checked}
      aria-label={label}
      aria-disabled={blocked || undefined}
      data-blocked={blocked ? "" : undefined}
      onCheckedChange={(v) => {
        if (blocked) return;
        onCheckedChange(v);
      }}
      onClickCapture={(e) => {
        if (dragged.current || blocked) {
          e.preventDefault();
          e.stopPropagation();
          dragged.current = false;
        }
      }}
    >
      <S.Thumb asChild>
        <motion.span
          className="switch-thumb"
          style={{ x }}
          drag={blocked ? false : "x"}
          dragConstraints={{ left: 0, right: TRAVEL }}
          dragElastic={0}
          dragMomentum={false}
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={() => {
            const next = x.get() > TRAVEL / 2;
            settle.current = "drag";
            if (next !== checked) onCheckedChange(next);
            else animate(x, checked ? TRAVEL : 0, springs.snap);
            // A click can follow the pointer up; clear the guard after it.
            setTimeout(() => (dragged.current = false), 0);
          }}
        />
      </S.Thumb>
    </S.Root>
  );
  // A fine pointer gets the reason as a tooltip; touch has none, so the caller shows it in the field's message line (D-216).
  return blocked && !coarse ? <Tooltip content={disabledReason}>{root}</Tooltip> : root;
}

// ---------------------------------------------------------------------------
// Segmented
// ---------------------------------------------------------------------------

/** With a glyph on every option the control is icon-only: the glyph shows, the label is the name and the tooltip (D-249). */
export type SegmentOption<T extends string> = { id: T; label: string; glyph?: GlyphName };

const FoldContext = createContext(false);

/**
 * A toolbar row whose Segmented may fold. ListInspector wraps its `filters` in it, so the main filter of a list folds by itself when
 * the row is too narrow for its words (a phone, an open inspector); nothing for an app to do. Anything else can wrap a Segmented in it.
 */
export function FoldsInToolbar({ children }: { children: ReactNode }) {
  return <FoldContext.Provider value>{children}</FoldContext.Provider>;
}

export type SegmentedProps<T extends string> = {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange(v: T): void;
  label: string;
  /**
   * Fold into one menu button (the current choice and a chevron) when the room it is given cannot hold every segment. Measured, before
   * paint, against the room itself, never a breakpoint. Default: true inside a toolbar (FoldsInToolbar), false elsewhere.
   */
  fold?: boolean;
};

export function Segmented<T extends string>({ options, value, onChange, label, fold }: SegmentedProps<T>) {
  const inToolbar = useContext(FoldContext);
  const bar = (
    <Bar options={options} value={value} onChange={onChange} label={label} />
  );
  if (!(fold ?? inToolbar)) return bar;
  return <FoldingSegmented options={options} value={value} onChange={onChange} label={label} />;
}

/** The segments as a radio group, always whole. */
function Bar<T extends string>({ options, value, onChange, label, barRef }: { options: readonly SegmentOption<T>[]; value: T; onChange(v: T): void; label: string; barRef?: Ref<HTMLDivElement> }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const key = (e: KeyboardEvent, i: number) => {
    const last = options.length - 1;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i === 0 ? last : i - 1) : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(options[to].id);
    refs.current[to]?.focus();
  };
  const icons = options.every((o) => o.glyph);
  return (
    <div ref={barRef} className="segmented s-2" role="radiogroup" aria-label={label} data-icons={icons ? "" : undefined}>
      {options.map((o, i) => {
        const seg = (
        <button
          key={o.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          tabIndex={o.id === value ? 0 : -1}
          className={cx("segment", "ctl", o.id === value && "s-0")}
          data-label={icons ? undefined : o.label}
          data-budget={icons ? undefined : "label"}
          aria-label={icons ? o.label : undefined}
          onClick={() => onChange(o.id)}
          onKeyDown={(e) => key(e, i)}
        >
          {icons && o.glyph ? <Icon glyph={o.glyph} size="md" /> : o.label}
        </button>
        );
        return icons ? <Tooltip key={o.id} content={o.label}>{seg}</Tooltip> : seg;
      })}
    </div>
  );
}

/**
 * The segments while the row holds them, one menu button naming the current choice when it truly does not. The slot is as wide as
 * what it holds, so the row's other items (a search field that may shrink to its minimum) give way first; only when the row
 * still overflows with the whole bar in it does the bar fold. It is read before paint, after every commit and whenever the row's
 * width changes, so nothing flips after the first frame. A folded bar is tried whole again only once the row has grown wider than
 * it was when it folded, and the same check puts it back at once if it still does not fit.
 */
function FoldingSegmented<T extends string>({ options, value, onChange, label }: { options: readonly SegmentOption<T>[]; value: T; onChange(v: T): void; label: string }) {
  const slot = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement | null>(null);
  const foldedAt = useRef(0);
  const [folded, setFolded] = useState(false);
  const [, tick] = useState(0);
  const sig = options.map((o) => o.id + o.label).join("|");
  const seen = useRef(sig);
  if (seen.current !== sig) {
    seen.current = sig;
    foldedAt.current = 0; // other words: what was measured is stale
  }
  useLayoutEffect(() => {
    const row = slot.current?.parentElement;
    if (!row) return;
    const room = row.clientWidth;
    if (bar.current) {
      if (row.scrollWidth > room + 0.5) {
        foldedAt.current = room;
        setFolded(true);
      }
    } else if (foldedAt.current === 0 || room > foldedAt.current + 0.5) setFolded(false);
  });
  useLayoutEffect(() => {
    const row = slot.current?.parentElement;
    if (!row) return;
    const ro = new ResizeObserver(() => flushSync(() => tick((n) => n + 1)));
    ro.observe(row);
    return () => ro.disconnect();
  }, []);
  const current = options.find((o) => o.id === value) ?? options[0];
  const icons = options.every((o) => o.glyph);
  return (
    <span ref={slot} className="seg-slot" data-folded={folded ? "" : undefined}>
      {folded ? (
        <Menu
          title={label}
          align="start"
          items={options.map((o) => ({ id: o.id, label: o.label, glyph: o.id === value ? ("check" as const) : undefined, run: () => onChange(o.id) }))}
          trigger={
            <button type="button" className="ctl filter-trigger seg-fold" aria-label={`${label}: ${current.label}`} data-filter="segmented">
              {icons && current.glyph ? <Icon glyph={current.glyph} size="md" /> : <span className="seg-fold-label">{current.label}</span>}
              <Icon glyph="chevron-down" size="sm" />
            </button>
          }
        />
      ) : (
        <Bar options={options} value={value} onChange={onChange} label={label} barRef={bar} />
      )}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Field
// ---------------------------------------------------------------------------

export type FieldProps = {
  label: string;
  value: string;
  onChange(value: string): void;
  onBlur?(): void;
  name?: string;
  type?: InputHTMLAttributes<HTMLInputElement>["type"];
  placeholder?: string;
  /** Validation text. Shown in the reserved message line, never as a toast. */
  error?: string | null;
  /** A neutral line under the field when there is no error. */
  hint?: string;
  optional?: boolean;
  /** The label stays for assistive tech and goes from the screen: a settings row already names the field beside it (D-268). */
  hideLabel?: boolean;
  /** Marks the field invalid (red edge, aria-invalid) when the message is told elsewhere, as a settings row tells it in its description line. */
  invalid?: boolean;
  /** Set: the field is read-only with aria-disabled; fine pointers get a tooltip, touch gets the reason in the message line (D-216). */
  disabledReason?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  className?: string;
  /** Hook for the screen to focus the first invalid field. */
  inputRef?(el: HTMLInputElement | null): void;
};

export function Field({ label, value, onChange, onBlur, name, type = "text", placeholder, error, hint, optional, hideLabel, invalid, disabledReason, inputMode, autoComplete, className, inputRef }: FieldProps) {
  const locale = useLocale();
  const coarse = useCoarsePointer();
  const id = useId();
  const messageId = `${id}-message`;
  const blocked = !!disabledReason;
  const message = error ?? (blocked && coarse ? disabledReason : hint) ?? "";
  const input = (
    <input
      id={id}
      name={name}
      type={type}
      className="field"
      value={value}
      placeholder={placeholder}
      inputMode={inputMode}
      autoComplete={autoComplete}
      readOnly={blocked}
      aria-disabled={blocked || undefined}
      aria-invalid={error || invalid ? true : undefined}
      aria-describedby={messageId}
      ref={inputRef}
      onChange={(e) => !blocked && onChange(e.target.value)}
      onBlur={onBlur}
    />
  );
  return (
    <div className={cx("field-wrap", className)} data-invalid={error || invalid ? "" : undefined} data-bare={hideLabel ? "" : undefined}>
      <label htmlFor={id} className={cx("field-label", "t-label", hideLabel && "sr-only")}>
        {label}
        {optional ? <span className="field-optional">{copy[locale].optional}</span> : null}
      </label>
      {blocked && !coarse ? <Tooltip content={disabledReason}>{input}</Tooltip> : input}
      <p id={messageId} className="field-message t-meta" role={error ? "alert" : undefined}>
        {error ? <Icon glyph="error" size="xs" /> : null}
        <span>{message}</span>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// TextArea: the multi-line Field
// ---------------------------------------------------------------------------

export type TextAreaProps = Omit<FieldProps, "type" | "inputMode" | "inputRef"> & {
  /** The visible lines, fixed: the box never grows with the text, it scrolls inside (D-092). Default 4. */
  rows?: number;
  /** Hook for the screen to focus the first invalid field. */
  inputRef?(el: HTMLTextAreaElement | null): void;
};

/**
 * A multi-line Field: the same label, hint, reserved message line, error, optional mark, disabled reason, border, focus halo and 16px
 * text on a coarse pointer, so a form with a mail body or a note reads as one family. A mail body, a note, a description. The text
 * is the user's own; there is no resize handle, so a form never changes size under the hand (D-092).
 */
export function TextArea({ label, value, onChange, onBlur, name, placeholder, error, hint, optional, disabledReason, autoComplete, className, inputRef, rows = 4 }: TextAreaProps) {
  const locale = useLocale();
  const coarse = useCoarsePointer();
  const id = useId();
  const messageId = `${id}-message`;
  const blocked = !!disabledReason;
  const message = error ?? (blocked && coarse ? disabledReason : hint) ?? "";
  const area = (
    <textarea
      id={id}
      name={name}
      rows={rows}
      className="field field-area"
      value={value}
      placeholder={placeholder}
      autoComplete={autoComplete}
      readOnly={blocked}
      aria-disabled={blocked || undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={messageId}
      ref={inputRef}
      onChange={(e) => !blocked && onChange(e.target.value)}
      onBlur={onBlur}
    />
  );
  return (
    <div className={cx("field-wrap", className)} data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className="field-label t-label">
        {label}
        {optional ? <span className="field-optional">{copy[locale].optional}</span> : null}
      </label>
      {blocked && !coarse ? <Tooltip content={disabledReason}>{area}</Tooltip> : area}
      <p id={messageId} className="field-message t-meta" role={error ? "alert" : undefined}>
        {error ? <Icon glyph="error" size="xs" /> : null}
        <span>{message}</span>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Choice group: a few large options, one chosen (wizard questions)
// ---------------------------------------------------------------------------

export type Choice<T extends string> = { id: T; label: string; glyph: GlyphName; hint?: string };

export function ChoiceGroup<T extends string>({ label, options, value, onChange, onBlur }: { label: string; options: readonly Choice<T>[]; value: T | ""; onChange(v: T): void; onBlur?(): void }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const key = (e: KeyboardEvent, i: number) => {
    const last = options.length - 1;
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(options[to].id);
    refs.current[to]?.focus();
  };
  const first = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div className="choice-group" role="radiogroup" aria-label={label} onBlur={onBlur}>
      {options.map((o, i) => (
        <button
          key={o.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          tabIndex={i === first ? 0 : -1}
          className="ctl choice"
          data-choice={o.id}
          onClick={() => onChange(o.id)}
          onKeyDown={(e) => key(e, i)}
        >
          <Icon glyph={o.glyph} size="xl" />
          <span className="choice-text">
            <span className="t-strong" data-budget="label">{o.label}</span>
            {o.hint ? <span className="t-meta">{o.hint}</span> : null}
          </span>
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings rows and sections
// ---------------------------------------------------------------------------

// The settings standard (D-239): sections sit straight on the canvas, never in a box. A section is a heading
// and its rows; a row is a strong label with an optional muted description under it, and its control or value at the
// far end, every row's end on one edge. Hairlines run between rows only.

/**
 * `card` (D-260): the group as a card on the canvas, a glyph and its title (D-259), a hairline, then the rows. Used inside a
 * SettingsLayout, where the section list beside it names the area and each card names a group in it. Without `card` a section
 * sits straight on the canvas as before (D-239). `danger` marks the danger group of a settings page (D-268): its title reads in
 * danger ink, and it sits last in its section; its heavy actions open the confirm takeover (D-267).
 */
export function SettingsSection({ label, glyph, card, danger, children }: { label: string; glyph?: GlyphName; card?: boolean; danger?: boolean; children: ReactNode }) {
  const id = useId();
  if (card) {
    return (
      <section className="settings-section settings-card s-1" aria-labelledby={id} data-danger={danger ? "" : undefined}>
        <div className="settings-card-head">
          <span className="panel-glyph" style={{ inlineSize: iconSize.md, blockSize: iconSize.md }} aria-hidden="true">{glyph ? <Icon glyph={glyph} size="md" /> : null}</span>
          <h2 id={id} className="t-heading settings-section-label">{label}</h2>
        </div>
        <div className="settings-list">{children}</div>
      </section>
    );
  }
  return (
    <section className="settings-section" aria-labelledby={id} data-danger={danger ? "" : undefined}>
      <h2 id={id} className="t-heading settings-section-label">{label}</h2>
      <div className="settings-list">{children}</div>
    </section>
  );
}

export type SettingsRowProps = {
  label: string;
  /** One muted line under the label: what the setting does or where it applies. */
  description?: ReactNode;
  /** Only when the glyph carries a registry meaning; settings rows have no decorative icons (D-239). */
  icon?: GlyphName;
  /** The current value, in meta ink. */
  value?: string;
  /** Opens the detail: the row becomes a button with a chevron. */
  onOpen?(): void;
  /** A trailing control such as a Switch, Segmented or select. Mutually exclusive with onOpen. */
  control?: ReactNode;
  /**
   * What the row has to say about its last change (D-239, D-268): it takes the description's line, so no row grows or moves. An
   * "error" (a save failed, a field is invalid) reads in danger ink with the error glyph and is announced; an "ok" (a test passed)
   * reads in ok ink with the done glyph and is announced politely. Choices that save say nothing when they work.
   */
  notice?: { tone: "error" | "ok"; text: string } | null;
  /**
   * The control is a cluster (a field with Save, a few buttons): on a narrow page the row stacks, the text above and the
   * cluster under it on the start edge, so the cluster never squeezes the label away (D-268).
   */
  wide?: boolean;
};

export function SettingsRow({ icon, label, description, value, onOpen, control, notice, wide }: SettingsRowProps) {
  const text = (
    <span className="settings-text">
      <span className="settings-label t-strong" data-budget="title">{label}</span>
      {notice ? (
        <span className="settings-desc t-meta settings-notice" data-tone={notice.tone} role={notice.tone === "error" ? "alert" : "status"}>
          <Icon glyph={notice.tone === "error" ? "error" : "done"} size="xs" />
          <span>{notice.text}</span>
        </span>
      ) : description ? (
        <span className="settings-desc t-meta">{description}</span>
      ) : null}
    </span>
  );
  const lead = icon ? <span className="settings-icon"><Icon glyph={icon} size="md" /></span> : null;
  if (onOpen) {
    return (
      <button type="button" className="ctl settings-row" data-open="" onClick={onOpen}>
        {lead}
        {text}
        <span className="settings-end">
          {value ? <span className="t-meta settings-value">{value}</span> : null}
          <Icon glyph="chevron-right" size="md" />
        </span>
      </button>
    );
  }
  return (
    <div className="settings-row" data-wide={wide ? "" : undefined}>
      {lead}
      {text}
      {value || control ? (
        <span className="settings-end">
          {value ? <span className="t-meta settings-value">{value}</span> : null}
          {control}
        </span>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Select: one choice from a few, as a settings row's control (D-268)
// ---------------------------------------------------------------------------

export type SelectOption<T extends string> = { id: T; label: string };

export type SelectProps<T extends string> = {
  options: readonly SelectOption<T>[];
  value: T;
  onChange(value: T): void;
  /** Names the control: "Taal". It is the menu's title on a phone, where the menu is a sheet. */
  label: string;
  disabledReason?: string;
};

/**
 * A collapsed choice: the current word and a chevron, opening the kit Menu (a popover on a fine pointer, a sheet on a phone,
 * D-225) with a check on the current one. It reserves the width of its widest choice, so choosing never moves a neighbour (D-092).
 * For a filter use FilterSelect; this one is for a setting that saves at once.
 */
export function Select<T extends string>({ options, value, onChange, label, disabledReason }: SelectProps<T>) {
  const current = options.find((o) => o.id === value) ?? options[0];
  const trigger = (
    <button type="button" className="ctl select" aria-label={`${label}: ${current?.label ?? ""}`} aria-disabled={disabledReason ? true : undefined}>
      <span className="select-choice">
        {options.map((o) => (
          <span key={o.id} className="select-ghost" aria-hidden="true">{o.label}</span>
        ))}
        <span className="select-live">{current?.label}</span>
      </span>
      <Icon glyph="chevron-down" size="sm" />
    </button>
  );
  if (disabledReason) return <Tooltip content={disabledReason}>{trigger}</Tooltip>;
  return (
    <Menu
      title={label}
      align="end"
      trigger={trigger}
      items={options.map((o) => ({ id: o.id, label: o.label, glyph: o.id === value ? ("check" as const) : undefined, run: () => onChange(o.id) }))}
    />
  );
}
