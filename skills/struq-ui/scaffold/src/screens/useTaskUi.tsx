// The three small dialogs a task action may open (who gets it, when it is due, which project it moves to) and the jump to a project,
// as one hook, so the list screen and the record page register the same actions with the same behaviour (D-255): each says
// `const { ui, dialogs } = useTaskUi()`, passes `ui` to taskActions and renders `dialogs` once.
import { useMemo, useState, type ReactNode } from "react";
import { Avatar } from "@kit/components";
import { assignTasks, DUE_CHOICES, moveTasks, rescheduleTasks, type TaskUi } from "../domain/actions";
import { showProject } from "../domain/links";
import { PEOPLE, type Task } from "../domain/model";
import { useProjects } from "../domain/projectStore";
import { addTaskOpen } from "../domain/ui";
import { useRoute } from "../app/router";
import { PickDialog } from "./PickDialog";

export function useTaskUi(): { ui: TaskUi; dialogs: ReactNode } {
  const [, go] = useRoute();
  const projects = useProjects();
  const [assigning, setAssigning] = useState<readonly Task[] | null>(null);
  const [rescheduling, setRescheduling] = useState<readonly Task[] | null>(null);
  const [moving, setMoving] = useState<readonly Task[] | null>(null);

  const ui = useMemo<TaskUi>(
    () => ({
      assign: setAssigning,
      reschedule: setRescheduling,
      moveTo: setMoving,
      showProject: (t) => go(showProject(t.project)),
      add: () => addTaskOpen.set(true),
    }),
    [go],
  );

  const ownerOptions = PEOPLE.map((p) => ({ id: p.id, label: p.name, lead: <Avatar name={p.name} keyOf={p.id} />, current: assigning?.length === 1 && assigning[0].owner === p.id }));
  const projectOptions = projects.map((p) => ({ id: p.id, label: p.name, current: moving?.length === 1 && moving[0].project === p.id }));

  const dialogs = (
    <>
      <PickDialog open={assigning !== null} title="Eigenaar toewijzen" options={ownerOptions} onPick={(id) => assigning && assignTasks(assigning, id)} onClose={() => setAssigning(null)} />
      <PickDialog
        open={rescheduling !== null}
        title="Deadline verzetten"
        options={DUE_CHOICES.map((c) => ({ id: c.id, label: c.label }))}
        onPick={(id) => rescheduling && rescheduleTasks(rescheduling, DUE_CHOICES.find((c) => c.id === id)?.days ?? null)}
        onClose={() => setRescheduling(null)}
      />
      <PickDialog
        open={moving !== null}
        title="Naar project verplaatsen"
        options={projectOptions}
        onPick={(id) => moving && moveTasks(moving, id, projects.find((p) => p.id === id)?.name ?? "het project")}
        onClose={() => setMoving(null)}
      />
    </>
  );
  return { ui, dialogs };
}
