// struq-ui kit: components/util.ts
// Small shared helpers: class names, word counting (D-140), media queries, the resolved theme and the locale context.

import { createContext, createElement, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { Locale, ThemeName } from "../meanings";

export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(" ");

/** A word is a run of characters between spaces (copy.md section 1). */
export const wordCount = (s: string): number => (s.trim() ? s.trim().split(/\s+/).length : 0);

/** Subscribe to a media query. Server and first render answer false. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True under a coarse pointer (phones, tablets). Touch has no hover and no tooltips (D-127, D-062). */
export const useCoarsePointer = (): boolean => useMedia("(pointer: coarse)");

/** Menus become sheets only on a coarse pointer below md; a narrow desktop window keeps popovers (D-104, D-193). */
export const useSheetMode = (): boolean => useMedia("(pointer: coarse) and (max-width: 47.999rem)");

/** True for a fine pointer that can hover. Icon hover motion plays only here (D-112). */
export const useFinePointer = (): boolean => useMedia("(hover: hover) and (pointer: fine)");

function subscribeTheme(onChange: () => void): () => void {
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  mql.addEventListener("change", onChange);
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => {
    mql.removeEventListener("change", onChange);
    mo.disconnect();
  };
}

function readTheme(): ThemeName {
  const pinned = document.documentElement.getAttribute("data-theme");
  if (pinned === "light" || pinned === "dark") return pinned;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** The theme in force: a pinned data-theme, otherwise the OS (D-022). */
export const useResolvedTheme = (): ThemeName => useSyncExternalStore(subscribeTheme, readTheme, () => "light");

const LocaleContext = createContext<Locale>("nl");

/** Dutch is the default (D-143). An English build passes locale="en" to KitProvider. */
export const useLocale = (): Locale => useContext(LocaleContext);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return createElement(LocaleContext.Provider, { value: locale }, children);
}

const FIELD = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"], button[role="combobox"]:not([disabled])';

/**
 * First focus of an overlay (Dialog, Sheet): the first field of its body, otherwise its primary action, otherwise the surface
 * itself. Never the close button in the header, which would also pop its tooltip on open. Radix would pick the first
 * focusable element, so the overlay passes `(e) => { e.preventDefault(); focusFirstIn(box.current); }` to onOpenAutoFocus.
 */
export function focusFirstIn(box: HTMLElement | null): void {
  if (!box) return;
  const visible = (el: HTMLElement) => !el.closest("[hidden], [inert], [aria-hidden='true']");
  const body = box.querySelector<HTMLElement>("[data-scroll]");
  const field = [...(body?.querySelectorAll<HTMLElement>(FIELD) ?? [])].find(visible);
  const primary = box.querySelector<HTMLElement>('footer [data-variant="primary"], footer [data-variant="danger"]');
  (field ?? primary ?? box).focus({ preventScroll: true });
}
