// struq-ui kit: components/ObjectHead.tsx
// Implements D-234 (on an object view the object's title leads the content in the display role, with at most 3 meta
// chips above it, and the shell header's title slot stays empty) and D-225 (the lede sits on the reading measure).
// ObjectHead is the page's h1: while it is mounted the AppShell leaves its own title slot empty, so there is one h1.

import { Children, useLayoutEffect, type ReactNode } from "react";
import { isDev } from "../env";
import { useShell } from "./AppShell";

export type ObjectHeadProps = {
  /** At most 3 Chips. */
  chips?: ReactNode;
  title: string;
  lede?: string;
};

export function ObjectHead({ chips, title, lede }: ObjectHeadProps) {
  const shell = useShell();
  const setObjectView = shell?.setObjectView;
  useLayoutEffect(() => {
    setObjectView?.(true);
    return () => setObjectView?.(false);
  }, [setObjectView]);
  if (isDev && Children.count(chips) > 3) throw new Error(`ObjectHead "${title}": ${Children.count(chips)} chips exceeds 3 (D-234)`);
  return (
    <header className="object-head" data-object-head="">
      {chips ? <div className="object-chips">{chips}</div> : null}
      <h1 className="object-title t-display">{title}</h1>
      {lede ? <p className="object-lede t-body">{lede}</p> : null}
    </header>
  );
}
