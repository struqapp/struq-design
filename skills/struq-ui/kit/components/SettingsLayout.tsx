// struq-ui kit: components/SettingsLayout.tsx
// Implements D-260 (settings show a section list beside grouped cards, as the reference CRM's Systeem page does) with D-259 (each section
// carries its registry glyph before its name) and D-239 (a row is a strong label with one muted line under it on the left, its
// control on the end edge). The list is a vertical tablist: one section shows at a time, arrows move between them, Home and End
// jump. On a page narrower than 40rem it becomes one scrolling strip above the cards. The cards are SettingsSection with `card`.
// D-268 (a row carries its own control, as the reference CRM's settings do): below the layout come the row variants. A choice (Select,
// Segmented, Switch from Controls.tsx) saves at once and says nothing unless it fails. A field commits with Opslaan or Enter
// (SettingsFieldRow: Opslaan stays disabled until the field differs, Esc puts the old value back). An action cluster
// (SettingsActions) holds the field's neighbours: Vervangen, Test verbinding (useSettingsTest: a pending state and a result) and a
// danger-ink Verwijderen (SettingsDangerButton). A failure or a result takes the row's description line (SettingsRow `notice`),
// so no row grows or moves. The danger group is SettingsSection `card danger`, last in its section; its heavy actions
// open the confirm takeover (confirmHeavy, D-267).

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import type { GlyphName } from "../meanings";
import { Button, type ButtonProps } from "./Button";
import { Field, SettingsRow, type FieldProps } from "./Controls";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { useLocale } from "./util";

export type SettingsSectionItem = { id: string; label: string; glyph: GlyphName };

export type SettingsLayoutProps = {
  /** Names the section list for assistive tech: "Onderdelen van de instellingen". */
  label: string;
  sections: readonly SettingsSectionItem[];
  /** The id of the section that shows. */
  value: string;
  onChange(id: string): void;
  /** The cards of the active section. */
  children: ReactNode;
};

export function SettingsLayout({ label, sections, value, onChange, children }: SettingsLayoutProps) {
  const uid = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const move = (e: KeyboardEvent, i: number) => {
    const last = sections.length - 1;
    const to =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(sections[to].id);
    refs.current[to]?.focus();
  };
  return (
    <div className="settings-layout" data-settings-layout="">
      <div className="settings-nav" role="tablist" aria-label={label}>
        {sections.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${uid}-tab-${s.id}`}
            aria-controls={`${uid}-panel`}
            aria-selected={s.id === value}
            tabIndex={s.id === value ? 0 : -1}
            className="ctl settings-nav-item"
            data-section={s.id}
            onClick={() => onChange(s.id)}
            onKeyDown={(e) => move(e, i)}
          >
            <span className="settings-nav-glyph" aria-hidden="true"><Icon glyph={s.glyph} size="md" /></span>
            <span data-budget="label">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="settings-content" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${value}`}>
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Row variants (D-268)
// ---------------------------------------------------------------------------

/** The buttons that sit beside a field or alone on the end edge of a row. They wrap on a narrow page (the row stacks, SettingsRow `wide`). */
export function SettingsActions({ children }: { children: ReactNode }) {
  return <span className="settings-cluster">{children}</span>;
}

/**
 * A button that destroys something, at rest a secondary button with danger ink (D-217, the same rest as a hold button). It never
 * deletes by itself: it opens the confirm takeover (confirmHeavy) or a hold, so it carries no fill.
 */
export function SettingsDangerButton({ glyph = "delete", children, ...rest }: ButtonProps) {
  return (
    <Button variant="secondary" glyph={glyph} data-ink="danger" {...rest}>
      {children}
    </Button>
  );
}

export type SettingsFieldRowProps = {
  label: string;
  description?: ReactNode;
  /** The saved value. The field shows a draft that starts from it. */
  value: string;
  /** Saves the draft. Resolve when it is saved; throw (or reject) an Error whose message says why it was not. */
  onSave(value: string): void | Promise<void>;
  /** The reason the draft cannot be saved, or null. Told in the row's description line. */
  validate?(draft: string): string | null;
  /** The field's accessible name, when it differs from the row label. */
  fieldLabel?: string;
  type?: FieldProps["type"];
  placeholder?: string;
  inputMode?: FieldProps["inputMode"];
  autoComplete?: string;
  /** Sits after Opslaan in the same cluster: Vervangen, Test verbinding, a danger Verwijderen. */
  actions?: ReactNode;
  /** The result of an action in the cluster (a test), told in the description line while the row has no problem of its own. */
  notice?: { tone: "error" | "ok"; text: string } | null;
};

/**
 * A text setting: the field with Opslaan beside it, and optionally more actions. The change commits with Opslaan or Enter, never
 * on blur; Opslaan is disabled (with the reason in its tooltip) until the draft differs from the saved value; Esc puts the saved
 * value back. While it saves, the button shows its pending state and keeps its width. A validation or save failure takes the
 * row's description line in danger ink and the field's edge turns red (D-239); nothing is shown when it works.
 */
export function SettingsFieldRow({ label, description, value, onSave, validate, fieldLabel, type, placeholder, inputMode, autoComplete, actions, notice }: SettingsFieldRowProps) {
  const t = copy[useLocale()];
  const [draft, setDraft] = useState(value);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // A saved value that changed from outside (a replace, another tab) replaces a draft nobody touched.
  const seen = useRef(value);
  useEffect(() => {
    setDraft((d) => (d === seen.current ? value : d));
    seen.current = value;
  }, [value]);
  const dirty = draft !== value;

  const commit = async () => {
    if (!dirty || pending) return;
    const bad = validate?.(draft) ?? null;
    if (bad) {
      setProblem(bad);
      return;
    }
    setPending(true);
    try {
      await onSave(draft);
      setProblem(null);
    } catch (e) {
      setProblem(e instanceof Error && e.message ? e.message : t.notSaved);
    } finally {
      setPending(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void commit();
  };
  const revert = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !dirty) return;
    e.stopPropagation();
    setDraft(value);
    setProblem(null);
  };

  return (
    <SettingsRow
      wide
      label={label}
      description={description}
      notice={problem ? { tone: "error", text: problem } : (notice ?? null)}
      control={
        <form className="settings-cluster" noValidate onSubmit={submit} onKeyDown={revert}>
          <Field
            hideLabel
            label={fieldLabel ?? label}
            value={draft}
            onChange={(v) => {
              setDraft(v);
              setProblem(null);
            }}
            invalid={problem !== null}
            type={type}
            placeholder={placeholder}
            inputMode={inputMode}
            autoComplete={autoComplete}
          />
          <Button type="submit" variant="secondary" glyph="save" pending={pending} disabledReason={dirty ? undefined : t.nothingChanged}>
            {t.save}
          </Button>
          {actions}
        </form>
      }
    />
  );
}

export type SettingsTestResult = { ok: boolean; text: string };

/**
 * The state of a test action ("Test verbinding"): `pending` while it runs and `notice` for the row once it has a result, which an
 * ok result clears after a few seconds and a failure keeps until the next run. Hand `notice` to the row and `pending` to the button.
 */
export function useSettingsTest(run: () => Promise<SettingsTestResult>): { pending: boolean; notice: { tone: "error" | "ok"; text: string } | null; start(): void } {
  const t = copy[useLocale()];
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = useCallback(() => {
    if (pending) return;
    clearTimeout(timer.current);
    setNotice(null);
    setPending(true);
    run()
      .then((r) => {
        setNotice({ tone: r.ok ? "ok" : "error", text: r.text });
        if (r.ok) timer.current = setTimeout(() => setNotice(null), 8000);
      })
      .catch((e: unknown) => setNotice({ tone: "error", text: e instanceof Error && e.message ? e.message : t.failed }))
      .finally(() => setPending(false));
  }, [pending, run, t.failed]);
  return { pending, notice, start };
}
