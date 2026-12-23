import { useEffect, useRef, useState } from "react";
import { TOPICS } from "../convex/content";
import { echoes } from "../convex/voice/echo";
import { OPEN_QUESTIONS } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { useStill } from "./felt";
import type { Lang } from "./i18n";
import { Face } from "./Puppet";
import { Sewn } from "./Sewn";
import { SITE } from "./siteText";
import { Suture, type TopicStatus } from "./Suture";

const TOPIC = "dry";
const DRY = TOPICS.find((x) => x.id === TOPIC)!;

/**
 * The whole idea on the first screen: a wrong answer, another explanation, a
 * new question, and the stitch that closes in gold. It plays once by itself,
 * and anyone can answer in their own words. The decision is the real one, made
 * by the same code the patient's phone uses.
 */
export function Try({ lang }: { lang: Lang }) {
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
  return (
    <section className="try" aria-label={t.label}>
      <div className="says">
        <Face mood={explaining ? "warm" : !done ? "listen" : good ? "proud" : "care"} />
        <p className="nurse-says">
          {explaining ? DRY.scripts.reteach[lang] : OPEN_QUESTIONS[TOPIC][attempt - 1][lang]}
        </p>
      </div>
      <div className="try-cut">
        <Suture statuses={[status, "pending", "pending"]} label="" />
      </div>
      <p className="try-said">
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
      <p className="try-result" role={auto ? undefined : "status"}>
        {explaining && !auto && (
          <button className="link" onClick={next}>
            {t.next}
          </button>
        )}
        {outcome && (
          <>
            <b>{t.verdict[outcome]}</b> {good && attempt === 2 ? t.gold : t.why[outcome]}{" "}
            {!auto && attempt === 1 && status === "reteaching" && (
              <button className="link" onClick={next}>
                {t.another}
              </button>
            )}
          </>
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (mine.trim()) answer(mine);
          else box.current?.focus();
        }}
      >
        <label htmlFor="try-mine">{t.yours}</label>
        <div>
          <input
            id="try-mine"
            ref={box}
            value={mine}
            maxLength={300}
            autoComplete="off"
            onFocus={() => setAuto(false)}
            onChange={(e) => setMine(e.target.value)}
          />
          <button className="primary">{t.send}</button>
        </div>
      </form>
      <p className="try-ideas">
        {t.or}{" "}
        <button className="link" onClick={() => answer(t.mixed, 1)}>
          {t.mixedLabel}
        </button>{" "}
        <button className="link" onClick={() => answer(DRY.scripts.main[lang], 1)}>
          {t.parrotLabel}
        </button>
      </p>
    </section>
  );
}
