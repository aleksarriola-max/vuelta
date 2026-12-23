import { useState } from "react";
import { Face, type Mood } from "./Puppet";
import { art } from "./felt";
import { UI, type Lang } from "./i18n";
import { Scene } from "./Scene";
import { Stage } from "./Stage";
import { SITE } from "./siteText";

export function Home({ lang }: { lang: Lang }) {
  const t = SITE[lang].home;
  return (
    <main>
      <Stage lang={lang} title={t.title} lead={t.lead} />
      <section className="go">
        <a className="primary big" href="#/demo">
          {t.demo}
        </a>
        <p>{t.hint}</p>
      </section>
      <Scene pause={UI[lang].pause} play={UI[lang].play} />
      <section className="loop">
        <h2>{t.loopTitle}</h2>
        <ol>
          {t.loop.map(([name, text]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="home-care on-dark">
        <a href="#/care" className="home-doll" tabIndex={-1} aria-hidden="true">
          <img src={art("doll.webp")} alt="" width="1080" height="1440" loading="lazy" />
        </a>
        <div>
          <h2>{t.care.title}</h2>
          <p className="lead">{t.care.lead}</p>
          <a className="primary big" href="#/care">
            {t.care.go}
          </a>
        </div>
      </section>
      <Alma t={t.alma} />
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

function Alma({ t }: { t: { title: string; lead: string; moods: string[][] } }) {
  const [now, setNow] = useState(0);
  return (
    <section className="alma">
      <Face big mood={t.moods[now][0] as Mood} text={t.moods[now][0] === "warm" ? t.moods[now][2] : ""} />
      <div>
        <h2>{t.title}</h2>
        <p className="lead">{t.lead}</p>
        <ul>
          {t.moods.map(([mood, name, text], i) => (
            <li key={mood}>
              <button aria-pressed={i === now} onClick={() => setNow(i)} onPointerEnter={() => setNow(i)}>
                <b>{name}</b>
                <span>{text}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
