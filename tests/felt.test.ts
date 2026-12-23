import { expect, test } from "vitest";
import { restOf } from "../src/felt";
import { moves } from "../src/Suture";

test("sewing ends on the finished stitch, violet first time and gold the second", () => {
  expect(moves("pending", "understood").at(-1)).toBe(32);
  expect(moves("reteaching", "recovered").at(-1)).toBe(58);
  expect(moves("pending", "reteaching").at(-1)).toBe(8);
  expect(moves("reteaching", "call")).toEqual([8]);
});

test("a part that didn't change doesn't move", () => {
  expect(moves("understood", "understood")).toEqual([]);
});

test("before the whole sheet arrives, each state still shows its own picture", () => {
  // pending, cut open, sewn in violet, sewn in gold
  expect([0, 8, 32, 58].map((f) => restOf("suture", f))).toEqual([0, 1, 2, 3]);
  // A cut that is being sewn never looks finished before it is.
  expect(restOf("suture", 20)).toBe(1);
  expect(restOf("suture", 40)).toBe(2);
  // Alma talking, listening, proud, worried
  expect([13, 61, 66, 71].map((f) => restOf("nurse", f))).toEqual([0, 1, 2, 3]);
  expect(restOf("dry", 0)).toBe(0);
});
