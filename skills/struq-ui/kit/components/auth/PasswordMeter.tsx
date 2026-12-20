// struq-ui kit: components/auth/PasswordMeter.tsx
// Implements D-271. The strength of a new password: the kit Meter with good="up" (more is better) and a word beside it, so the
// state never rests on colour alone. The word and the bar reserve their space, so typing moves nothing (D-092).

import { Meter } from "../Charts";
import { useLocale } from "../util";
import { authCopy, passwordScore } from "./copy";

export function PasswordMeter({ value }: { value: string }) {
  const t = authCopy[useLocale()];
  const score = value ? passwordScore(value) : 0;
  const word = value ? t.strength[score] : "";
  return (
    <div className="auth-meter" data-score={value ? score : undefined}>
      <Meter value={score} limit={4} good="up" label={`${t.strengthName}: ${word || t.strength[0]}`} />
      <span className="t-meta auth-meter-word" aria-hidden="true">{word}</span>
    </div>
  );
}
