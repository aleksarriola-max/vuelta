import { useEffect, useState, useSyncExternalStore } from "react";

/** Raise this whenever the art is rendered again: browsers keep the old files otherwise. */
const ART = 6;
/** AVIF is about a third lighter. Older browsers get WebP. */
const PICTURE =
  typeof CSS === "undefined" || // writing the first screen ahead, for the browser most people have
  CSS.supports("background-image", 'image-set(url("a.avif") type("image/avif"))')
    ? "avif"
    : "webp";
/** Phones show the band at half the size, so they load a smaller one. */
const SMALL = typeof innerWidth !== "undefined" && innerWidth < 760;
export const art = (file: string) => `/felt/${file}?v=${ART}`;
/** The same picture in the lightest format this browser reads. */
export const lightArt = (name: string) => art(`${name}.${PICTURE}`);

/**
 * A sheet of frames can't paint until all of it has arrived, and on a slow
 * phone that is seconds of nothing. So each one starts with a small picture of
 * its resting frames (blender/stills.py), and moves once the sheet is here.
 */
const RESTS: Record<string, number[]> = {
  suture: [0, 8, 32, 58],
  nurse: [0, 60, 64, 68],
  face: [0, 60, 64, 68],
  dry: [8],
  signs: [24],
  call: [8],
};
/** The resting frame that looks most like this one: the last that comes before it. */
export const restOf = (name: string, frame: number) =>
  Math.max(
    0,
    RESTS[name].findLastIndex((f) => f <= frame),
  );
const sheetFile = (name: string) =>
  art(`${SMALL && (name === "suture" || name === "nurse") ? `${name}-small` : name}.${PICTURE}`);

/** Asks for the small pictures a screen will need, while it waits for the server. */
export const askFor = (...names: string[]) =>
  names.forEach((n) => {
    new Image().src = n in RESTS ? lightArt(`${n}-still`) : art(n);
  });

const here = new Set<string>();
const asked = new Set<string>();
const told = new Set<() => void>();
/** Who asked for less motion, or pays for each megabyte, keeps the small pictures. */
const spare = () => {
  const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return (
    !!net?.saveData ||
    /2g/.test(net?.effectiveType ?? "") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
};
/** After the page has painted, and when the browser has nothing better to do. */
export function whenIdle(what: () => void) {
  const idle = () =>
    "requestIdleCallback" in window ? requestIdleCallback(what, { timeout: 1500 }) : setTimeout(what, 200);
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });
}
function bring(name: string) {
  if (asked.has(name) || spare()) return;
  asked.add(name);
  // The small picture first, all of it. The big one never gets in its way.
  const small = new Image();
  small.src = lightArt(`${name}-still`);
  const next = () => whenIdle(() => setTimeout(load, 300));
  small.decode().then(next, next);
  const load = () => {
    const picture = new Image();
    picture.src = sheetFile(name);
    picture.decode().then(
      () => {
        here.add(name);
        told.forEach((f) => f());
      },
      () => asked.delete(name), // the small picture stays; the next screen tries again
    );
  };
}
/** Brings a sheet, and draws again when it arrives. */
export function useSheet(name: string | null) {
  useEffect(() => {
    if (name) bring(name);
  }, [name]);
  return useSyncExternalStore(
    (on) => {
      told.add(on);
      return () => told.delete(on);
    },
    () => !!name && here.has(name),
    () => false,
  );
}

/** Style that shows one frame of a sheet. `part` cuts that frame into columns and shows one. */
export function frameStyle(
  name: string,
  frame: number,
  cols: number,
  rows: number,
  part: [number, number] = [0, 1],
): React.CSSProperties {
  const whole = here.has(name);
  if (!whole) {
    frame = restOf(name, frame);
    cols = 1;
    rows = RESTS[name].length;
  }
  const wide = cols * part[1];
  const x = (frame % cols) * part[1] + part[0];
  const y = Math.floor(frame / cols);
  return {
    backgroundImage: `url(${whole ? sheetFile(name) : lightArt(`${name}-still`)})`,
    backgroundSize: `${wide * 100}% ${rows * 100}%`,
    backgroundPosition: `${wide > 1 ? (x / (wide - 1)) * 100 : 0}% ${rows > 1 ? (y / (rows - 1)) * 100 : 0}%`,
  };
}

/** True when the person asked their device for less motion. */
export function useStill() {
  const [still, setStill] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return still;
}
