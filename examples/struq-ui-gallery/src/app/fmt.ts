// One formatter for the whole gallery, on the frozen fixture clock (D-142, D-017).
import { fixtureNow } from "@kit/fixtures";
import { makeFormat } from "@kit/format";

export const fmt = makeFormat("nl-NL", { now: fixtureNow });
