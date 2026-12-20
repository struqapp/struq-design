// struq-ui kit: components/changed.ts
// Implements D-180: a changed row or value is marked once. The selected ground fades in at micro, holds 1000ms, and
// fades out at travel; under reduced motion it holds and cuts. A refresh with no change marks nothing, the first
// paint marks nothing, and a value that arrives after unknown or loading is a first load, not a change.
// The paint lives in kit.css on [data-changed]; this hook only decides when.

import { useEffect, useRef, useState } from "react";
import { changedHoldMs } from "../motion";

/**
 * True for changedHoldMs after `signature` changes from one known value to another. Pass a primitive or a string key
 * of the row. `null` and `undefined` mean unknown: a change from or to them is not marked.
 */
export function useChangedMark(signature: string | number | boolean | null | undefined): boolean {
  const previous = useRef(signature);
  const [marked, setMarked] = useState(false);
  useEffect(() => {
    const was = previous.current;
    previous.current = signature;
    if (Object.is(was, signature) || was == null || signature == null) return;
    setMarked(true);
    const t = setTimeout(() => setMarked(false), changedHoldMs);
    return () => clearTimeout(t);
  }, [signature]);
  return marked;
}

/** The attribute a marked element carries. Pair it with the `changed` class from kit.css. */
export const changedAttr = (marked: boolean): { "data-changed"?: "" } => (marked ? { "data-changed": "" } : {});

/**
 * The keys of rows whose signature changed since the last render (D-180). A new key is not a change, a removed key is
 * gone, and a row that only moved because its neighbour left is not marked: the comparison is by key, never by slot.
 * Each marked key is held for changedHoldMs.
 */
export function useChangedKeys<T>(items: readonly T[], keyOf: (item: T) => string, signatureOf: (item: T) => string): ReadonlySet<string> {
  const seen = useRef<Map<string, string> | null>(null);
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const next = new Map(items.map((it) => [keyOf(it), signatureOf(it)] as const));
    const before = seen.current;
    seen.current = next;
    if (!before) return;
    const changed = [...next].filter(([k, sig]) => before.has(k) && before.get(k) !== sig).map(([k]) => k);
    if (!changed.length) return;
    setMarked((m) => new Set([...m, ...changed]));
    const t = setTimeout(() => setMarked((m) => new Set([...m].filter((k) => !changed.includes(k)))), changedHoldMs);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
  return marked;
}
