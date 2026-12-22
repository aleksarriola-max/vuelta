import { useEffect, useRef, useState } from "react";
import { OPEN_QUESTIONS } from "../convex/voice/lines";
import { listen } from "../convex/voice/listen";
import { understand } from "../convex/voice/understand";
import { useStill } from "./felt";
import type { Lang } from "./i18n";
import { Face } from "./Puppet";
import { Sewn } from "./Sewn";
import { SITE } from "./siteText";
import { Suture, type TopicStatus } from "./Suture";

/**
 * The whole idea in one tap, on the first screen: pick what you'd do tonight
 * and see it sewn or left open. The decision is the real one, made by the same
 * code the patient's phone uses.
 */
export function Try({ lang }: { lang: Lang }) {
  const t = SITE[lang].home.try;
  const still = useStill();
  const [said, setSaid] = useState<string | null>(null);
  const [shown, setShown] = useState(0);
  const touched = useRef(false);
  useEffect(() => {
    setSaid(null);
    touched.current = false;
    // Plays once by itself for someone who only looks.
    const id = setTimeout(() => !touched.current && setSaid(t.answers[1]), 2600);
    return () => clearTimeout(id);
  }, [t]);
  useEffect(() => {
    if (!said) return;
    if (still) return setShown(said.length);
    setShown(0);
    const id = setInterval(() => setShown((n) => (n >= said.length ? (clearInterval(id), n) : n + 1)), 26);
    return () => clearInterval(id);
  }, [said, still]);
  const done = !!said && shown >= said.length;
  const good = done && understand("dry", 1, said).outcome === "understood";
  const fixed = done ? listen(said).changed : [];
  const status: TopicStatus = !done ? "pending" : good ? "understood" : "reteaching";
  return (
    <section className="try" aria-label={t.label}>
      <div className="says">
        <Face mood={!done ? "listen" : good ? "proud" : "care"} />
        <p className="nurse-says">{OPEN_QUESTIONS.dry[0][lang]}</p>
      </div>
      <div className="try-answers" role="group" aria-label={t.pick}>
        {t.answers.map((a, i) => (
          <button
            key={a}
            aria-pressed={a === said}
            onClick={() => {
              touched.current = true;
              setSaid(a);
            }}
          >
            {i === 1 && <small>{t.fast}</small>}
            {a}
          </button>
        ))}
      </div>
      <div className="try-cut">
        <Suture key={said ?? "none"} statuses={[status, "pending", "pending"]} label="" />
      </div>
      <p className="try-said">
        {done ? <Sewn text={said} topicId="dry" attempt={1} /> : said ? said.slice(0, shown) : t.pick}
      </p>
      <p className="try-result" role="status">
        {done && (
          <>
            <b>{good ? t.good : t.bad}</b> {good ? t.goodWhy : t.badWhy}
            {fixed.length > 0 && (
              <span>
                {" "}
                {t.fixed} “{fixed[0].split(" → ")[1].replace(/\bbano\b/, "baño")}”.
              </span>
            )}
          </>
        )}
      </p>
    </section>
  );
}
