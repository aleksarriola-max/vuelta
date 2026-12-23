import { useEffect, useRef, useState } from "react";
import { art, useStill } from "./felt";
import type { Lang } from "./i18n";
import { THREAD } from "./threadText";

/** Where each person stands, and where the thread is when it reaches them. */
const STANDS = [150, 450, 750, 1050];
const HAND = 95;
const Y = 262;
const FROM = `M ${STANDS[0] - HAND} ${Y}`;
const behind = (x: number) => ` C ${x - 40} ${Y + 62}, ${x + 40} ${Y + 62}, ${x + HAND} ${Y}`;
const across = (x: number) => ` C ${x + HAND + 30} ${Y + 62}, ${x + 175} ${Y + 62}, ${x + 205} ${Y}`;
const OUT = FROM + STANDS.map((x, i) => behind(x) + (i < 3 ? across(x) : "")).join("");
const HOME = ` C 1250 ${Y + 20}, 1230 470, 1040 470 L 160 470 C -30 470, -50 ${Y + 20}, ${STANDS[0] - HAND} ${Y}`;
/** The stretches in front of the hands. The rest passes behind each person. */
const FRONT = STANDS.slice(0, 3)
  .map((x) => `M ${x + HAND} ${Y}${across(x)}`)
  .concat(`M ${STANDS[3] + HAND} ${Y}${HOME}`)
  .join(" ");
const LOOP = OUT + HOME;

/**
 * The four people Vuelta joins, holding one thread. A needle runs along it,
 * from the nurse to the patient, the family and the doctor, and back to her.
 */
export function Web({ lang }: { lang: Lang }) {
  const t = THREAD[lang];
  const still = useStill();
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const needle = useRef<SVGGElement>(null);
  const [now, setNow] = useState(-1);
  useEffect(() => {
    const line = path.current;
    const pin = needle.current;
    if (still || !line || !pin || !root.current) return;
    const total = line.getTotalLength();
    // One trip takes twelve seconds, and it only runs while it is on screen.
    let frame = 0;
    let gone = 0;
    let before = 0;
    const step = (at: number) => {
      if (before) gone += Math.min(at - before, 60);
      before = at;
      const d = ((gone / 12_000) % 1) * total;
      const a = line.getPointAtLength(d);
      const b = line.getPointAtLength((d + 3) % total);
      const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      pin.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${turn})`);
      setNow(a.y > 400 ? -1 : STANDS.findIndex((x) => Math.abs(a.x - x) < 135));
      frame = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      before = 0;
      if (e.isIntersecting) frame = requestAnimationFrame(step);
    });
    seen.observe(root.current);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [still]);
  return (
    <section className="web" ref={root}>
      <div className="web-words">
        <h2>{t.webTitle}</h2>
        <p className="lead">{t.webLead}</p>
      </div>
      <div className="web-stage" aria-hidden="true">
        <svg viewBox="0 0 1200 500">
          <path className="shade" d={LOOP} transform="translate(0 6)" />
          <path ref={path} className="yarn" d={LOOP} />
          <path className="twist" d={LOOP} />
        </svg>
        {t.web.map(([who], i) => (
          <img
            key={who}
            className={i === now ? "now" : ""}
            src={art(`person-${who}.webp`)}
            alt=""
            width="594"
            height="814"
            loading="lazy"
            style={{ left: `${(STANDS[i] / 1200) * 100}%` }}
          />
        ))}
        {/* The same thread again, where each hand holds it. */}
        <svg viewBox="0 0 1200 500">
          <path className="yarn" d={FRONT} />
          <path className="twist" d={FRONT} />
          {!still && (
            <g ref={needle} className="needle">
              <path d="M-34 0 L26 -6 L40 0 L26 6 Z" />
            </g>
          )}
        </svg>
      </div>
      <ol className="web-people">
        {t.web.map(([who, name, asks, does], i) => (
          <li key={who} className={i === now ? "now" : ""}>
            <p>{name}</p>
            <h3>{asks}</h3>
            <p>{does}</p>
          </li>
        ))}
      </ol>
      <p className="web-back">
        <b>{t.webBack}</b>
        <a className="primary big" href="#/demo">
          {t.webTry}
        </a>
      </p>
    </section>
  );
}
