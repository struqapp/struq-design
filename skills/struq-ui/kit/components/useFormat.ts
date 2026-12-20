// struq-ui kit: components/useFormat.ts
// The default formatter for kit components that print a number or a time themselves (CapacityBar, Turn). It is
// format.ts in the locale of the LocaleProvider (D-142). An app that freezes time or sets a time zone passes its own
// formatter to the component instead; the kit never formats by hand.

import { makeFormat, type Format } from "../format";
import { useLocale } from "./util";

const formats = { nl: makeFormat("nl-NL"), en: makeFormat("en-GB") } as const;

export function useFormat(): Format {
  return formats[useLocale()];
}
