import { useState } from "react";
import { guideOf } from "../convex/care/guides";
import type { Lang } from "./i18n";
import { Face, type Mood } from "./Puppet";
import { SITE } from "./siteText";

const ANKLE = guideOf("ankle");

/** How Vuelta works: what Alma does, the care for each day after, and what keeps it safe. */
export function HowPage({ lang }: { lang: Lang }) {
  const t = SITE[lang].home;
  return (
    <main className="how-page">
      <h1 className="how-title">{t.more}</h1>
      <Loop t={t} />
      <section className="home-care on-dark">
        <div className="home-days">
          <h3>{ANKLE.name[lang]}</h3>
          <ol className="plan-days">
            {ANKLE.days.map((d) => (
              <li key={d.from}>
                <b>{d.when[lang]}</b>
                <span>{d.text[lang]}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2>{t.care.title}</h2>
          <p className="lead">{t.care.lead}</p>
          <a className="primary big" href="#/care">
            {t.care.go}
          </a>
        </div>
      </section>
      <section className="rule">
        <div className="lost">
          <p className="lost-line">
            <span>{t.lost[0]}</span> {t.lost[1]}
          </p>
          <p>{t.lostNote}</p>
        </div>
        <div>
          <h2>{t.ruleTitle}</h2>
          <p className="lead">{t.ruleBody}</p>
        </div>
        <nav aria-label={t.ruleTitle}>
          {t.doors.map(([href, name, text]) => (
            <a key={href} href={href}>
              <b>{name}</b>
              <span>{text}</span>
            </a>
          ))}
        </nav>
      </section>
    </main>
  );
}

/** Alma beside the four things she does. Her face follows the one you're looking at. */
function Loop({ t }: { t: { loopTitle: string; loopLead: string; loop: string[][] } }) {
  const [now, setNow] = useState(0);
  const mood = t.loop[now][0] as Mood;
  return (
    <section className="alma">
      <Face big mood={mood} text={mood === "warm" ? t.loop[now][2] : ""} />
      <div>
        <h2>{t.loopTitle}</h2>
        <p className="lead">{t.loopLead}</p>
        <ol>
          {t.loop.map(([key, name, text], i) => (
            <li key={key}>
              <button aria-pressed={i === now} onClick={() => setNow(i)} onPointerEnter={() => setNow(i)}>
                <b>{name}</b>
                <span>{text}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
