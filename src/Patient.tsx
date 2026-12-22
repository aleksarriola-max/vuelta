import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { Clip } from "./Clip";
import { UI, type Lang, type Strings } from "./i18n";
import { Suture } from "./Suture";

type Reply = { correct: boolean; choice: number; why: string; next: "reteach" | "topic" | "done" };
type Shown = { prompt: string; options: string[]; reply: Reply };

export const errorText = (e: unknown, t: Strings) =>
  (e as { data?: { code?: string } })?.data?.code === "TOO_BUSY" ? t.busy : t.offline;

export function Patient({ token, fallbackLang }: { token: string; fallbackLang: Lang }) {
  const data = useQuery(api.patient.get, { token });
  const opened = useMutation(api.patient.opened);
  const setPhase = useMutation(api.patient.setPhase);
  const answer = useMutation(api.patient.answer);
  const simulate = useMutation(api.patient.simulateMiss);
  const [shown, setShown] = useState<Shown | null>(null); // feedback stays until the patient moves on
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    void opened({ token }).catch(() => {});
  }, [opened, token]);
  const step = data?.step ?? null;
  const screen = shown ? "feedback" : step ? `${step.topicIndex}-${step.attempt}-${step.phase}` : "done";
  const firstScreen = useRef(true);
  useEffect(() => {
    if (!data) return;
    if (firstScreen.current) firstScreen.current = false;
    else {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "nearest" });
    }
  }, [screen, !data]);

  if (data === undefined)
    return (
      <div className="patient">
        <p>{UI[fallbackLang].loading}</p>
      </div>
    );
  if (data === null)
    return (
      <div className="patient">
        <h1>{UI[fallbackLang].badLink}</h1>
      </div>
    );
  const t = UI[data.lang];

  const send = async (call: () => Promise<Reply>) => {
    if (!step || busy) return;
    setBusy(true);
    setError("");
    try {
      const reply = await call();
      setShown({ prompt: step.prompt, options: step.options, reply });
    } catch (e) {
      setError(errorText(e, t));
    } finally {
      setBusy(false);
    }
  };
  const go = async (phase: "watch" | "ask") => {
    if (!step) return;
    setError("");
    try {
      await setPhase({ token, topicIndex: step.topicIndex, attempt: step.attempt, phase });
    } catch (e) {
      setError(errorText(e, t));
    }
  };

  let body;
  if (shown) {
    const { reply } = shown;
    const toPerson = !reply.correct && reply.next !== "reteach";
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className={reply.correct ? "good" : "miss"}>
          {reply.correct ? t.right : toPerson ? t.wrongSecond : t.wrongFirst}
        </h2>
        <p className={`picked ${reply.correct ? "good" : "miss"}`}>{shown.options[reply.choice]}</p>
        <p className="lead">{reply.why}</p>
        {!reply.correct && <p>{toPerson ? t.wrongSecondNext : t.wrongFirstNext}</p>}
        <button className="primary" onClick={() => setShown(null)}>
          {reply.next === "reteach" ? t.showAgain : reply.next === "done" ? t.finish : t.next}
        </button>
      </>
    );
  } else if (!step) {
    const call = data.statuses.includes("call");
    body = (
      <>
        <h2 ref={heading} tabIndex={-1}>
          {call ? t.doneCall : t.doneAll}
        </h2>
        {call && <p className="lead">{t.doneCallBody}</p>}
        <ul className="recap">
          {data.topics.map((topic, i) => (
            <li key={topic.id} className={`is-${data.statuses[i]}`}>
              <b>{topic.name}</b>
              <span>{t.status[data.statuses[i]]}</span>
            </li>
          ))}
        </ul>
      </>
    );
  } else if (step.phase === "watch") {
    body = (
      <>
        <h2 ref={heading} tabIndex={-1}>
          {step.attempt === 2 ? t.again : data.topics[step.topicIndex].name}
        </h2>
        <Clip
          key={`${step.topicIndex}-${step.attempt}-${step.videoUrl}`}
          script={step.script}
          topicId={step.topicId}
          second={step.attempt === 2}
          videoUrl={step.videoUrl}
          lang={data.lang}
          t={t}
          onEnded={() => void go("ask")}
        />
        <button className="primary" onClick={() => void go("ask")}>
          {t.ready}
        </button>
      </>
    );
  } else {
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className="question">
          {step.prompt}
        </h2>
        <div className="options">
          {step.options.map((text, choice) => (
            <button
              key={text}
              disabled={busy}
              onClick={() =>
                void send(() => answer({ token, topicIndex: step.topicIndex, attempt: step.attempt, choice }))
              }
            >
              {text}
            </button>
          ))}
        </div>
        <button className="ghost" onClick={() => void go("watch")}>
          {t.replay}
        </button>
        {data.kind === "demo" && (
          <button
            className="demo-miss"
            disabled={busy}
            onClick={() =>
              void send(() => simulate({ token, topicIndex: step.topicIndex, attempt: step.attempt }))
            }
          >
            {t.seeMiss}
          </button>
        )}
      </>
    );
  }

  return (
    <div className="patient" lang={data.lang}>
      <header>
        <Suture
          statuses={data.statuses}
          label={data.topics.map((x, i) => `${x.name}: ${t.status[data.statuses[i]]}`).join(". ")}
        />
        {step && !shown && <p className="fine">{t.topicOf(step.topicIndex + 1, data.topics.length)}</p>}
      </header>
      <div className="screen" key={screen}>
        {body}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <footer className="fine">
        {t.disclaimer}{" "}
        <a href={data.sourceUrl} target="_blank" rel="noreferrer">
          {t.source}
        </a>
      </footer>
    </div>
  );
}
