import { useEffect, useRef, useState } from "react";
import after from "../load/results/after.json";
import before from "../load/results/before.json";
import { useStill } from "./felt";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";

const SIZES = after.atOnce.map((r) => r.phones);
const seconds = (ms: number, lang: Lang) =>
  (ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Everyone answers at the same second. Each window is one answer. It lights up when it
 * reached the nurse in the measured run, at its real speed (load/README.md).
 */
export function Crowd({ lang }: { lang: Lang }) {
  const t = SITE[lang].proof.crowd;
  const still = useStill();
  const [size, setSize] = useState(128);
  const [ms, setMs] = useState<number | null>(null);
  const frame = useRef(0);
  const runs = [before, after].map((r) => r.atOnce.find((x) => x.phones === size)!);
  const end = Math.max(...runs.map((r) => r.nurseLastMs));

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const play = (n: number) => {
    cancelAnimationFrame(frame.current);
    setSize(n);
    const last = Math.max(...[before, after].map((r) => r.atOnce.find((x) => x.phones === n)!.nurseLastMs));
    if (still) return setMs(last);
    const start = performance.now();
    const step = () => {
      const now = performance.now() - start;
      setMs(Math.min(now, last));
      if (now < last) frame.current = requestAnimationFrame(step);
    };
    step();
  };
  const at = ms ?? end;

  return (
    <section className="crowd">
      <h2>{t.title}</h2>
      <p className="measure">{t.body}</p>
      <div className="crowd-sizes" role="group" aria-label={t.pick}>
        <span>{t.pick}</span>
        {SIZES.map((n) => (
          <button key={n} className="ghost small" aria-pressed={n === size} onClick={() => play(n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="crowd-rows">
        {runs.map((r, i) => {
          const lit = r.nurseMs.filter((x) => x <= at).length;
          const done = lit === r.phones;
          return (
            <div key={i} className={i ? "ours" : ""}>
              <h3>{t.rows[i]}</h3>
              <p className="crowd-time">
                <b>{seconds(done ? r.nurseLastMs : at, lang)} s</b>{" "}
                {done ? t.last : t.waiting(r.phones - lit)}
              </p>
              <div className="crowd-marks" aria-hidden="true">
                {r.nurseMs.map((x, k) => (
                  <i key={k} className={x <= at ? "lit" : ""} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="measure">{t.found}</p>
      <p className="fine measure">
        {t.caveat} <a href="https://github.com/aleksarriola-max/vuelta/blob/main/load/README.md">{t.how}</a>
      </p>
    </section>
  );
}
