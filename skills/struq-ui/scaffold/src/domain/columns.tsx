// REPLACE WITH YOUR DOMAIN. The list's columns and how one task reads in a row (D-054: numbers right-aligned and tabular, every
// status through the registry, never a colour of the screen's own). Widths are tokens, never pixels. Priority 1 columns always
// show; 2 steps out when the list is narrower than 40rem, 3 below 56rem, so an open inspector never squeezes the title.
// A row says three things in one line (D-260): the title in strong with one meta fact beside it (the project), the status as glyph
// and word, the next fact with its date in meta (the deadline), then the owner as an avatar. Row actions appear at the row's end
// on hover (the actions marked `quick`), beside the row menu.

import { Avatar, Mark, Tooltip, type ListColumn, type ListStatusColumn } from "@kit/components";
import { daysUntil, dueText } from "./due";
import { firstName, isOpen, personName, STATUSES, type Task } from "./model";
import { dayText } from "../app/fmt";
import { projectName, useProjects } from "./projectStore";

export const statusColumn: ListStatusColumn<Task> = {
  header: "Status",
  meaning: (t) => t.status,
  sortValue: (t) => STATUSES.indexOf(t.status),
};

const rank = { high: 0, normal: 1, low: 2 } as const;

/** The deadline as a row shows it: the late glyph for an open task past its date, then the words. */
export function DueCell({ task }: { task: Task }) {
  if (task.due === null) return null;
  const late = isOpen(task) && daysUntil(task.due) < 0;
  return (
    <span className="cell-due">
      {late ? <Mark meaning="late" showWord={false} /> : null}
      <span>{dueText(task.due)}</span>
    </span>
  );
}

/** The next fact of a row: the deadline in words, and its date in meta beside it when the words are relative ("morgen", "28 dec"). */
export function NextFact({ task }: { task: Task }) {
  if (task.due === null) return null;
  const late = isOpen(task) && daysUntil(task.due) < 0;
  const relative = Math.abs(daysUntil(task.due)) < 7;
  return (
    <span className="cell-due cell-next" data-late={late ? "" : undefined}>
      {late ? <Mark meaning="late" showWord={false} /> : null}
      <span>{dueText(task.due)}</span>
      {relative ? <span className="t-meta cell-next-date">{dayText(task.due)}</span> : null}
    </span>
  );
}

/** The title in strong with one meta fact beside it: the project. The meta gives way first (lists.css), then the title. */
export function TitleCell({ task }: { task: Task }) {
  return (
    <span className="lv-title">
      <span className="t-strong lv-title-text">{task.title}</span>
      <span className="t-meta lv-title-meta"><ProjectCell id={task.project} /></span>
    </span>
  );
}

/** The name of a task's project. Reads the project list, so a renamed project shows its new name in every row. */
export function ProjectCell({ id }: { id: string }) {
  useProjects();
  return <>{projectName(id)}</>;
}

export function OwnerCell({ owner }: { owner: string }) {
  return (
    <span className="cell-person">
      <Avatar name={personName(owner)} keyOf={owner} />
      <span className="cell-person-name">{firstName(owner)}</span>
    </span>
  );
}

/** The owner as an avatar with their name in the tooltip: a row has room for a face, not a name, once the inspector is open. */
export const OwnerFace = ({ owner }: { owner: string }) => <OwnerTip owner={owner} />;

export function PriorityCell({ task }: { task: Task }) {
  return task.priority === "normal" ? null : <Mark meaning={`priority-${task.priority}`} />;
}

export const columns: readonly ListColumn<Task>[] = [
  { id: "title", header: "Titel", primary: true, width: 5, cell: (t) => <TitleCell task={t} />, text: (t) => t.title, sortValue: (t) => t.title },
  { id: "due", header: "Deadline", width: "11.5rem", priority: 2, cell: (t) => <NextFact task={t} />, sortValue: (t) => t.due },
  {
    id: "priority",
    header: "Prioriteit",
    width: "5rem",
    priority: 3,
    cell: (t) => <PriorityCell task={t} />,
    sortValue: (t) => rank[t.priority],
  },
  { id: "owner", header: "Eigenaar", width: "5rem", priority: 2, cell: (t) => <OwnerFace owner={t.owner} />, sortValue: (t) => personName(t.owner) },
];

/** Names an owner avatar for the one place a bare avatar shows. */
export const OwnerTip = ({ owner }: { owner: string }) => (
  <Tooltip content={personName(owner)}>
    <span>
      <Avatar name={personName(owner)} keyOf={owner} />
    </span>
  </Tooltip>
);
