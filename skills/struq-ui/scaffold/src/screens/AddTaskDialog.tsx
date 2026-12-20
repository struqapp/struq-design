// "Taak toevoegen": one dialog for the toolbar button, the "n" key, the palette and the empty face, so it is mounted once at
// the app root and opened through the addTaskOpen store. A title and an owner, nothing else: the rest is edited in the
// inspector right after, where the new task is already selected (D-254).
import { useEffect, useRef, useState } from "react";
import { Avatar, Button, Dialog, Field, dismissLabel, reportAction } from "@kit/components";
import { addTask } from "../domain/store";
import { ME, PEOPLE } from "../domain/model";
import { addTaskOpen, justAdded } from "../domain/ui";

export function AddTaskDialog({ onAdded }: { onAdded(): void }) {
  const open = addTaskOpen.use();
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState(ME);
  const [touched, setTouched] = useState(false);
  // Focus the title when the dialog opens: a ref and an effect that runs on `open` only. A callback ref that focuses would run on every
  // render and pull the caret back while the user types.
  const titleRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => titleRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const close = () => {
    addTaskOpen.set(false);
    setTitle("");
    setOwner(ME);
    setTouched(false);
  };
  const error = touched && !title.trim() ? "Geef de taak een titel" : null;
  const submit = () => {
    if (!title.trim()) {
      setTouched(true);
      return;
    }
    const { task, undo } = addTask(title.trim(), owner);
    close();
    onAdded();
    justAdded.set({ id: task.id, n: (justAdded.get()?.n ?? 0) + 1 });
    reportAction({ message: "Taak toegevoegd", undo });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && close()}
      title="Taak toevoegen"
      size="sm"
      footer={
        <>
          <Button variant="quiet" onClick={close}>{dismissLabel("Toevoegen")}</Button>
          <Button variant="primary" glyph="plus" onClick={submit}>Toevoegen</Button>
        </>
      }
    >
      <div className="add-form" onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && (e.preventDefault(), submit())}>
        <Field label="Titel" value={title} onChange={setTitle} onBlur={() => setTouched(true)} error={error} placeholder="Wat moet er gebeuren?" autoComplete="off" inputRef={(el) => { titleRef.current = el; }} />
        <div className="add-choices" role="group" aria-label="Eigenaar">
          {PEOPLE.map((p) => (
            <Button key={p.id} variant={p.id === owner ? "secondary" : "quiet"} className="pick-option" onClick={() => setOwner(p.id)}>
              <Avatar name={p.name} keyOf={p.id} />
              {p.name}
            </Button>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
