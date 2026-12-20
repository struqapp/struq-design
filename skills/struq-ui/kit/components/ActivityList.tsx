// struq-ui kit: components/ActivityList.tsx
// Implements D-260 (the inspector and the record page show what happened to an object as a short activity list: who, what, when) with
// D-092 (a row is at least one row tall and the text beside the avatar never pushes the time) and D-097 (never a silent cut: a long event
// wraps to two lines before it ends in an ellipsis, so "Systeem ontving de betaling via iDEAL en markeerde de bestelling" stays readable).
// D-265: a line is one run at body weight, the actor in ink and the rest in muted ink; nothing is bold.
// The list is newest first as the caller gives it; a caller that shows only the latest few passes `limit`, and a full view is its own tab.

import { Avatar } from "./Avatar";
import { cx } from "./util";
import { useFormat } from "./useFormat";

export type ActivityEvent = {
  id: string;
  /** Who did it, in full: it names the avatar. */
  name: string;
  /** What the avatar's colour is keyed on, when it is not the name (an id). */
  keyOf?: string;
  /** The actor's lead word before the text, in ink. Default: the first word of `name`. */
  lead?: string;
  /** What happened, after the lead: "ontving de betaling". At most two lines are drawn; the rest ends in an ellipsis. */
  text: string;
  at: Date | number | string;
};

export type ActivityListProps = {
  events: readonly ActivityEvent[];
  /** Show only the latest few. */
  limit?: number;
  /** The time cell. Default: relative time in a sentence ("5 minuten geleden", then a date), the formatter of the active locale. */
  time?(at: Date): string;
  /** The list's accessible name. */
  label?: string;
  className?: string;
};

export function ActivityList({ events, limit, time, label, className }: ActivityListProps) {
  const f = useFormat();
  const when = time ?? f.since;
  const shown = limit ? events.slice(0, limit) : events;
  return (
    <ol className={cx("activity", className)} aria-label={label} data-activity="">
      {shown.map((e) => (
        <li key={e.id} className="activity-event">
          <Avatar name={e.name} keyOf={e.keyOf} />
          <span className="activity-text">
            <span className="activity-actor">{e.lead ?? e.name.split(" ")[0]}</span> {e.text}
          </span>
          <span className="t-meta t-num activity-time">{when(new Date(e.at))}</span>
        </li>
      ))}
    </ol>
  );
}
