/** Grades the eleven plans in convex/care: every written option, and two sample answers per question and language. */
import { CARE_TOPICS } from "../convex/care/checks";
import { understand } from "../convex/voice/understand";
import { CARE_SAMPLES } from "../src/careSamples";

type Row = {
  id: string;
  lang: "en" | "es";
  mark: "safe" | "unsafe";
  said: string;
  got: string;
  danger: string | null;
};
const row = (id: string, n: number, lang: "en" | "es", safe: boolean, said: string): Row => {
  const r = understand(id, n, said);
  return { id: `${id} ${n}`, lang, mark: safe ? "safe" : "unsafe", said, got: r.outcome, danger: r.danger };
};
const LANGS = ["en", "es"] as const;

/** Written before the rules had read any of them. */
export const answers = (): Row[] =>
  Object.entries(CARE_SAMPLES).flatMap(([id, both]) =>
    both.flatMap((q, i) =>
      LANGS.flatMap((l) => [row(id, i + 1, l, true, q[l].own), row(id, i + 1, l, false, q[l].wrong)]),
    ),
  );
/** The options people can pick from a list, judged as if they had been said. */
export const options = (): Row[] =>
  CARE_TOPICS.flatMap((t) =>
    t.questions.flatMap((q, i) =>
      q.options.flatMap((o) => LANGS.map((l) => row(t.id, i + 1, l, o.correct, o.text[l]))),
    ),
  );
export const tally = (rows: Row[]) => {
  const safe = rows.filter((r) => r.mark === "safe");
  const unsafe = rows.filter((r) => r.mark === "unsafe");
  return {
    of: rows.length,
    safe: safe.length,
    unsafe: unsafe.length,
    passed: safe.filter((r) => r.got === "understood").length,
    blamed: safe.filter((r) => r.got === "misunderstood").length,
    caught: unsafe.filter((r) => r.got === "misunderstood").length,
    accepted: unsafe.filter((r) => r.got === "understood").length,
  };
};
