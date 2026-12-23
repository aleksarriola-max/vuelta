/**
 * A shaky hand taps twice. The first tap changes the screen, and the second
 * lands on whatever has just appeared there: another answer, or another
 * patient's call. A second tap in the same place counts only if what is under
 * it is still the same button, saying the same thing.
 */
const SOON_MS = 450;
const NEAR_PX = 24;
export type Tap = { at: number; x: number; y: number; what: unknown; says: string };

export const slipped = (before: Tap | null, now: Tap) =>
  !!before &&
  now.at - before.at < SOON_MS &&
  Math.hypot(now.x - before.x, now.y - before.y) < NEAR_PX &&
  (before.what !== now.what || before.says !== now.says);

export function steadyHands(root: Document) {
  let before: Tap | null = null;
  root.addEventListener(
    "click",
    (e) => {
      if (!e.isTrusted || !e.detail) return; // a keyboard, or our own code
      const what = (e.target as Element).closest?.("button, a, summary, label") ?? null;
      const now = { at: e.timeStamp, x: e.clientX, y: e.clientY, what, says: what?.textContent ?? "" };
      if (what && slipped(before, now)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      before = now;
    },
    true,
  );
}
