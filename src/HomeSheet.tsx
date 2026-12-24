import { createPortal } from "react-dom";
import { guideOf, type Flag, type Kind } from "../convex/care/guides";
import { SHEET, TOPIC_LINES } from "../convex/crew/sheet";
import { CARE } from "./careText";
import type { Lang, Strings } from "./i18n";
import { Sewn } from "./Sewn";
import type { TopicStatus } from "./Windows";

type Topic = { id: string; name: string; said: { text: string; attempt: number } | null };

/**
 * What the patient takes home: the approved instructions, and beside each part
 * the answer they gave when they got it right. Only sheet lines and the
 * patient's own words. Nothing here is written by a model.
 */
export function HomeSheet({
  topics,
  plan,
  flags,
  statuses,
  patient,
  lang,
  t,
}: {
  topics: Topic[];
  plan: string;
  flags: Flag[];
  statuses: TopicStatus[];
  patient: string;
  lang: Lang;
  t: Strings;
}) {
  const guide = guideOf(plan);
  const c = CARE[lang];
  // The stitches sheet keeps its lines beside each part. The other plans list theirs once, below.
  const byPart = plan === "stitches";
  const kinds: Kind[] = byPart ? [] : ["now", "call", "do", "dont"];
  const page = (
    <>
      <header>
        <h3>{t.sheet.title}</h3>
        <p>
          {patient} · {guide.name[lang]}
        </p>
      </header>
      {topics.map((topic, i) => (
        <article key={topic.id} className={`is-${statuses[i]}`}>
          <h4>{topic.name}</h4>
          <p className="state">{t.status[statuses[i]]}</p>
          {topic.said && (
            <p className="yours">
              <span>{t.sheet.yours}</span>{" "}
              <Sewn text={topic.said.text} topicId={topic.id} attempt={topic.said.attempt} />
            </p>
          )}
          {byPart && (
            <ul>
              {SHEET.filter((l) => TOPIC_LINES[topic.id].includes(l.n)).map((l) => (
                <li key={l.n}>{l.text[lang]}</li>
              ))}
            </ul>
          )}
        </article>
      ))}
      {flags.map(
        (f) =>
          guide.flags[f] && (
            <p key={f} className="plan-own">
              {guide.flags[f]![lang]}
            </p>
          ),
      )}
      {kinds.map((k) => {
        const lines = guide.lines.filter((l) => l.kind === k);
        return (
          lines.length > 0 && (
            <article key={k}>
              <h4>{c.kinds[k]}</h4>
              <ul>
                {lines.map((l) => (
                  <li key={l.text.en}>{l.text[lang]}</li>
                ))}
              </ul>
            </article>
          )
        );
      })}
      <article>
        <h4>{c.days}</h4>
        <ul>
          {guide.days.map((d) => (
            <li key={d.from}>
              <b>{d.when[lang]}:</b> {d.text[lang]}
            </li>
          ))}
        </ul>
      </article>
    </>
  );
  return (
    <section className="home-sheet" aria-label={t.sheet.title}>
      {page}
      <button className="primary" onClick={() => window.print()}>
        {t.sheet.save}
      </button>
      {/* On paper only this copy exists, without the rest of the site around it. */}
      {createPortal(
        <div className="home-sheet on-paper" aria-hidden="true">
          {page}
          <p className="note">{t.disclaimer}</p>
        </div>,
        document.body,
      )}
    </section>
  );
}
