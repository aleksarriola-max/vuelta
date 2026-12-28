import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { guideOf } from "../convex/care/guides";
import { CARE } from "./careText";
import { dayAtHome, Signs, Today } from "./Day";
import { art } from "./felt";
import { UI, type Lang } from "./i18n";
import { THREAD } from "./threadText";

/** For whoever is at home with the patient: today's care, the signs, and a way to say "I'm worried". */
export function Family({ token, fallbackLang }: { token: string; fallbackLang: Lang }) {
  const home = useQuery(api.home.forFamily, { family: token });
  const worry = useMutation(api.home.worry);
  const [sent, setSent] = useState<"" | "reached" | "alone" | "failed">("");
  if (home === undefined) return <p className="patient">{UI[fallbackLang].loading}</p>;
  if (home === null)
    return (
      <div className="patient">
        <h2>{THREAD[fallbackLang].familyClosed}</h2>
      </div>
    );
  const lang = home.lang;
  const t = THREAD[lang];
  const day = dayAtHome(home);
  const waiting = home.worried || (sent === "reached" && !home.talkedAt);
  return (
    <div className="patient family" lang={lang}>
      <header>
        <img src={art("person-family.webp")} alt="" width="594" height="814" />
        <div>
          <h2>{t.familyTitle(home.patient)}</h2>
          <p>
            {guideOf(home.plan).name[lang]}. {CARE[lang].day(day)}.
          </p>
          {home.feels && <p className={`feels ${home.feels}`}>{t.feels[home.feels]}</p>}
        </div>
      </header>
      <section>
        <h3>{t.familyToday}</h3>
        <Today plan={home.plan} day={day} flags={home.flags} lang={lang} />
      </section>
      <section className="one-worse">
        <h3>{t.familySigns}</h3>
        <Signs plan={home.plan} lang={lang} />
      </section>
      <section>
        <button
          className="primary"
          disabled={waiting}
          onClick={() =>
            void worry({ family: token }).then(
              (r) => setSent(r.reached ? "reached" : "alone"),
              () => setSent("failed"),
            )
          }
        >
          {t.familyWorry}
        </button>
        <div role="status">
          {(waiting || sent === "alone") && (
            <>
              <p>
                <b>{t.familyWorryFirst}</b>
              </p>
              <p>{waiting ? t.familyReached : t.familyNotReached}</p>
            </>
          )}
          {!waiting && sent === "reached" && <p>{t.familyTalked}</p>}
          {sent === "failed" && <p className="error">{UI[lang].offline}</p>}
        </div>
      </section>
      {home.hard.length > 0 && (
        <section>
          <h3>{t.familyHard}</h3>
          <p>{t.familyHardWhat}</p>
          <ul>
            {home.hard.map((x) => (
              <li key={x.en}>{x[lang]}</li>
            ))}
          </ul>
        </section>
      )}
      <p className="help-now">{UI[lang].helpNow}</p>
      <footer className="fine">{t.familyDemo}</footer>
    </div>
  );
}
