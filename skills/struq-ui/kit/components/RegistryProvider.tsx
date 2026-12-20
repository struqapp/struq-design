// struq-ui kit: components/RegistryProvider.tsx
// Implements D-211 (a RegistryProvider gives the app's meanings to every kit component) and D-013 (screens read
// meanings from the registry, never invent them). Mark, StatusGlyph, ResultFace and FreshnessControl read through
// useMeaning: the app registry first, the kit registry only for the kit-internal meanings (needs-you, live, empty,
// unreachable and so on), so an app that adds or renames a status never forks a component.
// Every glyph of @struq/icons is already registered (meanings.ts PACKAGE_GLYPHS, node src/kit/scripts/glyphs.mjs lists them), so
// an app never edits the kit to use one. Only glyphs.tsx imports @struq/icons (D-227, rule direct-icons).

import { createContext, createElement, useContext, type ReactNode } from "react";
import { registry as kitRegistry, type GlyphName, type Meaning, type Registry } from "../meanings";
import { useLocale } from "./util";

export type AnyRegistry = Registry<Record<string, Meaning>>;

const RegistryContext = createContext<AnyRegistry>(kitRegistry as unknown as AnyRegistry);

export function RegistryProvider<T extends Record<string, Meaning>>({ registry, children }: { registry: Registry<T>; children: ReactNode }) {
  return createElement(RegistryContext.Provider, { value: registry as unknown as AnyRegistry }, children);
}

/** The app registry from the nearest provider, the kit registry when there is none. */
export const useRegistry = (): AnyRegistry => useContext(RegistryContext);

/** The word of a meaning in the active locale, from the app registry (the kit's for kit-internal ids). For a title that names a status. */
export function useWord(id: string): string {
  return useMeaning(id).word[useLocale()];
}

/** The glyph of a meaning, from the app registry (the kit's for kit-internal ids). */
export function useGlyph(id: string): GlyphName {
  return useMeaning(id).glyph;
}

/** One meaning by id: the app registry first, the kit registry for kit-internal ids. */
export function useMeaning(id: string): Meaning {
  const app = useRegistry();
  return app.has(id) ? app.get(id) : (kitRegistry as unknown as AnyRegistry).get(id);
}
