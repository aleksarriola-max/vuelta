import { expect, test } from "vitest";
import { report, sentences, SETS } from "../eval/reading";

test("everything a patient reads or hears stays easy to read", () => {
  for (const [name, r] of Object.entries(report())) {
    expect(r.en.score, name).toBeLessThan(5);
    expect(r.es.score, name).toBeGreaterThan(80);
  }
  const long = Object.values(SETS)
    .flat()
    .flatMap((t) => [t.en, t.es])
    .flatMap(sentences)
    .filter((s) => s.trim().split(/\s+/).length > 23);
  expect(long).toEqual([]);
});
test("no patient reads a word that has a simpler one", () => {
  const hard = /\b(provider|limb|stools?|adhere|discharge|irritable|supura|heces|flácido|adormecimiento)\b/i;
  expect(
    Object.values(SETS)
      .flat()
      .flatMap((t) => [t.en, t.es])
      .filter((s) => hard.test(s)),
  ).toEqual([]);
});
