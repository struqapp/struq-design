// struq-ui kit: components/Wizard.tsx
// Implements D-168 and D-250 (the step count shows as the numbered stepper; "Stap 2 van 4" and "Laatste stap" are read to screen readers; the next button names where it goes,
// "Volgende: Teamleden"; back never loses input; validation runs on blur and on next; optional steps are marked and can
// be skipped; progress resumes after leaving, from sessionStorage or ?stap=; the last step is the review),
// D-222 (one screen: steps swap in place with a 6px rise and a crossfade at the surface duration; Close is the leading
// control on step 1, Back replaces it after, and Close stays reachable at the far end) and D-169 (the flow ends in
// something that works: onFinish receives what the user built). Stepper markup: nav aria-label "Voortgang", the
// current step carries aria-current="step", completed steps show a check, optional steps are marked "Optioneel".
// See references/interactions.md sections 12 and 13.

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { variants } from "../motion";
import { Button } from "./Button";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { cx, useLocale } from "./util";

export type FieldErrors<V> = Partial<Record<keyof V & string, string>>;

export type StepContext<V> = {
  values: V;
  set<K extends keyof V>(key: K, value: V[K]): void;
  /** Only the errors of fields the user has left (blur) or tried to pass (next). */
  errors: FieldErrors<V>;
  blur(key: keyof V & string): void;
};

export type WizardStep<V> = {
  id: string;
  /** One word where possible: it names the next button, "Volgende: Bron". */
  title: string;
  /** The question the step asks, as its heading. Default: the title. */
  heading?: string;
  optional?: boolean;
  validate?(values: V): FieldErrors<V>;
  render(ctx: StepContext<V>): ReactNode;
};

export type WizardProps<V> = {
  steps: readonly WizardStep<V>[];
  initial: V;
  /** sessionStorage key for resume. */
  storageKey: string;
  onFinish(values: V): void;
  onClose?(): void;
  /** Label of the last step's button. Default "Klaar". */
  finishLabel?: string;
  className?: string;
};

type Saved<V> = { step: number; reached: number; values: V };

function load<V>(key: string, initial: V, count: number): Saved<V> {
  let saved: Saved<V> = { step: 0, reached: 0, values: initial };
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw) {
      const p = JSON.parse(raw) as Saved<V>;
      saved = { step: Math.min(count - 1, Math.max(0, p.step)), reached: Math.min(count - 1, Math.max(0, p.reached)), values: { ...initial, ...p.values } };
    }
    const param = Number(new URLSearchParams(window.location.search).get("stap"));
    if (Number.isInteger(param) && param >= 1) saved.step = Math.min(saved.reached, count - 1, param - 1);
  } catch {
    /* storage blocked: start at the first step */
  }
  return saved;
}

export function Wizard<V extends Record<string, unknown>>({ steps, initial, storageKey, onFinish, onClose, finishLabel, className }: WizardProps<V>) {
  const t = copy[useLocale()];
  const [state, setState] = useState(() => load(storageKey, initial, steps.length));
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const { step, values } = state;
  const current = steps[step];
  const last = step === steps.length - 1;

  // Persist and mirror the step in the URL, so a reload or a shared link resumes.
  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(state));
      const url = new URL(window.location.href);
      url.searchParams.set("stap", String(state.step + 1));
      window.history.replaceState(null, "", url);
    } catch {
      /* storage blocked */
    }
  }, [state, storageKey]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const raw = current.validate?.(values) ?? {};
  const errors = Object.fromEntries(Object.entries(raw).filter(([k]) => touched.has(k))) as FieldErrors<V>;

  const ctx: StepContext<V> = {
    values,
    errors,
    set: (key, value) => setState((s) => ({ ...s, values: { ...s.values, [key]: value } })),
    // Reward early, punish late (D-250): leaving a field you filled shows its error; leaving an empty one does not.
    // An empty required field is flagged by Next, never by tabbing past it.
    blur: (key) => {
      const v = values[key];
      if (v === "" || v == null || (Array.isArray(v) && v.length === 0)) return;
      setTouched((s) => new Set(s).add(key));
    },
  };

  const go = (to: number) => setState((s) => ({ ...s, step: to, reached: Math.max(s.reached, to) }));

  const next = () => {
    const found = current.validate?.(values) ?? {};
    const keys = Object.keys(found);
    if (keys.length) {
      setTouched((s) => new Set([...s, ...keys]));
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input')?.focus());
      return;
    }
    if (last) {
      try {
        window.sessionStorage.removeItem(storageKey);
        const url = new URL(window.location.href);
        url.searchParams.delete("stap");
        window.history.replaceState(null, "", url);
      } catch {
        /* storage blocked */
      }
      onFinish(values);
      setState({ step: 0, reached: 0, values: initial });
      setTouched(new Set());
      return;
    }
    go(step + 1);
  };

  return (
    <div ref={root} className={cx("wizard", className)} data-wizard={storageKey}>
      <div className="wizard-head">
        {step === 0 ? (
          onClose ? <IconButton glyph="close" label={t.close} onClick={onClose} /> : <span className="wizard-lead-void" />
        ) : (
          <IconButton glyph="chevron-left" label={t.back} onClick={() => go(step - 1)} />
        )}
        {/* The numbered stepper shows the count; the words are for screen readers only, so it is said once (D-250). */}
        <p className="sr-only" data-wizard-count="" aria-live="polite">{last ? t.lastStep : t.stepOf(step + 1, steps.length)}</p>
        <span aria-hidden="true" />
        {step > 0 && onClose ? <IconButton glyph="close" label={t.close} onClick={onClose} /> : <span className="wizard-lead-void" />}
      </div>
      <nav aria-label={t.progress}>
        <ol className="stepper">
          {steps.map((s, i) => (
            <li key={s.id} className="stepper-item" aria-current={i === step ? "step" : undefined} data-done={i < step ? "" : undefined}>
              <span className="stepper-mark t-label">{i < step ? <Icon glyph="check" size="sm" /> : i + 1}</span>
              <span className="stepper-title t-label" data-budget="label">{s.title}</span>
              {s.optional ? <span className="stepper-optional t-label">{t.optional}</span> : null}
            </li>
          ))}
        </ol>
      </nav>
      <div className="wizard-body" data-scroll="wizard">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={current.id} className="wizard-step" variants={variants.pageBody} initial="hidden" animate="visible" exit="exit">
            <h3 ref={heading} tabIndex={-1} className="t-heading wizard-heading" data-budget="title">{current.heading ?? current.title}</h3>
            {current.render(ctx)}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="wizard-foot">
        {current.optional && !last ? (
          <Button variant="quiet" glyph="skip" onClick={() => go(step + 1)}>{t.skip}</Button>
        ) : <span />}
        <Button variant="primary" glyph={last ? "check" : "chevron-right"} onClick={next}>
          {last ? (finishLabel ?? t.finish) : t.next(steps[step + 1].title)}
        </Button>
      </div>
    </div>
  );
}
