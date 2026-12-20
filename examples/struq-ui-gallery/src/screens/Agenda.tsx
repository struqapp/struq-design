// Screen F, "Agenda": a week of day columns and hours, today in the accent, a person filter and week navigation (D-269). On a phone it
// becomes a day view with a day strip. The clock is the frozen fixture clock, so the now line and "today" never move between runs.
import "./patterns.css";
import { useMemo, useState } from "react";
import { Avatar, HeaderAction, HeaderSlot, Sheet, WeekAgenda, notify, type AgendaEvent, type PanelState } from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { FIXTURE_NOW } from "@kit/fixtures";
import { fmt } from "../app/fmt";
import { APPOINTMENTS, PEOPLE, STRESS_APPOINTMENTS } from "./patternsData";
import { face } from "./shared";

export const AGENDA_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "unreachable", "unauthorised", "rejected"];

export function Agenda() {
  const fixture = useScreenFixture(AGENDA_FIXTURES);
  const events = useMemo<readonly AgendaEvent[]>(() => (fixture === "stress" ? STRESS_APPOINTMENTS : fixture === "empty" ? [] : APPOINTMENTS), [fixture]);
  const [open, setOpen] = useState<AgendaEvent | null>(null);

  const state: "ready" | "loading" | "unreachable" | "unauthorised" | "rejected" =
    fixture === "loading" ? "loading" : fixture === "unreachable" ? "unreachable" : fixture === "unauthorised" ? "unauthorised" : fixture === "rejected" ? "rejected" : "ready";

  const make = { id: "make", label: "Afspraak maken", glyph: "plus" as const, kind: "primary" as const, run: () => void notify.result("Nieuwe afspraak klaargezet") };
  const names = open ? open.people.map((id) => PEOPLE.find((p) => p.id === id)).filter((p): p is (typeof PEOPLE)[number] => !!p) : [];

  return (
    <>
      <HeaderSlot slot="actions">
        <HeaderAction action={make} />
      </HeaderSlot>
      <WeekAgenda
        label="Agenda"
        events={state === "ready" ? events : []}
        people={PEOPLE}
        now={FIXTURE_NOW}
        format={fmt}
        onOpen={setOpen}
        state={state}
        empty={{ title: "Geen afspraken deze week" }}
        result={face(state as PanelState, { emptyTitle: "Geen afspraken", retry: () => undefined, request: () => undefined, detail: "De agenda kon niet worden opgehaald. Probeer het zo nog eens." })}
      />
      <Sheet
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.title ?? ""}
        description={open ? `${fmt.when(open.start)} tot ${fmt.time(open.end)}` : undefined}
      >
        {open ? (
          <ul className="gx-people">
            {names.map((p) => (
              <li key={p.id}>
                <Avatar name={p.name} keyOf={p.id} kind="person" size={32} />
                <span className="t-body">{p.name}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </Sheet>
    </>
  );
}
