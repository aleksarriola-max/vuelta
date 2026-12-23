import { useSyncExternalStore } from "react";

/**
 * How long a patient's answer takes to reach the nurse's board, measured in
 * this browser: from the press of the button to the board showing it. Both
 * sides are on this screen, but the answer goes to the server and back.
 */
let left = 0;
let trips: number[] = [];
const told = new Set<() => void>();
const say = () => told.forEach((f) => f());

export const answerLeft = () => {
  left = performance.now();
};
export const boardChanged = () => {
  if (!left) return;
  trips = [...trips, performance.now() - left].slice(-20);
  left = 0;
  say();
};
/** An answer that changed nothing on the board, like one we had to ask about again. */
export const answerStayed = () => {
  const mine = left;
  setTimeout(() => {
    if (left === mine) left = 0;
  }, 1000);
};
export const forgetTrips = () => {
  left = 0;
  trips = [];
  say();
};
/** The middle one, so one slow trip doesn't speak for the rest. */
export const middle = (all: number[]) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0;
export const useTrips = () =>
  useSyncExternalStore(
    (on) => {
      told.add(on);
      return () => told.delete(on);
    },
    () => trips,
  );
