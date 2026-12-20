// struq-ui kit: download.ts
// Implements D-144 (a toast only for a result out of view) and D-092 (a pending button keeps its label and width) for the one
// thing every back office does: hand the user a file it generated (an invoice PDF, a CSV export). Four parts:
//
//   fileName(...)     the one file name pattern, so every app names its files the same way
//   saveFile(...)     the browser or webview save, from a Blob or a string. No toast: it is the bare save.
//   download(req)     the same save with the toast rule, as a plain function: an Action.run, a key handler or a menu item calls it
//                     where a hook cannot be used. It returns whether the file saved.
//   useDownload()     a button's version: `pending` for the button (one download at a time per button), then the same rule
//
// The toast rule is one rule for both: the file is named in a toast only when it saves somewhere the user cannot see, and a failure
// is always a toast with a retry.
//
//   const dl = useDownload();
//   <Button glyph="download" pending={dl.pending} onClick={() => dl.run({
//     name: fileName({ kind: "factuur", parts: [order.number], ext: "pdf" }),
//     make: () => renderInvoice(order),               // sync or async, returns a Blob or a string
//   })}>Factuur downloaden</Button>
//
//   // inside an Action (no hook there):
//   { id: "invoice", label: "Factuur downloaden", glyph: "download", applies: "one",
//     run: ([order]) => void download({ name: fileName({ kind: "factuur", parts: [order.number], ext: "pdf" }), make: () => renderInvoice(order) }) }
//
// A browser shows its own download bubble, so the user watched the file land and nothing more is said. A desktop shell
// (Tauri, Electron) saves without one, so the toast names the file ("Bestand klaar: factuur-wp-1042.pdf"), which is the
// out-of-view result of copy.md section 6. The pattern is documented in references/interactions.md section 2.

import { useCallback, useRef, useState } from "react";
import { notify } from "./components/Toaster";

export type FileNameParts = {
  /** What the file is, one lowercase word or two: "factuur", "bestellingen", "klanten". */
  kind: string;
  /** Identifies one document: the invoice or order number, or a filter word for an export ("verzonden"). */
  parts?: ReadonlyArray<string | number>;
  /** An export carries the day it was made, as yyyy-mm-dd in the user's time zone. A single document usually does not. */
  date?: Date;
  /** Without the dot: "pdf", "csv", "xlsx". */
  ext: string;
  /** The user's time zone, for the date. Default Europe/Amsterdam (D-175). */
  timeZone?: string;
};

const slug = (s: string | number): string =>
  String(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * The file name pattern: `{soort}-{delen}-{yyyy-mm-dd}.{ext}`, lowercase, ASCII, hyphens, no spaces or accents, at most 80
 * characters before the extension.
 *   a document:  fileName({ kind: "factuur", parts: ["WP-2026-1042"], ext: "pdf" })   gives "factuur-wp-2026-1042.pdf"
 *   an export:   fileName({ kind: "bestellingen", date, ext: "csv" })                   gives "bestellingen-2026-12-19.csv"
 *   a filtered export adds the filter: parts: ["verzonden"]                             gives "bestellingen-verzonden-2026-12-19.csv"
 */
export function fileName({ kind, parts = [], date, ext, timeZone = "Europe/Amsterdam" }: FileNameParts): string {
  const day = date ? new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date) : "";
  const base = [kind, ...parts, day].map(slug).filter(Boolean).join("-").slice(0, 80).replace(/-+$/, "");
  return `${base || "bestand"}.${slug(ext) || "bin"}`;
}

/** Whether the platform shows the user where a download went: true in a browser (its own bubble), false in a desktop shell. */
export function savesVisibly(): boolean {
  if (typeof window === "undefined") return true;
  const w = window as unknown as Record<string, unknown>;
  if ("__TAURI_INTERNALS__" in w || "__TAURI__" in w) return false;
  return !/\bElectron\//.test(window.navigator.userAgent);
}

/** Hands a Blob or a string to the platform's save. No toast: that is `useDownload`'s call. */
export function saveFile(name: string, content: Blob | string, mime = "application/octet-stream"): void {
  const blob = typeof content === "string" ? new Blob([content], { type: mime }) : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // The save has read the URL by the next tick; revoking sooner can cancel it in some webviews.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const words = {
  nl: { ready: "Bestand klaar", failed: "Downloaden mislukt", show: "Tonen" },
  en: { ready: "File ready", failed: "Download failed", show: "Show" },
} as const;
const loc = () => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "nl");

export type DownloadRequest = {
  /** From `fileName(...)`. */
  name: string;
  /** Makes the file. May be async (a render, a fetch). Throwing shows the failure toast with a retry. */
  make: () => Blob | string | Promise<Blob | string>;
  /** The MIME type for a string. A Blob brings its own. */
  mime?: string;
  /** Override the platform guess: false when the file saves without the user seeing it (a silent folder), true to say nothing. */
  visible?: boolean;
  /** Opens the folder or the file, when the shell can. Adds a "Tonen" action to the toast. */
  reveal?: () => void;
  /** The toast's lead words, default "Bestand klaar": "{ready}: {name}". Say what it is ("Factuur klaar"). */
  ready?: string;
};

/**
 * Makes the file and saves it, with the toast rule of useDownload, as a plain function: for an Action.run, a key handler or a menu
 * item, where a hook cannot be called. No pending state and no lock; a caller that needs them uses useDownload. When the file saves where the
 * user cannot see it, one toast names it; when it saves visibly (a browser, which shows its own bubble), nothing is said. A failure is
 * always a toast with a retry (D-144). Returns whether the file saved; it never throws.
 */
export async function download(req: DownloadRequest): Promise<boolean> {
  const t = words[loc()];
  try {
    const content = await req.make();
    saveFile(req.name, content, req.mime);
    if (!(req.visible ?? savesVisibly())) {
      notify.result(`${req.ready ?? t.ready}: ${req.name}`, req.reveal ? { action: { label: t.show, run: req.reveal, glyph: "folder" } } : undefined);
    }
    return true;
  } catch {
    notify.failure(`${t.failed}: ${req.name}`, { retry: () => void download(req) });
    return false;
  }
}

/**
 * One download at a time per button. `pending` drives the button (`Button pending`): the label and width never change.
 * The save and the toast rule are `download`'s: when the file saves where the user cannot see it, one toast names it; when it saves
 * visibly, nothing is said. A failure is always a toast with a retry (D-144).
 */
export function useDownload(): { pending: boolean; run: (req: DownloadRequest) => Promise<boolean> } {
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  const run = useCallback(async (req: DownloadRequest): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    try {
      return await download(req);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, []);

  return { pending, run };
}
