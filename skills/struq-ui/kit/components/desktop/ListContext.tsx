// struq-ui kit: components/desktop/ListContext.tsx
// Implements D-260 (a list screen carries context above the list: a band of up to four figures, each with a meter or a spark
// and a one-line caption, and on a tall canvas a short next-actions list) on top of D-254 (the list fills the canvas and scrolls
// inside it), D-092 and D-099 (nothing shifts: both parts stay mounted, a part that does not fit leaves the flow and is not
// drawn, so showing or hiding it never moves the list under it) and D-253 (compact on a fine pointer).
// The rule is one number: the list always keeps LIST_MIN_ROWS rows. ListInspector measures what its workspace has left over
// after the toolbar, the column header and those rows, and hands it down as `room`; this component measures its two parts and
// draws the band when it fits, and the next-actions list too when both fit. A short window shows the list alone, a tall one
// shows the full picture. The figures are a KpiBand and the next actions a NextList; this file only decides what fits.

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { desktopCopy } from "./copy";
import { useLocale } from "../util";

/** The list never shows fewer rows than this because of its context. At 1280 x 800 the context yields before the list does. */
export const LIST_MIN_ROWS = 8;

const RoomContext = createContext<number>(Number.POSITIVE_INFINITY);

/** ListInspector provides it: the px the context above the toolbar may take. Infinity outside a ListInspector. */
export const ListRoomProvider = RoomContext.Provider;
export const useListRoom = (): number => useContext(RoomContext);

export type ListContextProps = {
  /** The figures: a KpiBand of up to four cells. Drawn first, and whenever there is room for it. */
  band?: ReactNode;
  /** The next actions: a NextList. Drawn only when the band and this both fit. */
  next?: ReactNode;
};

export function ListContext({ band, next }: ListContextProps) {
  const t = desktopCopy[useLocale()];
  const room = useListRoom();
  const bandEl = useRef<HTMLDivElement>(null);
  const nextEl = useRef<HTMLDivElement>(null);
  // Natural heights of both parts, measured even while a part is not drawn (it is out of the flow, not unmounted).
  const [size, setSize] = useState({ band: 0, next: 0 });
  useLayoutEffect(() => {
    const read = () => setSize((s) => {
      const b = Math.ceil(bandEl.current?.getBoundingClientRect().height ?? 0);
      const n = Math.ceil(nextEl.current?.getBoundingClientRect().height ?? 0);
      return s.band === b && s.next === n ? s : { band: b, next: n };
    });
    read();
    // A later change is applied in the frame it is seen, before paint, so the decision never flips after the first frame.
    const ro = new ResizeObserver(() => flushSync(read));
    if (bandEl.current) ro.observe(bandEl.current);
    if (nextEl.current) ro.observe(nextEl.current);
    return () => ro.disconnect();
  }, [band, next]);

  const showBand = !!band && room >= size.band;
  const showNext = !!next && showBand && room >= size.band + size.next;
  return (
    <div className="ws-context" data-list-context="" data-band={showBand ? "" : undefined} data-next={showNext ? "" : undefined} role="region" aria-label={t.contextLabel}>
      {band ? (
        <div ref={bandEl} className="lc-part lc-band" data-part="band" data-hidden={showBand ? undefined : ""} aria-hidden={showBand ? undefined : true} inert={!showBand}>
          {band}
        </div>
      ) : null}
      {next ? (
        <div ref={nextEl} className="lc-part lc-next" data-part="next" data-hidden={showNext ? undefined : ""} aria-hidden={showNext ? undefined : true} inert={!showNext}>
          {next}
        </div>
      ) : null}
    </div>
  );
}
