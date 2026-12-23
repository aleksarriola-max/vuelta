import { expect, test } from "vitest";
import { slipped } from "../src/steady";

const yes = { at: 1000, x: 50, y: 50, what: "yes", says: "Yes, that's it" };

test("a second tap doesn't press what has just appeared", () => {
  expect(slipped(yes, { ...yes, at: 1200, what: "next", says: "Continue" })).toBe(true);
  // The same button with new words is a new button for the person.
  expect(slipped(yes, { ...yes, at: 1200, says: "Continue" })).toBe(true);
});

test("tapping the same thing again, later, or somewhere else always works", () => {
  expect(slipped(yes, { ...yes, at: 1200 })).toBe(false);
  expect(slipped(yes, { ...yes, at: 1600, what: "next" })).toBe(false);
  expect(slipped(yes, { ...yes, at: 1200, y: 120, what: "next" })).toBe(false);
  expect(slipped(null, yes)).toBe(false);
});
