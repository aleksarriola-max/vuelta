import { expect, test } from "vitest";
import { mouthOf, sentenceStarts, track } from "../src/lips/mouth";

// "Mama, pull." The ids are the model's: 0 silence, 21 p b m, 1 a, 7 oo, 14 l.
const heard = track(
  [
    { id: 0, ms: 0 },
    { id: 21, ms: 100 },
    { id: 1, ms: 200 },
    { id: 0, ms: 500 },
    { id: 21, ms: 1000 },
    { id: 7, ms: 1100 },
    { id: 0, ms: 1400 },
  ],
  1600,
);

test("lips close for an m, open for an a, round for an oo and rest in a pause", () => {
  expect([120, 280, 800, 1200].map((ms) => mouthOf(heard, ms))).toEqual(["closed", "open", "rest", "round"]);
});
test("a caption starts after the pause, not where we guessed", () => {
  expect(sentenceStarts(heard, [700])).toEqual([1000]);
  expect(sentenceStarts(heard, [9000])).toEqual([9000]);
});
