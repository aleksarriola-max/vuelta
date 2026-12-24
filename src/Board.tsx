import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useMemo, useState } from "react";
import { api } from "../convex/_generated/api";
import { understand } from "../convex/voice/understand";
import { CARE } from "./careText";
import { dayAtHome } from "./Day";
import { UI, type Lang } from "./i18n";
import { IDEAS } from "./ideas";
import { errorText } from "./errorText";
import { Sewn } from "./Sewn";
import { Windows } from "./Windows";
import { THREAD } from "./threadText";

type Row = NonNullable<FunctionReturnType<typeof api.boards.get>>["patients"][number];

/** What came back from someone's home, only if they let the nurse see it. */
function AtHomeLine({
  home,
  lang,
  onTalked,
}: {
  home: NonNullable<Row["home"]>;
  lang: Lang;
  onTalked: () => void;
}) {
  const t = THREAD[lang];
  const calm = [
    home.feels && !home.news.includes("worse") && t.feels[home.feels],
    home.check && !home.news.includes("forgot") && t.checks[home.check],
  ].filter(Boolean);
  return (
    <div className={`from-home ${home.news.length ? "has-news" : ""}`}>
      <p className="from-day">{t.homeDay(dayAtHome(home))}</p>
      {!home.shares && <p>{t.notShared}</p>}
      {home.news.length > 0 && (
        <ul>
          {(["worse", "worried", "forgot"] as const)
            .filter((n) => home.news.includes(n))
            .map((n) => (
              <li key={n}>{t.news[n]}</li>
            ))}
        </ul>
      )}
      {calm.length > 0 && <p>{calm.join(". ")}.</p>}
      {home.talkedAt && !home.news.length && <p>{t.weTalked}.</p>}
      {home.news.length > 0 && (
        <button className="primary small" onClick={onTalked}>
          {t.weTalked}
        </button>
      )}
    </div>
  );
}

const ok = (s: string) => s === "understood" || s === "recovered" || s === "helped";

/** Words as they arrive. Nothing is judged until the patient confirms them. */
function Speaking({ text, checking, lang }: { text: string; checking: boolean; lang: Lang }) {
  const t = UI[lang];
  return (
    <div className="speaking">
      <p>{checking ? `“${text}”` : `“${text.replace(/[.,…]+$/, "")}…`}</p>
      <small>{checking ? t.checkingWords : t.speakingNow}</small>
    </div>
  );
}

/** For a nurse who doesn't speak the patient's language: the ideas in the answer, in hers. */
function Gist({
  topicId,
  attempt,
  said,
  from,
  lang,
}: {
  topicId: string;
  attempt: number;
  said: string;
  from: Lang;
  lang: Lang;
}) {
  const r = useMemo(() => understand(topicId, attempt, said), [topicId, attempt, said]);
  if (from === lang) return null;
  const t = UI[lang];
  const ideas = r.danger ? [r.danger] : r.ideas;
  if (!ideas.length) return null;
  return (
    <span className={`gist ${r.danger ? "bad" : ""}`}>
      {t.gistOf(from)}. {t.gist}: <b>{ideas.map((i) => IDEAS[i][lang]).join(", ")}</b>
    </span>
  );
}

export function Board({ token, lang, activePatient }: { token: string; lang: Lang; activePatient?: string }) {
  const t = UI[lang];
  const board = useQuery(api.boards.get, { boardToken: token });
  const speaking = useQuery(api.voice.live.onBoard, { boardToken: token });
  const add = useMutation(api.boards.addPatient);
  const evening = useMutation(api.boards.busyEvening);
  const settle = useMutation(api.boards.settle);
  const later = useMutation(api.home.twoDaysLater);
  const talked = useMutation(api.home.talked);
  const [note, setNote] = useState("");
  if (board === undefined)
    return (
      <section className="board">
        <p>{t.loading}</p>
      </section>
    );
  if (board === null)
    return (
      <section className="board">
        <h2>{t.badLink}</h2>
      </section>
    );

  const attempt = (work: Promise<unknown>) => {
    setNote("");
    work.catch((e) => setNote(errorText(e, t)));
  };
  const link = (p: string) => `${location.origin}${location.pathname}#/p/${p}`;
  const copy = async (p: string) => {
    try {
      await navigator.clipboard.writeText(link(p));
      setNote(t.copied);
    } catch {
      setNote(t.copyFailed);
    }
  };
  const doing = (p: (typeof board.patients)[number]) => {
    if (p.statuses.includes("call") || p.home?.news.length) return t.stCall;
    if (p.phase === "done") return p.statuses.includes("helped") ? t.stCalled : t.stDone;
    if (!p.opened) return t.stWaiting;
    if (p.statuses[p.topicIndex] === "reteaching" && p.phase === "watch") return t.stAgain;
    return p.phase === "ask" ? t.stAsking : t.stWatching;
  };

  const call = (p: Row) => p.statuses.includes("call");
  const worse = (p: Row) => !!p.home?.news.includes("worse");
  const news = (p: Row) => p.home?.news.length ?? 0;
  const finished = board.patients.some((p) => p.phase === "done");
  const crowded = board.patients.length > 2;
  // On a busy board, whoever needs a person comes first.
  const patients = crowded
    ? [...board.patients].sort(
        (a, b) =>
          Number(!!b.alert) - Number(!!a.alert) ||
          Number(worse(b)) - Number(worse(a)) ||
          Number(call(b)) - Number(call(a)) ||
          news(b) - news(a) ||
          Number(b.token === activePatient) - Number(a.token === activePatient) ||
          Number(a.phase === "done") - Number(b.phase === "done"),
      )
    : board.patients;

  return (
    <section className={`board on-dark ${crowded ? "crowded" : ""}`} aria-label={t.boardTab}>
      <div className="board-head">
        <div>
          <h2>{t.boardTitle}</h2>
          {crowded && (
            <p className="tally">
              {t.summary(
                board.patients.length,
                board.patients.filter((p) => call(p) || news(p)).length,
                board.patients.filter((p) => p.phase === "done").length,
              )}
            </p>
          )}
        </div>
        <div className="row-actions">
          {board.patients.length < 8 && (
            <>
              <button className="ghost small" onClick={() => attempt(add({ boardToken: token, lang }))}>
                {t.addPatient}
              </button>
              <button className="primary small" onClick={() => attempt(evening({ boardToken: token, lang }))}>
                {t.evening}
              </button>
            </>
          )}
          {finished && (
            <button
              className={board.patients.length < 8 ? "ghost small" : "primary small"}
              onClick={() =>
                attempt(
                  later({ boardToken: token }).then((n) =>
                    setNote(n ? THREAD[lang].laterNote : THREAD[lang].laterNone),
                  ),
                )
              }
            >
              {THREAD[lang].later}
            </button>
          )}
        </div>
      </div>
      <p className="note" role="status">
        {note || (board.patients.some((p) => p.auto && p.phase !== "done") ? t.eveningOn : "")}
      </p>
      {patients.map((p) => {
        const needsCall = call(p);
        const flagged = p.alert || p.asks.length > 0;
        const mine = p.token === activePatient;
        const open = !crowded || needsCall || mine || !!flagged || news(p) > 0;
        const score = t.score(
          p.statuses.filter((s) => s === "understood").length,
          p.statuses.filter(ok).length,
        );
        const missed = p.missed.filter(
          (m) => !needsCall || p.statuses[p.topics.findIndex((x) => x.id === m.topicId)] === "call",
        );
        return (
          <article
            key={p.token}
            className={`patient-row ${mine ? "mine" : ""} ${needsCall || news(p) ? "needs-call" : ""} ${open ? "" : "slim"}`}
          >
            <div className="row-head">
              <h3>
                {p.name} <small>{p.plan.name[lang]}</small>
              </h3>
              <p className="doing">{doing(p)}</p>
            </div>
            {speaking?.find((s) => s.patient === p.token) && (
              <Speaking {...speaking.find((s) => s.patient === p.token)!} lang={lang} />
            )}
            <Windows statuses={p.statuses} label={score} quiet={crowded && !needsCall} />
            {p.home && (
              <AtHomeLine
                home={p.home}
                lang={lang}
                onTalked={() => attempt(talked({ boardToken: token, patientToken: p.token }))}
              />
            )}
            {open && !(crowded && !mine) && (
              <ol className="topics">
                {p.topics.map((topic, i) => (
                  <li key={topic.id} className={`is-${p.statuses[i]}`}>
                    <b>{topic.name[lang]}</b>
                    <span>{t.status[p.statuses[i]]}</span>
                  </li>
                ))}
              </ol>
            )}
            {!crowded && p.flags.length > 0 && (
              <p className="board-flags">{p.flags.map((f) => CARE[lang].about[f]).join(" · ")}</p>
            )}
            {!crowded && <p className="score">{score}</p>}
            {p.told.length > 0 && !crowded && (
              <div className="told">
                <h4>{t.told}</h4>
                {p.told.map((a) => (
                  <p key={a.topicId}>
                    <Sewn text={a.said} topicId={a.topicId} attempt={a.attempt} />
                    <Gist {...a} from={p.lang} lang={lang} />
                  </p>
                ))}
              </div>
            )}
            {p.alert && (
              <p className="alarm" role="alert">
                {t.alert[p.alert]}
              </p>
            )}
            {p.asks.length > 0 && (
              <div className="missed">
                <h4>{t.asks}</h4>
                {p.asks.map((q) => (
                  <blockquote key={q.id}>“{q.text}”</blockquote>
                ))}
              </div>
            )}
            {missed.length > 0 && (needsCall || !crowded) && (
              <div className="missed">
                <h4>{needsCall ? t.callAbout : t.missedTitle}</h4>
                {(crowded ? missed.slice(-1) : missed).map((m) => (
                  <dl key={m.topicId + m.attempt}>
                    <dt>{t.asked}</dt>
                    <dd>{m.prompt[lang]}</dd>
                    <dt>{t.said}</dt>
                    <dd>
                      {m.ownWords ? (
                        <>
                          <Sewn text={m.said[lang]} topicId={m.topicId} attempt={m.attempt} />
                          <Gist
                            topicId={m.topicId}
                            attempt={m.attempt}
                            said={m.said[lang]}
                            from={p.lang}
                            lang={lang}
                          />
                        </>
                      ) : (
                        m.said[lang]
                      )}
                    </dd>
                    <dt>{t.point}</dt>
                    <dd>
                      <b>{m.point[lang]}</b>
                    </dd>
                  </dl>
                ))}
              </div>
            )}
            {(needsCall || (!mine && !p.auto)) && (
              <div className="row-actions">
                {needsCall && (
                  <>
                    <button
                      className="primary small"
                      onClick={() =>
                        attempt(settle({ boardToken: token, patientToken: p.token, as: "clear" }))
                      }
                    >
                      {t.talked}
                    </button>
                    <button
                      className="ghost small"
                      onClick={() =>
                        attempt(settle({ boardToken: token, patientToken: p.token, as: "again" }))
                      }
                    >
                      {t.askAgain}
                    </button>
                  </>
                )}
                {!mine && !p.auto && (
                  <>
                    <button className="ghost small" onClick={() => void copy(p.token)}>
                      {t.copyLink}
                    </button>
                    <a className="ghost small" href={link(p.token)} target="_blank" rel="noreferrer">
                      {t.openLink}
                    </a>
                  </>
                )}
              </div>
            )}
          </article>
        );
      })}
      {board.feed.length > 0 && (
        <div className="row-actions to-shift">
          <a className="ghost small" href={`#/shift/${token}`}>
            {t.shift}
          </a>
          <a className="ghost small" href={`#/doctor/${token}`}>
            {THREAD[lang].toDoctor}
          </a>
        </div>
      )}
      {board.feed.length > 0 && (
        <div className="feed">
          <h3>{t.feed}</h3>
          <ol>
            {board.feed.map((f) => (
              <li key={f.id} className={`is-${f.result}`}>
                <time dateTime={new Date(f.at).toISOString()}>
                  {new Date(f.at).toLocaleTimeString(lang, {
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </time>
                <span>
                  <b>{f.name}</b> {t.feedLine[f.result]} {f.topic[lang].toLowerCase()}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
