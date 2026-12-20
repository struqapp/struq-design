// struq-ui kit: components/desktop/sort.ts
// Implements D-255 (a list is keyboard-first: a header click sorts, mod+shift+S cycles the sort) with the usual three
// header states: ascending, descending, and back to the list's own order (a third click clears, so the user can always
// return to the source order). Rows with no value sort last in both directions (D-015: an unknown is never zero). The
// comparison is locale aware and numeric, so "Taak 2" comes before "Taak 10".

export type ListSort = { id: string; dir: "asc" | "desc" } | null;

export type SortValue = string | number | null | undefined;

const collator = new Intl.Collator("nl", { numeric: true, sensitivity: "base" });

/** The next sort after a click on the header of `id`: ascending, then descending, then none. */
export function clickSort(sort: ListSort, id: string): ListSort {
  if (!sort || sort.id !== id) return { id, dir: "asc" };
  return sort.dir === "asc" ? { id, dir: "desc" } : null;
}

/** The next sort for the key: every sortable column ascending then descending in turn, then none. */
export function cycleSort(sort: ListSort, ids: readonly string[]): ListSort {
  if (ids.length === 0) return null;
  if (!sort) return { id: ids[0], dir: "asc" };
  if (sort.dir === "asc") return { id: sort.id, dir: "desc" };
  const i = ids.indexOf(sort.id);
  return i < 0 || i === ids.length - 1 ? null : { id: ids[i + 1], dir: "asc" };
}

/** A sorted copy. `valueOf` reads the sort value of a row for the sorted column; without a sort the rows keep their order. */
export function sortRows<T>(rows: readonly T[], sort: ListSort, valueOf: (id: string) => ((row: T) => SortValue) | undefined): readonly T[] {
  const read = sort ? valueOf(sort.id) : undefined;
  if (!sort || !read) return rows;
  const sign = sort.dir === "asc" ? 1 : -1;
  return rows
    .map((row, i) => ({ row, i, v: read(row) }))
    .sort((a, b) => {
      const an = a.v === null || a.v === undefined;
      const bn = b.v === null || b.v === undefined;
      if (an || bn) return an && bn ? a.i - b.i : an ? 1 : -1;
      const c = typeof a.v === "number" && typeof b.v === "number" ? a.v - b.v : collator.compare(String(a.v), String(b.v));
      return c !== 0 ? c * sign : a.i - b.i;
    })
    .map((x) => x.row);
}
