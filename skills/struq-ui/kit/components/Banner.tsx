// struq-ui kit: components/Banner.tsx
// Implements D-092 (a banner never pushes: it is an overlay over the canvas top margin, and the slot is always mounted so
// its appearing moves nothing), D-248 (a banner overlays the canvas top margin instead of reserving a row), D-251 (say a
// failure once) and D-125, D-015 (the meaning's own glyph, never colour alone). See references/states-and-components.md
// section 3 and references/layout-stability.md.
//
// One Banner says that the whole screen cannot be reached or is out of date. The panels below it keep their last known
// data on screen (never a ResultFace per panel, never "Geen verbinding" repeated in every section), so the user still sees
// the numbers and knows from one line how old they are. A panel fails on its own (ResultFace) only when that panel alone
// has no data to show.

import type { ReactNode } from "react";
import { Mark } from "./StatusGlyph";
import { Tooltip } from "./Tooltip";

/** The meanings a whole-screen condition can have: all registry statuses in kitMeanings. */
export type BannerMeaning = "unreachable" | "stale" | "unauthorised" | "rejected";

export type BannerProps = {
  /** The glyph and the tone: unreachable (default), stale, unauthorised or rejected. */
  meaning?: BannerMeaning;
  /**
   * The one line, leading with what matters and then the cause: "Gegevens van 14:05, geen verbinding". Pass null or
   * nothing while all is well: the slot stays mounted and empty, so a banner that appears pushes nothing.
   */
  children?: string | ReactNode | null;
};

/**
 * Mount it as the first child of the page (the `.page` canvas wrapper that AppShell renders) on every screen that can be
 * unreachable or stale, and pass the text only while it applies. It sits in the page's top margin, which reserves its
 * height from the moment the slot exists; it is one line, cut with an ellipsis, and the full text stays in the accessible
 * name and in a hover tooltip. It is status, not a control, so it is no tab stop.
 */
export function Banner({ meaning = "unreachable", children }: BannerProps) {
  const text = typeof children === "string" && children ? children : null;
  return (
    <div className="banner" role="status" aria-label={text ?? undefined} data-on={children ? "" : undefined} data-meaning={children ? meaning : undefined}>
      {children ? (
        <>
          <Mark meaning={meaning} showWord={false} />
          {text ? (
            <Tooltip content={text}>
              <span className="t-meta banner-text">{text}</span>
            </Tooltip>
          ) : (
            <span className="t-meta banner-text">{children}</span>
          )}
        </>
      ) : null}
    </div>
  );
}
