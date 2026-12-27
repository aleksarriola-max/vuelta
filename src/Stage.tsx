import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SCRIPTS } from "../convex/content";
import { echoes } from "../convex/voice/echo";
import { OPEN_QUESTIONS } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { useStill } from "./felt";
import { UI, type Lang } from "./i18n";
import { Face, type Mood } from "./Puppet";
import { Sewn } from "./Sewn";
import { SITE } from "./siteText";
import { cutOpens, sewn } from "./sound";
import type { TopicStatus } from "./Windows";
import { How } from "./Told";
import { Tonight, type Night } from "./Tonight";

/** The care this screen asks about. The other eleven are on the care page. */
const round = {
  topicId: "dry",
  ask: OPEN_QUESTIONS.dry,
  main: SCRIPTS.dry.main,
  reteach: SCRIPTS.dry.reteach,
};

/**
 * The first screen is the first night at home, in a doll's house. Alma asks,
 * and what you answer is what the patient does: the thread comes out in the
 * shower, or she goes to bed with the lamp on. The decision is the real one,
 * made by the same code the patient's phone uses.
 */
type Words = { lang: Lang; title: string; lead: string; short: string; who: string; children: ReactNode };
export function Stage({ lang, title, lead, short, who, children }: Words) {
  const t = SITE[lang].home.try;
  const still = useStill();
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [said, setSaid] = useState("");
  const [shown, setShown] = useState(0);
  const [mine, setMine] = useState("");
  const [auto, setAuto] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const sample = [
    { own: t.mixed, wrong: t.wrong },
    { own: t.right, wrong: t.wrong },
  ][attempt - 1];

  // The page came with this screen already written. Now the real one is here.
  // A press made on the written page, before the code arrived, counts here (vite.config.ts).
  useLayoutEffect(() => {
    document.getElementById("first")?.remove();
    const early = window as { earlyPress?: number };
    const n = early.earlyPress;
    delete early.earlyPress;
    if (n !== undefined) setTimeout(() => document.querySelectorAll<HTMLElement>("#root button")[n]?.click());
  }, []);
  useEffect(() => {
    setAuto(true);
    setAttempt(1);
    setExplaining(false);
    setSaid("");
    setMine("");
  }, [lang]);
  // Any touch stops it.
  useEffect(() => {
    if (!auto) return;
    const ids: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, what: () => void) => ids.push(setTimeout(what, ms));
    at(1800, () => setSaid(t.wrong));
    at(9500, () => {
      setSaid("");
      setAttempt(2);
      setExplaining(true);
    });
    at(15_500, () => setExplaining(false));
    at(18_000, () => setSaid(t.right));
    return () => ids.forEach(clearTimeout);
  }, [auto, t]);
  useEffect(() => {
    if (still || !auto) return setShown(said.length);
    setShown(0);
    const id = setInterval(() => setShown((n) => (n >= said.length ? (clearInterval(id), n) : n + 1)), 26);
    return () => clearInterval(id);
  }, [said, still, auto]);

  const done = !!said && shown >= said.length;
  const read = done ? understand(round.topicId, attempt, said).outcome : null;
  const outcome =
    read === "understood" && echoes(said, { main: round.main, reteach: round.reteach }) ? "echo" : read;
  const good = outcome === "understood";
  const heard = done && !auto ? `${attempt} ${said} ${outcome}` : "";
  useEffect(() => {
    if (!heard) return;
    if (good) sewn(attempt === 2);
    else if (outcome === "misunderstood") cutOpens();
  }, [heard]);
  const missed = outcome === "misunderstood" || outcome === "unsure";
  const status: TopicStatus = good
    ? attempt === 2
      ? "recovered"
      : "understood"
    : missed && attempt === 2
      ? "call"
      : missed || attempt === 2
        ? "reteaching"
        : "pending";
  const answer = (text: string, to: 1 | 2 = attempt) => {
    setAuto(false);
    setAttempt(to);
    setExplaining(false);
    setSaid(text.trim());
  };
  /** Someone touches the box while it shows itself: the question starts again, now for them. */
  const takeOver = () => {
    if (!auto) return;
    setAuto(false);
    setAttempt(1);
    setExplaining(false);
    setSaid("");
  };
  const next = () => {
    const heard = explaining;
    answer("", 2);
    setMine("");
    setExplaining(!heard);
  };
  // After a miss there is one thing to do: hear it another way, then get the new question.
  const goOn = !auto && (explaining || (!!outcome && attempt === 1 && status === "reteaching"));
  const onward = useRef<HTMLButtonElement>(null);
  const waited = useRef(false);
  useEffect(() => {
    if (goOn) onward.current?.focus({ preventScroll: true });
    else if (waited.current && !auto) box.current?.focus({ preventScroll: true });
    waited.current = goOn;
  }, [goOn, explaining]);
  const asked = explaining ? round.reteach[lang] : round.ask[attempt - 1][lang];
  // What she does tonight, how to do it while Alma explains, and what she can do two days later.
  const [later, setLater] = useState(false);
  const night: Night = good
    ? later
      ? "wash"
      : "dry"
    : outcome === "misunderstood" && attempt === 1
      ? "wet"
      : explaining
        ? "pat"
        : "home";
  useEffect(() => {
    if (!good) setLater(false);
  }, [good]);
  return (
    <section className="opening" aria-label={t.label}>
      <div className="opening-words">
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        <p className="lead short">{short}</p>
        <p className="fine">{who}</p>
      </div>
      {children}
      <div className="scene">
        <Tonight now={night} alt={t.night[night]} onEnd={() => night === "dry" && setLater(true)} />
        <p className={`nurse-sees is-${status}`} aria-live={auto ? undefined : "polite"}>
          <span>{t.nurse}</span>
          <b key={status}>
            {!missed && !good && outcome && outcome !== "partial"
              ? t.asksAgain
              : status === "pending"
                ? t.waiting
                : UI[lang].status[status]}
          </b>
        </p>
        <How night={night} lang={lang} />
      </div>
      <div className="desk">
        <div className="desk-alma">
          <Alma text={asked} mood={!said ? "warm" : !done ? "listen" : good ? "proud" : "care"} />
          <p className="opening-says" key={asked}>
            {asked}
          </p>
        </div>
        <div className="desk-heard">
          <p className="desk-said">
            {!said ? (
              <span className="waiting">{explaining ? t.explaining : t.waiting}</span>
            ) : !done ? (
              `“${said.slice(0, shown)}`
            ) : outcome === "echo" ? (
              `“${said}”`
            ) : (
              <Sewn text={said} topicId={round.topicId} attempt={attempt} />
            )}
          </p>
          <p className="desk-verdict" role={auto ? undefined : "status"}>
            {outcome ? (
              <>
                <b>{t.verdict[outcome]}</b>{" "}
                {good && attempt === 2 ? t.gold : status === "call" ? t.twice : t.why[outcome]}
              </>
            ) : null}
          </p>
        </div>
        {goOn ? (
          <p className="desk-next">
            <button type="button" className="primary" ref={onward} onClick={next}>
              {explaining ? t.next : t.another}
            </button>
          </p>
        ) : (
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
                onFocus={takeOver}
                onChange={(e) => setMine(e.target.value)}
              />
              <button className="primary">{t.send}</button>
            </div>
            <p>
              {good && !auto ? (
                <a className="link" href="#/demo/stitches">
                  {t.rest}
                </a>
              ) : (
                <>
                  {t.or}{" "}
                  <button type="button" className="link" onClick={() => answer(sample.own)}>
                    {attempt === 1 ? t.mixedLabel : t.ownLabel}
                  </button>{" "}
                  <button type="button" className="link" onClick={() => answer(sample.wrong)}>
                    {t.wrongLabel}
                  </button>
                </>
              )}
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

/** Alma beside her question. She says each new line once. */
function Alma({ text, mood }: { text: string; mood: Mood }) {
  return (
    <div className="opening-alma" aria-hidden="true">
      <Face big text={mood === "warm" ? text : ""} mood={mood} />
    </div>
  );
}
