import { PageAlma } from "./Puppet";
import { useEffect, useState } from "react";
import { FOLLOW_UPS, LINES, OPEN_QUESTIONS } from "../convex/voice/lines";
import { listen } from "../convex/voice/listen";
import { echoes } from "../convex/voice/echo";
import { understand } from "../convex/voice/understand";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";
import { useListener } from "./useListener";

/** Type or say anything, and see each step of how it is understood. */
export function ListeningPage({ lang }: { lang: Lang }) {
  const t = SITE[lang].listen;
  const [at, setAt] = useState({ topicId: t.list[0].topicId, attempt: t.list[0].attempt });
  const [said, setSaid] = useState(t.list[0].said);
  useEffect(() => {
    setAt(t.list[0]);
    setSaid(t.list[0].said);
  }, [t]);
  const ear = useListener(lang, (found) => setSaid(found[0]));
  const hearing = ear.state === "listening" || (ear.state === "quiet" && !!ear.live);
  const text = hearing ? ear.live : said;
  const l = listen(text);
  const r = understand(at.topicId, at.attempt, text);
  const outcome = r.outcome === "understood" && echoes(text) ? "echo" : r.outcome;
  const tone =
    outcome === "understood"
      ? "good"
      : outcome === "echo" || r.outcome === "unclear" || r.outcome === "partial" || r.outcome === "unsure"
        ? "calm"
        : "bad";
  const says =
    r.outcome === "partial" || outcome === "echo"
      ? FOLLOW_UPS[r.missing[0] ?? "gently"][lang]
      : r.outcome === "unclear"
        ? LINES.again[lang]
        : r.outcome === "unsure" || r.outcome === "misunderstood"
          ? LINES.unsure[lang]
          : r.outcome === "urgent" || r.outcome === "distress"
            ? LINES[r.outcome][lang]
            : null;
  const ideas = l.heard.map((h, i) => (
    <span key={i} className={`idea ${h.no ? "denied" : ""} ${h.guessed ? "guess" : ""}`}>
      {h.no && `${t.not} `}
      {t.terms[h.term]}
    </span>
  ));
  const rows = [
    l.clean || "…",
    l.changed.length ? l.changed.join(", ") : t.nothing,
    ideas.length ? <>{ideas}</> : t.noIdeas,
    <b key="d" className={`verdict ${tone}`}>
      {t.outcomes[outcome]}
    </b>,
    ...(says ? [`“${says}”`] : []),
  ];
  return (
    <main className="page">
      <header className="page-head">
        <h1>{t.title}</h1>
        <p className="lead">{t.intro}</p>
        <PageAlma mood="listen" />
      </header>
      <section className="lab">
        <div className="lab-in">
          <div className="attacks" role="group" aria-label={t.examples}>
            {t.list.map((x) => (
              <button
                key={x.name}
                className="ghost small"
                aria-pressed={x.said === said && x.topicId === at.topicId}
                onClick={() => {
                  setAt(x);
                  setSaid(x.said);
                }}
              >
                {x.name}
              </button>
            ))}
          </div>
          <label>
            {t.question}
            <select
              value={`${at.topicId}-${at.attempt}`}
              onChange={(e) => {
                const [topicId, n] = e.target.value.split("-");
                setAt({ topicId, attempt: Number(n) });
              }}
            >
              {Object.entries(OPEN_QUESTIONS).flatMap(([id, both]) =>
                both.map((q, i) => (
                  <option key={id + i} value={`${id}-${i + 1}`}>
                    {q[lang]}
                  </option>
                )),
              )}
            </select>
          </label>
          <label>
            {t.heard}
            <textarea
              className="big-text"
              rows={3}
              maxLength={400}
              value={text}
              onChange={(e) => setSaid(e.target.value)}
            />
          </label>
          {ear.supported && ear.state !== "denied" && (
            <button className="mic" onClick={() => (hearing ? ear.finish() : void ear.start())}>
              {hearing ? "■" : "●"} {t.ear}
            </button>
          )}
        </div>
        <ol className="path" aria-live="polite">
          {rows.map((row, i) => (
            <li key={i}>
              <span>{t.steps[i]}</span>
              <div>{row}</div>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>{t.rulesTitle}</h2>
        <ol className="fair">
          {t.rules.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </section>
    </main>
  );
}
