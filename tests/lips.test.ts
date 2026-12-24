import { expect, test } from "vitest";
import { APPROVED } from "../convex/voice/speech";
import { align, spell, wordsIn } from "../src/lips/align";
import book from "../src/lips/words.json";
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

/** Frames where the ear is sure of one mouth. */
const sure = (ids: number[]) =>
  ids.map((id) => new Float32Array(22).fill(-5).map((x, i) => (i === id ? -0.1 : x)));

test("the written words say which mouth, and the sound says when", () => {
  // "No me baño": the ear hears the b as a pause, and the text knows better.
  const heard = [0, 0, 19, 19, 8, 8, 8, 21, 21, 4, 4, 0, 0, 0, 2, 2, 2, 19, 19, 8, 8, 0, 0];
  const found = align(sure(heard), spell("No me baño.", "es", {}), 10)!;
  expect(found.words).toEqual([20, 70, 120]);
  expect(found.events.filter((e) => e.id === 21).map((e) => e.ms)).toEqual([70, 120]);
});
test("a sound that isn't this text is not forced to fit", () => {
  expect(align(sure(Array(200).fill(15)), spell("No me baño.", "es", {}), 10)).toBeNull();
  expect(align(sure([0, 0]), spell("No me baño.", "es", {}), 10)).toBeNull();
});
test("we know how almost every English word is said", () => {
  const missing = new Set([...APPROVED.en].flatMap(wordsIn).filter((w) => !(w in book)));
  // If this grows, run scripts/lips-words.mjs again.
  expect([...missing].sort()).toEqual(["cm", "fizzy", "kg", "sleepier", "tingles", "vomited"]);
});
