// Screen E, "Klanten": entity cards when there is no table to scan (D-269). A short "Wacht op jou" table sits on top, as the reference CRM's
// documents screen has it, then the grid of cards. Cards per row come from the canvas's own width. A card opens a sheet with its facts.
import "./patterns.css";
import { useCallback, useMemo, useState } from "react";
import {
  EntityCards, HeaderAction, HeaderSlot, Mark, NextList, NextRow, Sheet, Skeleton, lineOf, notify, type Action, type PanelState,
} from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { meanings } from "../app/registry";
import { fmt } from "../app/fmt";
import { CLIENTS, STRESS_CLIENTS, WAITING, type Client } from "./patternsData";
import { face } from "./shared";

export const CLIENTS_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "unreachable", "unauthorised", "rejected"];

const FILE_NOUN = { one: "bestand", other: "bestanden" };
const CLIENT_NOUN = { one: "klant", other: "klanten" };
const WAIT_NOUN = { one: "taak", other: "taken" };
const WAIT_ROWS = 4;

const seedFor = (fixture: FixtureId): readonly Client[] => (fixture === "stress" ? STRESS_CLIENTS : fixture === "empty" ? [] : CLIENTS);

/** The "Wacht op jou" box while it loads: the same title row and the same rows, as bars (D-091). */
function WaitTwin({ rows }: { rows: number }) {
  return (
    <section className="nx" aria-hidden="true">
      <h3 className="t-heading nx-title">
        <Skeleton inline="9rem" block={lineOf("heading")} />
      </h3>
      <div className="nx-box" style={{ blockSize: `calc(var(--row-h) * ${rows} + var(--hairline))` }}>
        {Array.from({ length: rows }, (_, i) => (
          <div className="fit-row" key={i}>
            <Skeleton inline="55%" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function Klanten() {
  const fixture = useScreenFixture(CLIENTS_FIXTURES);
  const seed = useMemo(() => seedFor(fixture), [fixture]);
  const [edit, setEdit] = useState<{ fixture: FixtureId; list: readonly Client[] } | null>(null);
  const clients = edit && edit.fixture === fixture ? edit.list : seed;
  const [open, setOpen] = useState<Client | null>(null);

  const state: "ready" | "loading" | "unreachable" | "unauthorised" | "rejected" =
    fixture === "loading" ? "loading" : fixture === "unreachable" ? "unreachable" : fixture === "unauthorised" ? "unauthorised" : fixture === "rejected" ? "rejected" : "ready";

  const set = useCallback(
    (list: readonly Client[]) => setEdit({ fixture, list }),
    [fixture],
  );

  const actions = useMemo<Action<Client>[]>(() => {
    const remove = (label: (n: number) => string) => (targets: readonly Client[]) => {
      const gone = new Set(targets.map((c) => c.id));
      const before = clients;
      set(before.filter((c) => !gone.has(c.id)));
      return { message: label(targets.length), undo: () => set(before) };
    };
    return [
      { id: "message", label: "Bericht sturen", glyph: "mail", keys: "m", applies: "one", section: "send", run: (t) => void notify.result(`Bericht aan ${t[0].name} klaargezet`) },
      { id: "file", label: "Bestand toevoegen", glyph: "plus", keys: "a", applies: "one", section: "create", run: (t) => void notify.result(`Bestand toegevoegd aan ${t[0].name}`) },
      { id: "archive", label: "Archiveren", glyph: "archive", keys: "e", section: "move", run: remove((n) => (n > 1 ? `${n} klanten gearchiveerd` : "Klant gearchiveerd")) },
      { id: "delete", label: "Verwijderen", glyph: "delete", keys: "delete", danger: true, safe: "undo", run: remove((n) => (n > 1 ? `${n} klanten verwijderd` : "Klant verwijderd")) },
    ];
  }, [clients, set]);

  const byName = useMemo(() => new Map(clients.map((c) => [c.name, c])), [clients]);
  const waiting = (fixture === "stress" ? WAITING : WAITING.slice(0, WAIT_ROWS)).filter((w) => state === "ready");
  const showWait = state === "loading" || waiting.length > 0;
  const add = { id: "add", label: "Klant toevoegen", glyph: "plus" as const, kind: "primary" as const, run: () => void notify.result("Nieuwe klant klaargezet") };

  return (
    <div className="gx-clients">
      <HeaderSlot slot="actions">
        <HeaderAction action={add} />
      </HeaderSlot>

      {showWait ? (
        <div className="gx-wait s-1">
          {state === "loading" ? (
            <WaitTwin rows={WAIT_ROWS} />
          ) : (
            <NextList
              title="Wacht op jou"
              glyph="user"
              items={waiting}
              noun={WAIT_NOUN}
              row={(w) => (
                <NextRow
                  title={w.what}
                  meta={w.client}
                  trailing={<Mark meaning={w.state} />}
                  onClick={() => {
                    const c = byName.get(w.client);
                    if (c) setOpen(c);
                  }}
                />
              )}
            />
          )}
        </div>
      ) : null}

      <section className="gx-clients-all" aria-label="Alle klanten">
        <h2 className="t-heading gx-clients-title">
          <span>Alle klanten</span>
          {state === "ready" && clients.length ? <span className="t-meta t-num">{fmt.counted(clients.length, CLIENT_NOUN)}</span> : <span className="t-meta t-num">&nbsp;</span>}
        </h2>
        <EntityCards<Client>
          label="Klanten"
          rows={state === "ready" ? clients : []}
          getId={(c) => c.id}
          name={(c) => c.name}
          meta={(c) => fmt.counted(c.files, FILE_NOUN)}
          date={(c) => c.at}
          states={(c) => c.states}
          actions={actions}
          onOpen={setOpen}
          state={state}
          skeletonCards={Math.min(12, Math.max(8, clients.length))}
          format={fmt}
          empty={{ title: "Nog geen klanten", action: { label: "Klant toevoegen", glyph: "plus", run: add.run } }}
          result={face(state as PanelState, { emptyTitle: "Nog geen klanten", retry: () => undefined, request: () => undefined, detail: "De klantenlijst kon niet worden opgehaald. Probeer het zo nog eens." })}
        />
      </section>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open?.name ?? ""} description={open ? `Laatst bijgewerkt op ${fmt.date(open.at)}` : undefined}>
        {open ? (
          <dl className="gx-summary">
            <div><dt className="t-meta">Bestanden</dt><dd className="t-body">{fmt.counted(open.files, FILE_NOUN)}</dd></div>
            <div>
              <dt className="t-meta">Status</dt>
              <dd className="t-body gx-marks">{open.states.length ? open.states.map((s) => <Mark key={s} meaning={s} />) : meanings.unknown.word.nl}</dd>
            </div>
          </dl>
        ) : null}
      </Sheet>
    </div>
  );
}
