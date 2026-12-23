import { useQuery } from "convex/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { GUIDES } from "../convex/care/guides";
import { SCRIPTS } from "../convex/content";
import { echoes } from "../convex/voice/echo";
import { OPEN_QUESTIONS } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { CARE_SAMPLES } from "./careSamples";
import { Doll } from "./Doll";
import { lightArt, useStill, whenIdle } from "./felt";
import { UI, type Lang } from "./i18n";
import { Face, type Mood } from "./Puppet";
import { Sewn } from "./Sewn";
import { SITE } from "./siteText";
import { cutOpens, sewn } from "./sound";
import { Suture, type TopicStatus } from "./Suture";

/** What it shows by itself, once, to someone who only looks. */
const SHOW = ["stitches", "ankle"];

/**
 * The first screen is the scene, not a page with a picture on it. Alma stands
 * in front of the moon with a doll beside her. Touch where it hurts and she
 * asks about that. Answer well and the cut gets sewn, and the lights come on
 * down the street. The decision is the real one, made by the same code the
 * patient's phone uses.
 */
type Words = { lang: Lang; title: string; lead: string; short: string };
export function Stage({ lang, title, lead, short }: Words) {
  const t = SITE[lang].home.try;
  const still = useStill();
  const [plan, setPlan] = useState("stitches");
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [said, setSaid] = useState("");
  const [shown, setShown] = useState(0);
  const [mine, setMine] = useState("");
  const [auto, setAuto] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const [lamps, setLamps] = useState(false); // the lit street can wait until everything else is here
  // The words for the other eleven plans come from the database, without the right answers.
  const rounds = useQuery(api.care.round.all, { lang });
  const ready = !!rounds;
  const round = rounds?.find((r) => r.plan === plan) ?? {
    plan: "stitches",
    topicId: "dry",
    ask: OPEN_QUESTIONS.dry.map((q) => q[lang]),
    main: SCRIPTS.dry.main,
    reteach: SCRIPTS.dry.reteach,
  };
  const samples = (topicId: string) =>
    CARE_SAMPLES[topicId]?.map((s) => s[lang]) ?? [
      { own: t.mixed, wrong: t.wrong },
      { own: t.right, wrong: t.wrong },
    ];
  const sample = samples(round.topicId)[attempt - 1];

  const clear = (to: string) => {
    setPlan(to);
    setAttempt(1);
    setExplaining(false);
    setSaid("");
    setMine("");
  };
  // The page came with this screen already written. Now the real one is here.
  useLayoutEffect(() => document.getElementById("first")?.remove(), []);
  useEffect(() => {
    setAuto(true);
    clear("stitches");
  }, [lang]);
  // Any touch stops it.
  useEffect(() => {
    if (!auto) return;
    const ids: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, what: () => void) => ids.push(setTimeout(what, ms));
    SHOW.forEach((id, i) => {
      const r = rounds?.find((x) => x.plan === id);
      if (i && !r) return;
      const from = i * 22_000;
      const says = samples(r?.topicId ?? "dry");
      at(from, () => i && clear(id));
      at(from + (i ? 3200 : 1200), () => setSaid(says[0].wrong));
      at(from + 7500, () => {
        setSaid("");
        setAttempt(2);
        setExplaining(true);
      });
      at(from + 13_500, () => setExplaining(false));
      at(from + 16_000, () => setSaid(says[1].own));
    });
    return () => ids.forEach(clearTimeout);
  }, [auto, t, ready]);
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
  const heard = done && !auto ? `${plan} ${attempt} ${said} ${outcome}` : "";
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
  const pick = (id: string) => {
    setAuto(false);
    clear(ready ? id : "stitches");
  };
  /** On a phone the crosses are too small to choose between, so a tap brings the next one. */
  const turn = () => pick(GUIDES[(GUIDES.findIndex((g) => g.id === plan) + 1) % GUIDES.length].id);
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
  const asked = explaining ? round.reteach[lang] : round.ask[attempt - 1];
  const name = GUIDES.find((g) => g.id === plan)!.name[lang];
  return (
    <section className={`opening ${good ? "lit" : ""}`} aria-label={t.label}>
      <div className="opening-street" aria-hidden="true">
        <img
          src={lightArt("street-off")}
          alt=""
          fetchPriority="high"
          onLoad={() => setTimeout(() => whenIdle(() => setLamps(true)), 1500)}
        />
        {(lamps || good) && <img className="on" src={lightArt("street-on")} alt="" />}
      </div>
      <div className="opening-words">
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        <p className="lead short">{short}</p>
      </div>
      <p className="opening-says" key={asked}>
        {asked}
      </p>
      <Alma text={asked} mood={!said ? "warm" : !done ? "listen" : good ? "proud" : "care"} />
      <div className="opening-doll">
        {auto && <span className="opening-touch">{t.touch}</span>}
        <Doll
          picked={plan}
          thread={good ? (attempt === 2 ? "gold" : "violet") : "open"}
          label={t.doll}
          lang={lang}
          onPick={pick}
        />
        <button type="button" className="doll-turn" onClick={turn}>
          <span className="sr-only">{t.turn}</span>
        </button>
      </div>
      <div className="opening-band">
        <Suture key={plan} statuses={[status, "pending", "pending"]} label="" />
      </div>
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
      <div className="desk on-dark">
        <div>
          <p className="desk-said">
            {!said ? (
              <span className="waiting">{explaining ? t.explaining : name}</span>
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
                onFocus={() => setAuto(false)}
                onChange={(e) => setMine(e.target.value)}
              />
              <button className="primary">{t.send}</button>
            </div>
            <p>
              {good && !auto ? (
                <a className="link" href={`#/demo/${plan}`}>
                  {t.rest}
                </a>
              ) : (
                <>
                  {t.or}{" "}
                  <button type="button" className="link" onClick={() => answer(sample.own)}>
                    {round.topicId === "dry" && attempt === 1 ? t.mixedLabel : t.ownLabel}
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

/** Alma at full size, in front of the moon. She says each new line once. */
function Alma({ text, mood }: { text: string; mood: Mood }) {
  return (
    <div className="opening-alma" aria-hidden="true">
      <Face big text={mood === "warm" ? text : ""} mood={mood} />
    </div>
  );
}
