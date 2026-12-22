import { expect, test } from "vitest";
import { TOPICS } from "../convex/content";
import { TOPIC_NAMES } from "../convex/crew/sheet";
import { checkDraft, examine } from "../convex/crew/guards";
test("every script we ship passes its own guardrails and can answer its question", () => {
  for (const t of TOPICS)
    for (const variant of ["main", "reteach"] as const)
      for (const lang of ["en", "es"] as const) {
        const script = t.scripts[variant][lang];
        expect([t.id, variant, lang, checkDraft({ topicId: t.id, variant, lang, script }).findings]).toEqual([
          t.id,
          variant,
          lang,
          [],
        ]);
        expect([t.id, variant, lang, examine(t.id, variant, lang, script)]).toEqual([
          t.id,
          variant,
          lang,
          { ok: true, missing: [] },
        ]);
      }
});

test("topic names match the quiz content", () =>
  expect(TOPIC_NAMES).toEqual(TOPICS.map(({ id, name }) => ({ id, name }))));
