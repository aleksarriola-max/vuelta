import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { CARE } from "./careText";
import { UI, type Lang, type Strings } from "./i18n";
import { dayAtHome } from "./Day";
import { Sewn } from "./Sewn";
import { THREAD } from "./threadText";

type Shift = NonNullable<FunctionReturnType<typeof api.boards.shift>>;
const CLEAR = ["understood", "recovered", "helped"];
const clock = (at: number, lang: Lang) =>
  new Date(at).toLocaleTimeString(lang, { hour: "numeric", minute: "2-digit" });

/** How it goes at home, in one line. */
function homeLine(home: NonNullable<Shift["patients"][number]["home"]>, lang: Lang) {
  const t = THREAD[lang];
  return [
    t.homeDay(dayAtHome(home)),
    !home.shares && t.notShared,
    home.feels && t.feels[home.feels],
    home.check && t.checks[home.check],
    home.news.includes("worried") && t.news.worried,
    home.talkedAt && !home.news.length && t.weTalked,
  ]
    .filter(Boolean)
    .join(". ");
}

/** A spreadsheet runs a cell that starts like a formula. A quote in front keeps it as text. */
export const cell = (value: string) => {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
/** One row for each answer, so nothing a patient said gets summed up away. */
export function sheetOf(shift: Shift, lang: Lang, t: Strings) {
  const p = t.shiftPage;
  const rows = [[p.patient, p.pretend, t.cameFor, p.part, "Status", t.asked, p.words, "OK", "Time"]];
  for (const x of shift.patients)
    for (const topic of x.topics) {
      const who = [x.name, x.pretend ? "1" : "", x.plan[lang], topic.name[lang], t.status[topic.status]];
      if (!topic.answers.length) rows.push([...who, "", "", "", ""]);
      for (const a of topic.answers)
        rows.push([
          ...who,
          a.asked[lang],
          a.said ?? a.picked?.[lang] ?? p.gone,
          a.correct ? "1" : "0",
          new Date(a.at).toISOString(),
        ]);
    }
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** Everything that happened on one board, ready for the file: each patient, each part, in their words. */
export function ShiftPage({ token, lang }: { token: string; lang: Lang }) {
  const t = UI[lang];
  const p = t.shiftPage;
  const shift = useQuery(api.boards.shift, { boardToken: token });
  const erase = useMutation(api.boards.erase);
  const [asking, setAsking] = useState(false);
  if (shift === undefined) return <p>{t.loading}</p>;
  if (shift === null)
    return (
      <div className="shift">
        <h1>{t.badLink}</h1>
        <a className="ghost" href="#/demo">
          {p.back}
        </a>
      </div>
    );
  const clear = shift.patients.filter((x) => x.topics.every((y) => CLEAR.includes(y.status))).length;
  const download = () => {
    // The mark in front makes Excel read the accents.
    const url = URL.createObjectURL(new Blob(["\uFEFF", sheetOf(shift, lang, t)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "vuelta-shift.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <div className="shift">
      <header>
        <div>
          <h1>{p.title}</h1>
          <p>
            {new Date(shift.startedAt).toLocaleDateString(lang, { dateStyle: "long" })}.{" "}
            {p.lead(shift.patients.length, clear)}
          </p>
        </div>
        <div className="row-actions">
          <button className="primary small" onClick={() => window.print()}>
            {p.print}
          </button>
          <button className="ghost small" onClick={download}>
            {p.csv}
          </button>
        </div>
      </header>
      {shift.patients.map((x, i) => (
        <article key={i}>
          <div className="shift-who">
            <h2>{x.name}</h2>
            <p>{x.plan[lang]}</p>
            {x.flags.length > 0 && <p>{x.flags.map((f) => CARE[lang].about[f]).join(", ")}</p>}
            {x.pretend && <p className="fine">{p.pretend}</p>}
            {x.alert && <p className="alarm">{t.alert[x.alert]}</p>}
            {x.home && <p>{homeLine(x.home, lang)}</p>}
            {x.calledAt && <p className="fine">{p.called(clock(x.calledAt, lang))}</p>}
          </div>
          <div className="shift-parts">
            {x.topics.map((topic) => (
              <section key={topic.id} className={`is-${topic.status}`}>
                <h3>
                  {topic.name[lang]} <span>{t.status[topic.status]}</span>
                </h3>
                {topic.answers.map((a) => (
                  <p key={a.at}>
                    <time dateTime={new Date(a.at).toISOString()}>{clock(a.at, lang)}</time>
                    {a.said ? (
                      <Sewn text={a.said} topicId={topic.id} attempt={a.attempt} />
                    ) : a.picked ? (
                      <span>
                        {a.picked[lang]} <small>{p.picked}</small>
                      </span>
                    ) : (
                      <small>{p.gone}</small>
                    )}
                  </p>
                ))}
                {!topic.answers.length && <p className="fine">{p.none}</p>}
              </section>
            ))}
            {x.asks.length > 0 && (
              <section>
                <h3>{p.asks}</h3>
                {x.asks.map((q) => (
                  <p key={q}>“{q}”</p>
                ))}
              </section>
            )}
          </div>
        </article>
      ))}
      <footer>
        <p className="fine">
          {p.note} {t.disclaimer}
        </p>
        <div className="row-actions">
          <a className="ghost small" href="#/demo">
            {p.back}
          </a>
          {asking ? (
            <>
              <span role="alert">{p.sure}</span>
              <button
                className="danger small"
                onClick={() => void erase({ boardToken: token }).then(() => (location.hash = "#/demo"))}
              >
                {p.erase}
              </button>
              <button className="ghost small" onClick={() => setAsking(false)}>
                {t.talk.cancel}
              </button>
            </>
          ) : (
            <button className="ghost small" onClick={() => setAsking(true)}>
              {p.erase}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
