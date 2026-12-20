// Pieces the screens share: the reserved banner row, loading twins, and the face a failed panel shows.
import { lineOf, Mark, Skeleton, Tooltip, type PanelProps, type PanelState } from "@kit/components";

/**
 * The banner slot is always there, empty or full, and sits in the page's reserved top padding, so a banner that appears
 * pushes nothing down (D-092, D-099). One line: the text leads with what matters, the cause follows, and the full text
 * stays in the accessible name and in a hover tooltip when it is cut short. It is status, not a control, so it is no
 * tab stop: a screen reader hears the full text from the name.
 */
export function BannerRow({ meaning, children }: { meaning: "unreachable" | "stale"; children?: string | null }) {
  return (
    <div className="gx-banner" role="status" aria-label={children || undefined} data-on={children ? "" : undefined}>
      {children ? (
        <>
          <Mark meaning={meaning} showWord={false} />
          <Tooltip content={children}>
            <span className="t-meta gx-banner-text">{children}</span>
          </Tooltip>
        </>
      ) : null}
    </div>
  );
}

/** A twin of the 4 cell band: the same grid, bars where the text will be (D-091). */
export function BandTwin() {
  return (
    <div className="key-row" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div className="key-cell" key={i}>
          <Skeleton inline="55%" block={lineOf("meta")} />
          <Skeleton inline="70%" block={lineOf("figure")} />
          <Skeleton inline="45%" block={lineOf("meta")} />
          <Skeleton inline="60%" block={lineOf("meta")} />
        </div>
      ))}
    </div>
  );
}

/** The skeleton twin of a CapacityBar inside a Panel: the legend line and the bar, nothing taller (D-092). */
export function CapacityTwin() {
  return (
    <div className="capacity" aria-hidden="true">
      <Skeleton inline="60%" block={lineOf("meta")} />
      <Skeleton inline="100%" block="var(--size-capacity-bar)" radius="sm" />
    </div>
  );
}

export function ChartTwin({ height }: { height: number }) {
  return (
    <div className="panel-pad" aria-hidden="true">
      <Skeleton inline="40%" block={lineOf("meta")} />
      <div style={{ blockSize: height, marginBlockStart: "var(--space-3)" }}>
        <Skeleton inline="100%" block="100%" radius="sm" />
      </div>
    </div>
  );
}

type Face = NonNullable<PanelProps["result"]>;

/** The face for a failed or empty panel, with the copy of the screen's own words (D-125). */
export function face(state: PanelState, o: { emptyTitle: string; emptyAction?: Face["action"]; retry: () => void; request: () => void; detail?: string }): Face | undefined {
  switch (state) {
    case "empty": return { title: o.emptyTitle, action: o.emptyAction };
    case "unreachable": return { action: { label: "Opnieuw proberen", glyph: "retry", run: o.retry } };
    case "unauthorised": return { title: "Geen toegang tot deze omgeving", action: { label: "Toegang aanvragen", glyph: "lock", run: o.request } };
    case "rejected": return { detail: o.detail, action: { label: "Opnieuw proberen", glyph: "retry", run: o.retry } };
    default: return undefined;
  }
}
