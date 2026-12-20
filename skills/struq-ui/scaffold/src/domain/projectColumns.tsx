// REPLACE WITH YOUR DOMAIN. The columns of the second list, "Projecten". Same rules as columns.tsx: numbers right-aligned and
// tabular, every status through the registry, widths as tokens, priority 1 always, 2 and 3 step out as the list narrows. The same
// row anatomy (D-260): the name in strong with one meta fact beside it (its key), the status as glyph and word, the next fact with
// its date in meta (the end date), the owner as an avatar.
import type { ListColumn, ListStatusColumn } from "@kit/components";
import { OwnerFace } from "./columns";
import { daysUntil, dueText } from "./due";
import { PROJECT_STATUSES, isOpen, personName, type Project } from "./model";
import { useTasks } from "./store";
import { dayText, fmt } from "../app/fmt";

export const projectStatusColumn: ListStatusColumn<Project> = {
  header: "Status",
  meaning: (p) => p.status,
  sortValue: (p) => PROJECT_STATUSES.indexOf(p.status),
};

/** The open tasks of a project, counted from the same tasks the task list shows (one source, D-017). */
export const useOpenCounts = (): ReadonlyMap<string, number> => {
  const tasks = useTasks();
  const counts = new Map<string, number>();
  for (const t of tasks) if (isOpen(t)) counts.set(t.project, (counts.get(t.project) ?? 0) + 1);
  return counts;
};

/** The end date as a row shows it: in words, with the date in meta beside it when the words are relative. */
function EndFact({ project }: { project: Project }) {
  if (project.due === null) return null;
  const relative = Math.abs(daysUntil(project.due)) < 7;
  return (
    <span className="cell-due cell-next">
      <span>{dueText(project.due)}</span>
      {relative ? <span className="t-meta cell-next-date">{dayText(project.due)}</span> : null}
    </span>
  );
}

export const projectColumns = (counts: ReadonlyMap<string, number>): readonly ListColumn<Project>[] => [
  {
    id: "name",
    header: "Naam",
    primary: true,
    width: 5,
    cell: (p) => (
      <span className="lv-title">
        <span className="t-strong lv-title-text">{p.name}</span>
        <span className="t-meta lv-title-meta">{p.key}</span>
      </span>
    ),
    text: (p) => p.name,
    sortValue: (p) => p.name,
  },
  { id: "due", header: "Einddatum", width: "11.5rem", priority: 2, cell: (p) => <EndFact project={p} />, sortValue: (p) => p.due },
  { id: "open", header: "Open taken", numeric: true, width: "7rem", priority: 3, cell: (p) => fmt.int(counts.get(p.id) ?? 0), sortValue: (p) => counts.get(p.id) ?? 0 },
  { id: "lead", header: "Eigenaar", width: "5rem", priority: 2, cell: (p) => <OwnerFace owner={p.lead} />, sortValue: (p) => personName(p.lead) },
];
