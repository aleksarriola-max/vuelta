import { expect, test } from "vitest";
import { restOf } from "../src/felt";
import { moves } from "../src/Windows";

test("a window ends lit when it's understood, with a plant the second time, and red when someone has to call", () => {
  expect(moves("pending", "understood").at(-1)).toBe(3);
  expect(moves("reteaching", "recovered").at(-1)).toBe(4);
  expect(moves("call", "helped").at(-1)).toBe(4);
  expect(moves("reteaching", "call").at(-1)).toBe(5);
  // On the way there it never looks finished.
  expect(
    moves("pending", "understood")
      .slice(0, -1)
      .every((f) => f < 3),
  ).toBe(true);
});

test("a part that didn't change doesn't move", () => {
  expect(moves("understood", "understood")).toEqual([]);
});

test("before the whole sheet arrives, each state still shows its own picture", () => {
  // Alma talking, listening, proud, worried
  expect([13, 61, 66, 71].map((f) => restOf("nurse", f))).toEqual([0, 1, 2, 3]);
  expect(restOf("dry", 0)).toBe(0);
});
