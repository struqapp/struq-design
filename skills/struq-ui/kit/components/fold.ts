// struq-ui kit: components/fold.ts
// The header fold level as context (D-101): 0 labelled actions, 1 icon-only actions with tooltips, 2 tabs on a second
// row. Controls inside the header read it to decide whether they need a tooltip; the layout itself folds in CSS from
// data-fold on the header, so a fold never waits for React.

import { createContext, useContext } from "react";

export type Fold = 0 | 1 | 2;

export const FoldContext = createContext<Fold>(0);

/** The current fold level; 0 outside a header. */
export const useFold = (): Fold => useContext(FoldContext);
