import { useMemo } from "react";
import { evidence } from "../convex/voice/evidence";

/** The patient's sentence, with thread sewn under the exact words that decided the answer. */
export function Sewn({ text, topicId, attempt }: { text: string; topicId: string; attempt: number }) {
  const pieces = useMemo(() => evidence(topicId, attempt, text), [text, topicId, attempt]);
  return (
    <span className={`sewn ${attempt === 2 ? "second" : ""}`}>
      “
      {pieces.map((p, i) => (
        <span key={`${text}${i}`}>
          {i > 0 && " "}
          {p.kind ? <mark className={p.kind}>{p.text}</mark> : p.text}
        </span>
      ))}
      ”
    </span>
  );
}
