// struq-ui kit: components/ResultFace.tsx
// Implements D-125 (empty is an icon, one line and at most one action; failure has three faces, unreachable,
// unauthorised and rejected, each with its own glyph, and never looks like empty) and D-197 (the failure glyphs are
// offline, lock and blocked, read from the registry). The face keeps the panel's own box: a failing panel never
// collapses. See references/states-and-components.md section 3.

import type { ReactNode } from "react";
import type { GlyphName } from "../meanings";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { useMeaning } from "./RegistryProvider";
import { useLocale } from "./util";

export type ResultKind = "empty" | "unreachable" | "unauthorised" | "rejected";

export type ResultAction = { label: string; glyph: GlyphName; run(): void };

export type ResultFaceProps = {
  kind: ResultKind;
  /** One or two words by default, read from the registry. For empty, one line of the app's own copy. */
  title?: string;
  /** rejected: cause and fix in one sentence, visible. Elsewhere it is sr-only. */
  detail?: ReactNode;
  /** At most one action (D-125, D-140). */
  action?: ResultAction;
};

export function ResultFace({ kind, title, detail, action }: ResultFaceProps) {
  const locale = useLocale();
  const m = useMeaning(kind);
  const failure = kind !== "empty";
  return (
    <div className="result-face" role={failure ? "alert" : "status"} data-kind={kind} data-meaning={kind} data-tone={m.tone} data-glyph={m.glyph}>
      <Icon glyph={m.glyph} size="2xl" />
      <p className="t-strong">{title ?? m.word[locale]}</p>
      {detail ? <p className={kind === "rejected" ? "t-meta result-detail" : "sr-only"}>{detail}</p> : null}
      {action ? (
        <Button variant="secondary" glyph={action.glyph} onClick={action.run}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

/** The empty face with its own copy: an icon, one line, at most one action (D-125). */
export function EmptyState({ title, action }: { title: string; action?: ResultAction }) {
  return <ResultFace kind="empty" title={title} action={action} />;
}
