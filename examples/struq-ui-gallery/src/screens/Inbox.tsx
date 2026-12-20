// Screen D, "Inbox": the three-pane reader (D-269). Sources with counts, a list of two-line rows, a reading pane with an icon toolbar.
// The whole screen is one Reader: the actions are one list (D-255) that feeds the toolbar, the overflow menu, the right-click menu, the
// palette and the keys; the data is a plain array the screen edits. A fixture swaps the array or the state, never the layout.
import "./patterns.css";
import { useCallback, useMemo, useState } from "react";
import { Avatar, HeaderAction, HeaderSlot, Icon, Reader, notify, type Action, type PanelState, type ReaderSource } from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { fmt } from "../app/fmt";
import { ADDRESS, FILE_META, MAILS, STRESS_MAILS, type Folder, type Mail } from "./patternsData";
import { face } from "./shared";

export const INBOX_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "unreachable", "unauthorised", "rejected"];

const MAIL_NOUN = { one: "bericht", other: "berichten" };

type SourceId = Folder | "starred";

const seedFor = (fixture: FixtureId): readonly Mail[] => (fixture === "stress" ? STRESS_MAILS : fixture === "empty" ? [] : MAILS);

function MessageBody({ mail }: { mail: Mail }) {
  const who = mail.from.replace(/^Aan /, "");
  const address = ADDRESS[who];
  return (
    <article className="gx-msg s-1">
      <header className="gx-msg-from">
        <Avatar name={who} kind="person" size={32} />
        <div className="gx-msg-who">
          <span className="gx-msg-name">
            <span className="t-strong">{mail.from}</span>
            {address ? <span className="t-meta">{address}</span> : null}
          </span>
          <span className="t-meta">{mail.folder === "sent" || mail.folder === "drafts" ? "van jou" : "aan jou"}</span>
        </div>
        <span className="t-meta t-num gx-msg-when">{fmt.when(mail.at)}</span>
      </header>
      <div className="gx-msg-text">
        {mail.body.map((p, i) => (
          <p key={i} className="t-body">{p}</p>
        ))}
      </div>
      {mail.attachment ? (
        <div className="gx-msg-files">
          <span className="t-meta">1 bijlage</span>
          <div className="gx-msg-file-grid">
            <button type="button" className="gx-file s-2" onClick={() => notify.result(`${mail.attachment} geopend`)}>
              <Icon glyph="attach" size="md" />
              <span className="gx-file-id">
                <span className="t-body gx-file-name">{mail.attachment}</span>
                <span className="t-meta">{FILE_META[mail.attachment] ?? "Bestand"}</span>
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function Inbox() {
  const fixture = useScreenFixture(INBOX_FIXTURES);
  const seed = useMemo(() => seedFor(fixture), [fixture]);
  const [edit, setEdit] = useState<{ fixture: FixtureId; list: readonly Mail[] } | null>(null);
  const messages = edit && edit.fixture === fixture ? edit.list : seed;
  const [source, setSource] = useState<SourceId>("inbox");
  const [query, setQuery] = useState("");

  const patch = useCallback(
    (ids: readonly string[], change: (m: Mail) => Mail) => {
      setEdit((cur) => {
        const base = cur && cur.fixture === fixture ? cur.list : seed;
        return { fixture, list: base.map((m) => (ids.includes(m.id) ? change(m) : m)) };
      });
    },
    [fixture, seed],
  );

  const state: "ready" | "loading" | "unreachable" | "unauthorised" | "rejected" =
    fixture === "loading" ? "loading" : fixture === "unreachable" ? "unreachable" : fixture === "unauthorised" ? "unauthorised" : fixture === "rejected" ? "rejected" : "ready";

  const sources = useMemo<ReaderSource[]>(() => {
    const inFolder = (f: Folder) => messages.filter((m) => m.folder === f);
    return [
      { id: "inbox", label: "Postvak IN", glyph: "inbox", count: inFolder("inbox").filter((m) => m.unread).length },
      { id: "starred", label: "Met ster", glyph: "star", count: messages.filter((m) => m.starred && m.folder !== "trash").length },
      { id: "drafts", label: "Concepten", glyph: "edit", count: inFolder("drafts").length },
      { id: "sent", label: "Verzonden", glyph: "send" },
      { id: "archive", label: "Archief", glyph: "archive" },
      { id: "trash", label: "Prullenbak", glyph: "delete" },
    ];
  }, [messages]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages
      .filter((m) => (source === "starred" ? m.starred && m.folder !== "trash" : m.folder === source))
      .filter((m) => !q || `${m.from} ${m.subject} ${m.preview}`.toLowerCase().includes(q))
      .sort((a, b) => b.at.getTime() - a.at.getTime());
  }, [messages, source, query]);

  const move = (folder: Folder) => (targets: readonly Mail[]) => {
    const before = new Map(targets.map((m) => [m.id, m.folder]));
    patch([...before.keys()], (m) => ({ ...m, folder }));
    return {
      message: targets.length > 1 ? `${targets.length} berichten verplaatst` : folder === "trash" ? "Bericht verwijderd" : "Bericht gearchiveerd",
      undo: () => patch([...before.keys()], (m) => ({ ...m, folder: before.get(m.id) ?? "inbox" })),
    };
  };

  const actions = useMemo<Action<Mail>[]>(
    () => [
      { id: "reply", label: "Beantwoorden", glyph: "follow-up", keys: "r", applies: "one", section: "send", run: (t) => void notify.result(`Antwoord aan ${t[0].from} geopend`) },
      { id: "forward", label: "Doorsturen", glyph: "share", keys: "f", applies: "one", section: "send", run: (t) => void notify.result(`Bericht van ${t[0].from} klaargezet`) },
      { id: "archive", label: "Archiveren", glyph: "archive", keys: "e", section: "move", disabledReason: (t) => (t.every((m) => m.folder === "archive") ? "Staat al in het archief" : undefined), run: move("archive") },
      {
        id: "star",
        label: "Ster zetten",
        glyph: "star",
        keys: "s",
        section: "edit",
        run: (t) => {
          const on = !t.every((m) => m.starred);
          const before = new Map(t.map((m) => [m.id, m.starred]));
          patch([...before.keys()], (m) => ({ ...m, starred: on }));
          return { message: on ? "Ster gezet" : "Ster weggehaald", undo: () => patch([...before.keys()], (m) => ({ ...m, starred: before.get(m.id) ?? false })) };
        },
      },
      {
        id: "unread",
        label: "Ongelezen maken",
        glyph: "mail",
        keys: "u",
        section: "edit",
        run: (t) => {
          const before = new Map(t.map((m) => [m.id, m.unread]));
          patch([...before.keys()], (m) => ({ ...m, unread: true }));
          return { message: "Als ongelezen gemarkeerd", undo: () => patch([...before.keys()], (m) => ({ ...m, unread: before.get(m.id) ?? false })) };
        },
      },
      { id: "delete", label: "Verwijderen", glyph: "delete", keys: "delete", danger: true, safe: "undo", run: move("trash") },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patch],
  );

  const onOpen = useCallback((m: Mail) => patch([m.id], (x) => (x.unread ? { ...x, unread: false } : x)), [patch]);

  const compose = { id: "compose", label: "Bericht schrijven", glyph: "edit" as const, kind: "primary" as const, run: () => void notify.result("Nieuw concept klaargezet") };

  return (
    <>
      <HeaderSlot slot="actions">
        <HeaderAction action={compose} />
      </HeaderSlot>
      <Reader<Mail>
        label="Inbox"
        storageKey="gx-reader"
        sources={sources}
        source={source}
        onSource={(id) => setSource(id as SourceId)}
        rows={state === "ready" ? rows : []}
        getId={(m) => m.id}
        sender={(m) => m.from}
        subject={(m) => m.subject}
        preview={(m) => m.preview}
        at={(m) => m.at}
        unread={(m) => m.unread}
        attachment={(m) => !!m.attachment}
        query={query}
        onQuery={setQuery}
        noun={MAIL_NOUN}
        actions={actions}
        toolbar={["reply", "forward", "archive", "star", "delete"]}
        message={(m) => <MessageBody mail={m} />}
        onOpen={onOpen}
        openInitially
        state={state}
        skeletonRows={10}
        format={fmt}
        empty={{ title: query ? "Niets gevonden" : "Geen berichten" }}
        result={face(state as PanelState, { emptyTitle: "Geen berichten", retry: () => undefined, request: () => undefined, detail: "De mailserver weigerde het verzoek. Probeer het zo nog eens." })}
      />
    </>
  );
}
