import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { Receipt } from "./Receipt";
import { AtHome } from "./AtHome";
import { Clip } from "./Clip";
import { errorText } from "./errorText";
import { UI, type Lang } from "./i18n";
import { HomeSheet } from "./HomeSheet";
import { Face } from "./Puppet";
import { Sewn } from "./Sewn";
import { cutOpens, sewn } from "./sound";
import { setVoice, voiceOn } from "./voice";
import { Windows } from "./Windows";
import { THREAD } from "./threadText";
import { Told } from "./Told";
import { AskNurse, Talk, type Settled } from "./Talk";

type Shown = {
  picked: string;
  reply: Settled;
  say: string | null;
  own: boolean;
  at: { topicId: string; attempt: number };
};

export function Patient({ token, fallbackLang }: { token: string; fallbackLang: Lang }) {
  const data = useQuery(api.patient.get, { token });
  const opened = useMutation(api.patient.opened);
  const setPhase = useMutation(api.patient.setPhase);
  const answer = useMutation(api.patient.answer);
  const home = useQuery(api.home.get, data && !data.step ? { token } : "skip");
  const [shown, setShown] = useState<Shown | null>(null); // feedback stays until the patient moves on
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [choicesFor, setChoicesFor] = useState(""); // the question whose list of answers is open
  const [asking, setAsking] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    void opened({ token }).catch(() => {});
  }, [opened, token]);
  // The database moves on before our reply arrives. Hold the question still until then.
  const [held, setHeld] = useState<{ step: NonNullable<NonNullable<typeof data>["step"]> } | null>(null);
  const live = data?.step ? { step: data.step } : null;
  const step = (held ?? live)?.step ?? null;
  const key = step ? `${step.topicIndex}-${step.attempt}` : "";
  const screen = shown ? "feedback" : step ? `${step.topicIndex}-${step.attempt}-${step.phase}` : "done";
  const firstScreen = useRef(true);
  useEffect(() => {
    if (!data) return;
    if (firstScreen.current) {
      firstScreen.current = false;
      // A judge on a phone: Alma is already talking, so bring her, her sound and her words into sight.
      if (heading.current?.closest(".judged") && innerWidth <= 860)
        heading.current.scrollIntoView({ block: "start" });
    } else {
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

  const send = async (picked: string, call: () => Promise<Settled>) => {
    if (!step || busy) return;
    setBusy(true);
    setHeld(live);
    setError("");
    try {
      const reply = await call();
      setShown({
        picked,
        reply,
        say: null,
        own: false,
        at: { topicId: step.topicId, attempt: step.attempt },
      });
    } catch (e) {
      setError(errorText(e, t));
    } finally {
      setHeld(null);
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
        <div className="says-verdict">
          <Face mood={reply.correct ? "proud" : "care"} text={reply.why} />
          <h2 ref={heading} tabIndex={-1} className={reply.correct ? "good" : "miss"}>
            {reply.correct ? t.right : toPerson ? t.wrongSecond : t.wrongFirst}
          </h2>
        </div>
        <p className={`picked ${reply.correct ? "good" : "miss"}`}>
          {shown.own ? <Sewn text={shown.picked} {...shown.at} /> : shown.picked}
        </p>
        <Told {...shown.at} said={shown.picked} own={shown.own} correct={reply.correct} lang={data.lang} />
        {shown.say && <p className="nurse-says">{shown.say}</p>}
        <p className="lead">{reply.why}</p>
        {!reply.correct && <p>{toPerson ? t.wrongSecondNext : t.wrongFirstNext}</p>}
        <button className="primary" onClick={() => setShown(null)}>
          {reply.next === "reteach" ? t.showAgain : reply.next === "done" ? t.finish : t.next}
        </button>
      </>
    );
  } else if (!step) {
    const call = data.statuses.includes("call");
    const sheet = (
      <HomeSheet
        topics={data.topics.map((x, i) => ({ ...x, said: data.step === null ? data.said[i] : null }))}
        plan={data.plan}
        flags={data.flags}
        statuses={data.statuses}
        patient={data.patient}
        lang={data.lang}
        t={t}
      />
    );
    body = (
      <>
        <h2 ref={heading} tabIndex={-1}>
          {home
            ? THREAD[data.lang].atHome
            : call
              ? t.doneCall
              : data.step === null && data.calledAt
                ? t.doneTalked
                : t.doneAll}
        </h2>
        {call && <p className="lead">{t.doneCallBody}</p>}
        {!home && !call && <p className="lead">{t.notDischarge}</p>}
        {data.step === null && data.finishedAt && (
          <Receipt at={data.finishedAt} calledAt={data.calledAt} call={call} home={!!home} lang={data.lang} />
        )}
        {data.kind === "demo" ? (
          <AtHome token={token} plan={data.plan} flags={data.flags} lang={data.lang}>
            {sheet}
          </AtHome>
        ) : (
          sheet
        )}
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
          nurseVoice={step.nurseVoice}
          lang={data.lang}
          t={t}
          onEnded={() => void go("ask")}
        />
        <button
          className="primary to-question"
          onClick={() => {
            // Phones only let her talk later if this tap makes a sound, and the clip's own button doesn't count.
            if (voiceOn()) setVoice(true);
            void go("ask");
          }}
        >
          {t.ready}
        </button>
      </>
    );
  } else if (choicesFor !== key) {
    body = (
      <>
        <h2 ref={heading} tabIndex={-1} className="question">
          {step.openPrompt}
        </h2>
        <Talk
          key={key}
          token={token}
          lang={data.lang}
          step={step}
          demo={data.kind === "demo"}
          onSending={(sending) => setHeld(sending ? live : null)}
          onSettled={(said, result, say) => {
            if (result.correct) sewn(step.attempt === 2);
            else cutOpens();
            setShown({
              picked: said,
              reply: result,
              say,
              own: true,
              at: { topicId: step.topicId, attempt: step.attempt },
            });
          }}
          onChoices={() => setChoicesFor(key)}
        />
        <button className="ghost" onClick={() => void go("watch")}>
          {t.replay}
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
                void send(text, () =>
                  answer({ token, topicIndex: step.topicIndex, attempt: step.attempt, choice }),
                )
              }
            >
              {text}
            </button>
          ))}
        </div>
        <button className="ghost" onClick={() => setChoicesFor("")}>
          {t.talk.speak}
        </button>
        <button className="ghost" onClick={() => void go("watch")}>
          {t.replay}
        </button>
      </>
    );
  }

  return (
    <div className="patient" lang={data.lang}>
      <header>
        <Windows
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
      {asking ? (
        <AskNurse token={token} lang={data.lang} close={() => setAsking(false)} />
      ) : (
        <button className="ask-open" onClick={() => setAsking(true)}>
          {t.talk.askOpen}
        </button>
      )}
      <p className="help-now">{t.helpNow}</p>
      <footer className="fine">
        {t.disclaimer}{" "}
        <a href={data.sourceUrl} target="_blank" rel="noreferrer">
          {t.source}
        </a>
      </footer>
    </div>
  );
}
