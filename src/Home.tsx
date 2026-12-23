import { useState } from "react";
import { guideOf } from "../convex/care/guides";
import { Face, type Mood } from "./Puppet";
import { UI, type Lang } from "./i18n";
import { Homes } from "./Homes";
import { Scene } from "./Scene";
import { Stage } from "./Stage";
import { SITE } from "./siteText";

const ANKLE = guideOf("ankle");

export function Home({ lang }: { lang: Lang }) {
  const t = SITE[lang].home;
  return (
    <main>
      <Stage lang={lang} title={t.title} lead={t.lead} short={t.short} />
      <section className="go">
        <a className="primary big" href="#/demo">
          {t.demo}
        </a>
        <p>{t.hint}</p>
      </section>
      <Scene pause={UI[lang].pause} play={UI[lang].play} />
      <Homes lang={lang} />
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
      <section className="lost" aria-label={t.lost.join(" ")}>
        <p className="lost-line" aria-hidden="true">
          <span>{t.lost[0]}</span> {t.lost[1]}
        </p>
        <p className="lead">{t.lostNote}</p>
      </section>
      <section className="rule">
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
