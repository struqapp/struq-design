// struq-ui kit: components/Avatar.tsx
// Implements D-206 and D-012-adjacent identity rules: a person or company mark is a stable hue from a key (initials
// on an oklch fill from the identity tokens, ink chosen by contrast), round for people and a rounded square for
// companies. Colour here names who, never how healthy (a status colour is never an identity colour).

import { useResolvedTheme, cx } from "./util";
import { identityColour, initials } from "../meanings";

export function Avatar({ name, keyOf, kind = "person", size = 24 }: { name: string; keyOf?: string; kind?: "person" | "company"; size?: 24 | 32 }) {
  const theme = useResolvedTheme();
  const { background, ink } = identityColour(keyOf ?? name, theme);
  return (
    <span
      className={cx("avatar", kind === "company" && "avatar-company")}
      style={{ background, color: ink, inlineSize: size, blockSize: size, fontSize: size >= 32 ? "var(--text-meta-size)" : "var(--text-min-size)" }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
