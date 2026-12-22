import { expect, test } from "vitest";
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
