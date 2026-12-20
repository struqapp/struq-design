// struq-ui kit: components/Autosave.tsx
// Implements D-144 and D-161 (autosave shows nothing unless it fails; a failure is inline and persistent, in a reserved
// line, "Niet opgeslagen. Opnieuw proberen", never a toast; an inline edit shares one box between reading and editing,
// Enter and blur commit, Esc cancels, and the value validates on blur) and D-092 (the message line is always
// reserved). useAutosave owns the save and the retry; SaveLine is the reserved line; InlineEdit is the one-box edit.

import { useCallback, useId, useRef, useState } from "react";
import { Button } from "./Button";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { cx, useLocale } from "./util";

export type SaveStatus = "idle" | "saving" | "failed";

/** Runs `save` for each committed value. Only a failure is visible; call `retry` from SaveLine. */
export function useAutosave<T>(save: (value: T) => Promise<void>): { status: SaveStatus; commit(value: T): void; retry(): void } {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const last = useRef<{ value: T } | null>(null);
  const run = useCallback(
    (value: T) => {
      last.current = { value };
      setStatus("saving");
      save(value).then(
        () => setStatus((s) => (last.current?.value === value ? "idle" : s)),
        () => setStatus("failed"),
      );
    },
    [save],
  );
  return { status, commit: run, retry: () => last.current && run(last.current.value) };
}

/** The reserved line under an autosaved control. Empty unless the save failed. */
export function SaveLine({ status, retry }: { status: SaveStatus; retry(): void }) {
  const t = copy[useLocale()];
  return (
    <p className="save-line t-meta" role="status" data-failed={status === "failed" ? "" : undefined}>
      {status === "failed" ? (
        <>
          <Icon glyph="error" size="xs" />
          <span>{t.notSaved}</span>
          <Button variant="quiet" glyph="retry" onClick={retry}>{t.retry}</Button>
        </>
      ) : null}
    </p>
  );
}

export type InlineEditProps = {
  label: string;
  value: string;
  onCommit(value: string): void;
  validate?(value: string): string | null;
  /** The label is the accessible name only: the row it sits in already shows the words. */
  hideLabel?: boolean;
  className?: string;
};

export function InlineEdit({ label, value, onCommit, validate, hideLabel, className }: InlineEditProps) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const begin = () => {
    if (editing) return;
    setDraft(value);
    setError(null);
    setEditing(true);
    requestAnimationFrame(() => input.current?.select());
  };
  const cancel = () => {
    setEditing(false);
    setError(null);
    setDraft(value);
  };
  const commit = () => {
    const problem = validate?.(draft.trim()) ?? null;
    if (problem) {
      setError(problem);
      return false;
    }
    setEditing(false);
    if (draft.trim() !== value) onCommit(draft.trim());
    return true;
  };

  return (
    <div className={cx("field-wrap", className)} data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className={cx("field-label t-label", hideLabel && "sr-only")}>{label}</label>
      <input
        id={id}
        ref={input}
        className="field inline-edit"
        data-editing={editing ? "" : undefined}
        value={editing ? draft : value}
        readOnly={!editing}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-message`}
        onClick={begin}
        onFocus={() => undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => editing && commit()}
        onKeyDown={(e) => {
          if (!editing && (e.key === "Enter" || e.key === "F2")) {
            e.preventDefault();
            begin();
          } else if (editing && e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (editing && e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            cancel();
          }
        }}
      />
      <p id={`${id}-message`} className="field-message t-meta" role={error ? "alert" : undefined}>
        {error ? <Icon glyph="error" size="xs" /> : null}
        <span>{error ?? ""}</span>
      </p>
    </div>
  );
}
