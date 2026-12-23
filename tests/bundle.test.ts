import { expect, test } from "vitest";
import { build } from "vite";
import { CARE_TOPICS } from "../convex/care/checks";
import { TOPICS } from "../convex/content";

test("the quiz's right answers never reach the browser before the patient answers", async () => {
  const out = await build({ logLevel: "error", build: { write: false } });
  const code = [out]
    .flat()
    .flatMap((o) => ("output" in o ? o.output : []))
    .map((f) => ("code" in f ? f.code : ""))
    .join("");
  expect(code.length).toBeGreaterThan(100_000);
  const leaked = [...TOPICS, ...CARE_TOPICS]
    .flatMap((t) => t.questions.map((q) => q.why.en))
    .filter((x) => code.includes(x));
  expect(leaked).toEqual([]);
}, 60_000);
