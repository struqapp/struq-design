// struq-ui kit: components/Kbd.tsx
// A keycap: height 20, radius xs, the mono face. The only mono in the UI besides code and ids (D-050, D-064).

import type { ReactNode } from "react";

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
