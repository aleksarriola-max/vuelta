import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { UI, type Lang } from "./i18n";
import { errorText } from "./Patient";
import { Suture } from "./Suture";

const ok = (s: string) => s === "understood" || s === "recovered";

export function Board({ token, lang, activePatient }: { token: string; lang: Lang; activePatient?: string }) {
  const t = UI[lang];
  const board = useQuery(api.boards.get, { boardToken: token });
  const add = useMutation(api.boards.addPatient);
  const markCalled = useMutation(api.boards.markCalled);
  const [note, setNote] = useState("");
  if (board === undefined) return <section className="board"><p>{t.loading}</p></section>;
  if (board === null) return <section className="board"><h2>{t.badLink}</h2></section>;

  const attempt = (work: Promise<unknown>) => { setNote(""); work.catch((e) => setNote(errorText(e, t))); };
  const link = (p: string) => `${location.origin}${location.pathname}#/p/${p}`;
  const copy = async (p: string) => {
    try { await navigator.clipboard.writeText(link(p)); setNote(t.copied); } catch { setNote(t.copyFailed); }
  };
  const doing = (p: (typeof board.patients)[number]) => {
    if (p.statuses.includes("call") && !p.calledAt) return t.stCall;
    if (p.phase === "done") return p.calledAt ? t.stCalled : t.stDone;
    if (!p.opened) return t.stWaiting;
    if (p.statuses[p.topicIndex] === "reteaching" && p.phase === "watch") return t.stAgain;
    return p.phase === "ask" ? t.stAsking : t.stWatching;
  };

  return (
    <section className="board" aria-label={t.boardTab}>
      <div className="board-head">
        <h2>{t.boardTitle}</h2>
        {board.patients.length < 8 ? <button className="ghost small" onClick={() => attempt(add({ boardToken: token, lang }))}>{t.addPatient}</button> : <p className="fine">{t.boardFull}</p>}
      </div>
      <p className="note" role="status">{note}</p>
      {board.patients.map((p) => {
        const needsCall = p.statuses.includes("call") && !p.calledAt;
        return (
          <article key={p.token} className={`patient-row ${needsCall ? "needs-call" : ""}`}>
            <div className="row-head">
              <h3>{p.name}</h3>
              <p className="doing" aria-live="polite">{doing(p)}</p>
            </div>
            <Suture statuses={p.statuses} label={t.score(p.statuses.filter((s) => s === "understood").length, p.statuses.filter(ok).length)} />
            <ol className="topics">
              {board.topics.map((topic, i) => (
                <li key={topic.id} className={`is-${p.statuses[i]}`}><b>{topic.name[lang]}</b><span>{t.status[p.statuses[i]]}</span></li>
              ))}
            </ol>
            <p className="score">{t.score(p.statuses.filter((s) => s === "understood").length, p.statuses.filter(ok).length)}</p>
            {p.missed.length > 0 && (
              <div className="missed">
                <h4>{needsCall ? t.callAbout : t.missedTitle}</h4>
                {/* For a call, only the topics that were missed twice. */}
                {p.missed.filter((m) => !needsCall || p.statuses[board.topics.findIndex((x) => x.id === m.topicId)] === "call").map((m) => (
                  <dl key={m.topicId + m.attempt}>
                    <dt>{t.asked}</dt><dd>{m.prompt[lang]}</dd>
                    <dt>{t.said}</dt><dd>{m.said[lang]}</dd>
                    <dt>{t.point}</dt><dd><b>{m.point[lang]}</b></dd>
                  </dl>
                ))}
              </div>
            )}
            <div className="row-actions">
              {needsCall && <button className="primary small" onClick={() => attempt(markCalled({ boardToken: token, patientToken: p.token }))}>{t.markCalled}</button>}
              {p.token !== activePatient && (
                <>
                  <button className="ghost small" onClick={() => void copy(p.token)}>{t.copyLink}</button>
                  <a className="ghost small" href={link(p.token)} target="_blank" rel="noreferrer">{t.openLink}</a>
                </>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
