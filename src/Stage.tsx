import { useEffect, useRef, useState } from "react";
import { SCRIPTS } from "../convex/content";
import { echoes } from "../convex/voice/echo";
import { OPEN_QUESTIONS } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { art, useStill } from "./felt";
import type { Lang } from "./i18n";
import { Face, type Mood } from "./Puppet";
import { Sewn } from "./Sewn";
import { SITE } from "./siteText";
import { cutOpens, sewn } from "./sound";
import { Suture, type TopicStatus } from "./Suture";

const TOPIC = "dry";

/**
 * The first screen is the scene, not a page with a picture on it. Alma stands
 * in front of the moon and asks. The cut lies between her and you. Answer
 * well and it gets sewn, and the lights come on down the street. It plays one
 * round by itself, then waits. The decision is the real one, made by the same
 * code the patient's phone uses.
 */
export function Stage({ lang, title, lead }: { lang: Lang; title: string; lead: string }) {
  const t = SITE[lang].home.try;
  const still = useStill();
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [said, setSaid] = useState("");
  const [shown, setShown] = useState(0);
  const [mine, setMine] = useState("");
  const [auto, setAuto] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAuto(true);
    setAttempt(1);
    setExplaining(false);
    setSaid("");
    setMine("");
  }, [lang]);
  // Once, for someone who only looks. Any touch stops it.
  useEffect(() => {
    if (!auto) return;
    const ids = [
      setTimeout(() => setSaid(t.wrong), 1200),
      setTimeout(() => {
        setSaid("");
        setAttempt(2);
        setExplaining(true);
      }, 6500),
      setTimeout(() => setExplaining(false), 12500),
      setTimeout(() => setSaid(t.right), 15000),
    ];
    return () => ids.forEach(clearTimeout);
  }, [auto, t]);
  useEffect(() => {
    if (still || !auto) return setShown(said.length);
    setShown(0);
    const id = setInterval(() => setShown((n) => (n >= said.length ? (clearInterval(id), n) : n + 1)), 26);
    return () => clearInterval(id);
  }, [said, still, auto]);

  const done = !!said && shown >= said.length;
  const read = done ? understand(TOPIC, attempt, said).outcome : null;
  const outcome = read === "understood" && echoes(said) ? "echo" : read;
  const good = outcome === "understood";
  const heard = done && !auto ? `${attempt} ${said} ${outcome}` : "";
  useEffect(() => {
    if (!heard) return;
    if (good) sewn(attempt === 2);
    else if (outcome === "misunderstood") cutOpens();
  }, [heard]);
  const status: TopicStatus = good
    ? attempt === 2
      ? "recovered"
      : "understood"
    : outcome === "misunderstood" || outcome === "unsure" || attempt === 2
      ? "reteaching"
      : "pending";
  const answer = (text: string, to: 1 | 2 = attempt) => {
    setAuto(false);
    setAttempt(to);
    setExplaining(false);
    setSaid(text.trim());
  };
  const next = () => {
    const heard = explaining;
    answer("", 2);
    setMine("");
    setExplaining(!heard);
    if (heard) box.current?.focus();
  };
  const asked = explaining ? SCRIPTS[TOPIC].reteach[lang] : OPEN_QUESTIONS[TOPIC][attempt - 1][lang];
  return (
    <section className={`opening ${good ? "lit" : ""}`} aria-label={t.label}>
      <div className="opening-street" aria-hidden="true">
        <img src={art("street-off.webp")} alt="" />
        <img className="on" src={art("street-on.webp")} alt="" />
      </div>
      <div className="opening-words">
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
      </div>
      <p className="opening-says" key={asked}>
        {asked}
      </p>
      <Alma text={asked} mood={!said ? "warm" : !done ? "listen" : good ? "proud" : "care"} />
      <div className="opening-band">
        <Suture statuses={[status, "pending", "pending"]} label="" />
      </div>
      <div className="desk on-dark">
        <div>
          <p className="desk-said">
            {!said ? (
              <span className="waiting">{explaining ? t.explaining : t.waiting}</span>
            ) : !done ? (
              `“${said.slice(0, shown)}`
            ) : outcome === "echo" ? (
              `“${said}”`
            ) : (
              <Sewn text={said} topicId={TOPIC} attempt={attempt} />
            )}
          </p>
          <p className="desk-verdict" role={auto ? undefined : "status"}>
            {outcome && (
              <>
                <b>{t.verdict[outcome]}</b> {good && attempt === 2 ? t.gold : t.why[outcome]}
              </>
            )}
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (mine.trim()) answer(mine);
            else box.current?.focus();
          }}
        >
          <label htmlFor="opening-mine">{t.yours}</label>
          <div>
            <input
              id="opening-mine"
              ref={box}
              value={mine}
              maxLength={300}
              autoComplete="off"
              onFocus={() => setAuto(false)}
              onChange={(e) => setMine(e.target.value)}
            />
            <button className="primary">{t.send}</button>
          </div>
          <p>
            {explaining && !auto ? (
              <button type="button" className="link" onClick={next}>
                {t.next}
              </button>
            ) : outcome && !auto && attempt === 1 && status === "reteaching" ? (
              <button type="button" className="link" onClick={next}>
                {t.another}
              </button>
            ) : (
              <>
                {t.or}{" "}
                <button type="button" className="link" onClick={() => answer(t.mixed, 1)}>
                  {t.mixedLabel}
                </button>{" "}
                <button type="button" className="link" onClick={() => answer(SCRIPTS[TOPIC].main[lang], 1)}>
                  {t.parrotLabel}
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}

/** Alma at full size, in front of the moon. She says each new line once. */
function Alma({ text, mood }: { text: string; mood: Mood }) {
  return (
    <div className="opening-alma" aria-hidden="true">
      <Face big text={mood === "warm" ? text : ""} mood={mood} />
    </div>
  );
}
