import { useEffect, useState } from "react";

/** Raise this whenever the art is rendered again: browsers keep the old files otherwise. */
const ART = 3;
/** AVIF is about a third lighter. Older browsers get WebP. */
const PICTURE =
  typeof CSS !== "undefined" &&
  CSS.supports("background-image", 'image-set(url("a.avif") type("image/avif"))')
    ? "avif"
    : "webp";
/** Phones show the band at half the size, so they load a smaller one. */
const SMALL = typeof innerWidth !== "undefined" && innerWidth < 760;
export const art = (file: string) => `/felt/${file}?v=${ART}`;

/** Style that shows one frame of a sheet. `part` cuts that frame into columns and shows one. */
export function frameStyle(
  name: string,
  frame: number,
  cols: number,
  rows: number,
  part: [number, number] = [0, 1],
): React.CSSProperties {
  const wide = cols * part[1];
  const x = (frame % cols) * part[1] + part[0];
  const y = Math.floor(frame / cols);
  return {
    backgroundImage: `url(${art(`${name === "suture" && SMALL ? "suture-small" : name}.${PICTURE}`)})`,
    backgroundSize: `${wide * 100}% ${rows * 100}%`,
    backgroundPosition: `${(x / (wide - 1)) * 100}% ${rows > 1 ? (y / (rows - 1)) * 100 : 0}%`,
  };
}

/** True when the person asked their device for less motion. */
export function useStill() {
  const [still, setStill] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return still;
}
