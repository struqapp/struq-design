// struq-ui kit: components/Conversation.tsx
// Implements D-235 and D-238 (conversation primitives: Thread, Turn, ArtifactCard, Composer; there is no TurnMeta, a Turn
// draws its own meta line). The user's turn is a card (.s-0, hairline, radius 16); the agent's turn is plain text on the
// pane, no bubble and no avatar. Under each turn one meta line: the time in meta ink (format.ts) and up to 4 icon
// actions at icon size 16, visible at rest in faint ink, the accent on hover and focus (D-237). A turn that is still
// being produced carries `working`: one line with the live glyph in the accent and the words in meta ink, never typing
// dots or a spinner over text (D-238). A produced object is an ArtifactCard whose link reads "Openen". The composer is a
// card pinned to the pane bottom: an open-question placeholder, a tool row of icon buttons plus at most one quiet
// select, and send or voice at the far end. The Thread is a named scroll region with the scroll fade (D-236) that keeps
// its bottom pinned when something arrives or grows, unless the user scrolled up.

import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { space } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { useScrollFade } from "./scrollFade";
import { StatusGlyph } from "./StatusGlyph";
import { useFormat } from "./useFormat";
import { cx, useLocale } from "./util";

// ---------------------------------------------------------------------------
// Thread
// ---------------------------------------------------------------------------

/** How far from the bottom still counts as "at the bottom", so a fractional scroll never unpins the thread. */
const PINNED_WITHIN = space[6];

export function Thread({ children }: { children: ReactNode }) {
  const t = copy[useLocale()];
  const ref = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  useScrollFade(ref);

  useLayoutEffect(() => {
    const el = ref.current;
    const inner = el?.firstElementChild;
    if (!el || !inner) return;
    const toBottom = () => {
      el.scrollTop = el.scrollHeight;
    };
    const onScroll = () => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight <= PINNED_WITHIN;
    };
    toBottom();
    el.addEventListener("scroll", onScroll, { passive: true });
    // A turn arriving, text streaming in, the composer growing or the pane resizing all change a size: stay pinned.
    const ro = new ResizeObserver(() => {
      if (pinned.current) toBottom();
    });
    ro.observe(inner);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="thread" role="log" aria-label={t.thread} data-scroll="thread" tabIndex={0}>
      <div className="thread-turns">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Turn
// ---------------------------------------------------------------------------

export type TurnAction = { id: string; glyph: GlyphName; label: string; run(): void };

export type TurnProps = {
  from: "you" | "agent";
  time: Date;
  /** At most 4 icon actions: copy, edit, retry, more. */
  actions?: TurnAction[];
  /** While set the turn shows one working line: the live glyph and this text ("Gegevens ophalen"). */
  working?: string;
  children?: ReactNode;
};

export function Turn({ from, time, actions, working, children }: TurnProps) {
  const f = useFormat();
  if ((actions?.length ?? 0) > 4) throw new Error(`Turn: ${actions?.length} actions exceeds 4 (D-235)`);
  const body = (
    <>
      {children}
      {working ? (
        <span className="turn-working t-meta" data-working="" role="status">
          <StatusGlyph glyph="live" tone="accent" />
          <span>{working}</span>
        </span>
      ) : null}
    </>
  );
  return (
    <article className="turn" data-from={from} data-turn="">
      {from === "you" ? <div className="turn-body s-0 t-body selectable">{body}</div> : <div className="turn-body t-body selectable">{body}</div>}
      <div className="turn-meta">
        <time className="turn-time t-meta t-num" dateTime={time.toISOString()}>{f.time(time)}</time>
        {actions?.length && !working ? (
          <span className="turn-actions">
            {actions.map((a) => (
              <IconButton key={a.id} className="turn-action" glyph={a.glyph} label={a.label} size="md" onClick={a.run} />
            ))}
          </span>
        ) : null}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// ArtifactCard
// ---------------------------------------------------------------------------

export type ArtifactCardProps = {
  glyph: GlyphName;
  /** The kind line in meta ink: "Concept", "Document". */
  kind: string;
  title: string;
  onOpen(): void;
};

export function ArtifactCard({ glyph, kind, title, onOpen }: ArtifactCardProps) {
  const t = copy[useLocale()];
  return (
    <button type="button" className="ctl artifact" onClick={onOpen} data-artifact="">
      <span className="artifact-glyph" aria-hidden="true">
        <Icon glyph={glyph} size="lg" />
      </span>
      <span className="artifact-text">
        <span className="t-meta">{kind}</span>
        <span className="t-strong">{title}</span>
      </span>
      <span className="artifact-open t-label">{t.open}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Composer
// ---------------------------------------------------------------------------

export type ComposerProps = {
  /** An open question: "Wat heb je nodig?". */
  placeholder: string;
  value: string;
  onChange(value: string): void;
  onSend(): void;
  /** Icon buttons for the tool row. */
  tools?: ReactNode;
  /** At most one quiet select, beside the tools. */
  select?: ReactNode;
  /** Shows a microphone at the far end while the field is empty. */
  voice?: boolean;
  /** The reminder line under the card. */
  note?: string;
};

export function Composer({ placeholder, value, onChange, onSend, tools, select, voice, note }: ComposerProps) {
  const t = copy[useLocale()];
  const empty = value.trim() === "";
  const keys = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!empty) onSend();
    }
  };
  return (
    <div className="composer-wrap" data-composer="">
      <div className={cx("composer", "s-0")} data-focus-host="">
        <textarea className="composer-input" aria-label={placeholder} placeholder={placeholder} rows={1} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={keys} />
        <div className="composer-bar">
          {tools ? <span className="composer-tools">{tools}</span> : null}
          {select ? <span className="composer-select">{select}</span> : null}
          <span className="composer-end">
            {voice && empty ? (
              // canon-gap: D-235 names a voice end slot but the agreed props carry no voice handler, so the microphone is presentational.
              <IconButton glyph="mic" label={t.composerVoice} size="xl" />
            ) : (
              <IconButton glyph="send" label={t.composerSend} size="xl" fill="primary" disabledReason={empty ? t.composerSendDisabled : undefined} onClick={onSend} />
            )}
          </span>
        </div>
      </div>
      {note ? <p className="composer-note t-meta">{note}</p> : null}
    </div>
  );
}
