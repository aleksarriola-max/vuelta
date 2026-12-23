import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { UI, type Lang } from "./i18n";
import { errorText } from "./errorText";
import { THREAD } from "./threadText";
import { art } from "./felt";

const FEW = 5;

/** What the doctor sees: which parts are hard, and which of the two approved explanations goes first. */
export function DoctorPage({ token, lang }: { token: string; lang: Lang }) {
  const t = THREAD[lang];
  const seen = useQuery(api.home.lessons, { boardToken: token });
  const begin = useMutation(api.home.beginWith);
  const [note, setNote] = useState("");
  const [all, setAll] = useState(false);
  if (seen === undefined) return <p>{UI[lang].loading}</p>;
  const back = (
    <button className="ghost small" onClick={() => history.back()}>
      {t.back}
    </button>
  );
  if (seen === null)
    return (
      <div className="shift">
        <h1>{UI[lang].badLink}</h1>
        {back}
      </div>
    );
  const { total } = seen;
  return (
    <div className="shift doctor">
      <header>
        <img src={art("person-doctor.webp")} alt="" width="594" height="814" />
        <div>
          <h1>{t.doctorTitle}</h1>
          <p>{t.doctorLead}</p>
        </div>
        {back}
      </header>
      {total.people > 0 && (
        <section className="doctor-all">
          <div className="doctor-bar" aria-hidden="true">
            {(["one", "two", "person"] as const).map(
              (k) => total[k] > 0 && <i key={k} className={k} style={{ flexGrow: total[k] }} />,
            )}
          </div>
          <dl>
            {(["one", "two", "person"] as const).map((k) => (
              <div key={k} className={k}>
                <dt>{t.bars[k]}</dt>
                <dd>{total[k]}</dd>
              </div>
            ))}
          </dl>
          <p>
            {t.ofParts(total.people)}. {total.faded > 0 && `${t.faded(total.faded)}. `}
            {t.doctorSmall(seen.patients)}
          </p>
        </section>
      )}
      {!seen.parts.length ? <p className="lead">{t.none}</p> : <h2>{t.hardest}</h2>}
      {seen.parts.slice(0, all ? undefined : FEW).map((p) => (
        <article key={p.topicId}>
          <div className="shift-who">
            <h3>{p.name[lang]}</h3>
            <p>{p.plan[lang]}</p>
            <p className="doctor-count">{t.counts(p.two, p.person, p.faded)}</p>
          </div>
          <div className="doctor-ways">
            {[p.secondFirst ? 1 : 0, p.secondFirst ? 0 : 1].map((way, place) => (
              <div key={way} className={place ? "" : "leads"}>
                <h4>{place ? t.second : t.first}</h4>
                <p>{p.ways[way][lang]}</p>
                {place === 1 && (
                  <button
                    className="ghost small"
                    onClick={() => {
                      setNote("");
                      begin({ boardToken: token, topicId: p.topicId, second: way === 1 }).catch((e) =>
                        setNote(errorText(e, UI[lang])),
                      );
                    }}
                  >
                    {t.swap}
                  </button>
                )}
                {place === 0 && p.secondFirst && <p className="fine">{t.swapped}</p>}
              </div>
            ))}
          </div>
        </article>
      ))}
      {!all && seen.parts.length > FEW && (
        <button className="ghost" onClick={() => setAll(true)}>
          {t.all(seen.parts.length)}
        </button>
      )}
      <p role="status" className="error">
        {note}
      </p>
      <footer>
        <p className="fine">{UI[lang].disclaimer}</p>
      </footer>
    </div>
  );
}
