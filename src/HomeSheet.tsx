import { createPortal } from "react-dom";
import { SHEET, TOPIC_LINES } from "../convex/crew/sheet";
import type { Lang, Strings } from "./i18n";
import { Sewn } from "./Sewn";
import type { TopicStatus } from "./Suture";

type Topic = { id: string; name: string; said: { text: string; attempt: number } | null };

/**
 * What the patient takes home: the approved instructions, and beside each part
 * the answer they gave when they got it right. Only sheet lines and the
 * patient's own words. Nothing here is written by a model.
 */
export function HomeSheet({
  topics,
  statuses,
  patient,
  lang,
  t,
}: {
  topics: Topic[];
  statuses: TopicStatus[];
  patient: string;
  lang: Lang;
  t: Strings;
}) {
  const page = (
    <>
      <header>
        <h3>{t.sheet.title}</h3>
        <p>{patient}</p>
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
          <ul>
            {SHEET.filter((l) => TOPIC_LINES[topic.id].includes(l.n)).map((l) => (
              <li key={l.n}>{l.text[lang]}</li>
            ))}
          </ul>
        </article>
      ))}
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
