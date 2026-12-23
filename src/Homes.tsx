import { useEffect, useRef, useState } from "react";
import { SITE } from "./siteText";
import type { Lang } from "./i18n";

/** The study linked below: 117 of 239 people missed part of it, then 29 of 244. */
const DARK = { told: 49, asked: 12 };
export const STUDY = "https://pmc.ncbi.nlm.nih.gov/articles/PMC7513274/";
/** Spread out, and always in the same order, so a light that comes on stays on. */
const HOMES = Array.from({ length: 100 }, (_, i) => (i * 37 + 11) % 100);

/** A hundred homes. The dark ones are people who left without part of it clear. */
export function Homes({ lang }: { lang: Lang }) {
  const t = SITE[lang].home.homes;
  const [asked, setAsked] = useState(false);
  const touched = useRef(false);
  const street = useRef<HTMLDivElement>(null);
  // The lights come on by themselves the first time someone gets here.
  useEffect(() => {
    if (!street.current) return;
    let id: ReturnType<typeof setTimeout>;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        id = setTimeout(() => !touched.current && setAsked(true), 2600);
      },
      { threshold: 0.7 },
    );
    seen.observe(street.current);
    return () => {
      seen.disconnect();
      clearTimeout(id);
    };
  }, []);
  const dark = asked ? DARK.asked : DARK.told;
  return (
    <section className="homes on-dark">
      <div className="homes-words">
        <h2>{t.title}</h2>
        <p className="homes-count" aria-live="polite">
          <b>{dark}</b> {asked ? t.asked : t.told}
        </p>
        <div className="homes-pick" role="group" aria-label={t.title}>
          {[false, true].map((on) => (
            <button
              key={String(on)}
              type="button"
              aria-pressed={asked === on}
              onClick={() => {
                touched.current = true;
                setAsked(on);
              }}
            >
              {on ? t.askedLabel : t.toldLabel}
            </button>
          ))}
        </div>
      </div>
      <div className="homes-street" ref={street} role="img" aria-label={t.picture(dark)}>
        {HOMES.map((n, i) => (
          <svg
            key={i}
            viewBox="0 0 40 44"
            className={n < dark ? "" : "on"}
            style={{ transitionDelay: `${(i % 20) * 45}ms` }}
          >
            <path className="wall" d="M6 19h28v22H6z" />
            <path className="roof" d="M2 20 20 4l18 16z" />
            <path className="pane" d="M14 24h12v11H14z" />
          </svg>
        ))}
      </div>
      <p className="homes-later">{t.later}</p>
      <p className="fine">
        {t.limits}{" "}
        <a href={STUDY} target="_blank" rel="noreferrer">
          {t.source}
        </a>
      </p>
    </section>
  );
}
