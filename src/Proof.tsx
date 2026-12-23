import { PageAlma } from "./Puppet";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { api } from "../convex/_generated/api";
import { score } from "../eval/score";
import { BLIND, HELD_OUT, scoreSpoken } from "../eval/spoken";
import { checkDraft } from "../convex/crew/guards";
import { Crowd } from "./Crowd";
import { UI, type Lang } from "./i18n";
import { Marked } from "./marks";
import { SITE } from "./siteText";
import { Versus } from "./Versus";

const dollars = (micros: number) => `$${(micros / 1e6).toFixed(micros < 10_000 ? 4 : 2)}`;
const span = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
};

export function ProofPage({ lang }: { lang: Lang }) {
  const t = SITE[lang].proof;
  const names = SITE[lang].guards.names;
  const exam = useMemo(score, []);
  const [ear, unseen] = useMemo(() => [scoreSpoken(), scoreSpoken(HELD_OUT)], []);
  const [pick, setPick] = useState(exam.missed[0].id);
  const chosen = exam.rows.find((r) => r.id === pick)!;
  return (
    <main className="page">
      <header className="page-head">
        <h1>{t.title}</h1>
        <p className="lead">{t.intro}</p>
        <PageAlma mood="warm" />
      </header>
      <nav className="page-doors" aria-label={t.title}>
        {SITE[lang].home.doors
          .filter(([href]) => href !== "#/proof")
          .map(([href, name, text]) => (
            <a key={href} href={href}>
              <b>{name}</b>
              <span>{text}</span>
            </a>
          ))}
      </nav>
      <Versus lang={lang} />
      <Crowd lang={lang} />
      <section>
        <h2>{t.examTitle}</h2>
        <div className="exam">
          <div>
            <dl className="figures">
              <div>
                <dd>
                  {exam.caught}/{exam.planted}
                </dd>
                <dt>{t.caught}</dt>
              </div>
              <div>
                <dd>
                  {exam.falseAlarms}/{exam.safe}
                </dd>
                <dt>{t.alarms}</dt>
              </div>
            </dl>
            <p>{t.examBody}</p>
          </div>
          <div>
            <p>{t.pick}</p>
            <div className="marks">
              {exam.rows.map((r) => (
                <button
                  key={r.id}
                  className={r.error ? (r.stopped ? "caught" : "missed-mark") : "safe"}
                  aria-pressed={r.id === pick}
                  aria-label={`${r.id}: ${r.error ? (r.stopped ? t.legend[0] : t.legend[1]) : t.legend[2]}`}
                  onClick={() => setPick(r.id)}
                >
                  <Mark kind={r.error ? (r.stopped ? "caught" : "missed") : "safe"} />
                </button>
              ))}
            </div>
            <ul className="legend">
              <li>
                <Mark kind="caught" />
                {t.legend[0]}
              </li>
              <li>
                <Mark kind="missed" />
                {t.legend[1]}
              </li>
              <li>
                <Mark kind="safe" />
                {t.legend[2]}
              </li>
            </ul>
          </div>
        </div>
        <div className="chosen" aria-live="polite">
          <p>
            <b>{chosen.id}</b> {chosen.error ? (t.errors[chosen.error] ?? chosen.error) : t.none}.{" "}
            {chosen.stopped ? `${t.stopped}: ${chosen.by.map((g) => names[g]).join(", ")}` : t.passed}.
          </p>
          <blockquote lang={chosen.lang}>
            <Marked
              text={chosen.script}
              quotes={checkDraft({ ...chosen, variant: "main" })
                .findings.filter((f) => f.quote.length < 90)
                .map((f) => f.quote)}
            />
          </blockquote>
        </div>
      </section>
      <section>
        <h2>{t.earTitle}</h2>
        <dl className="figures">
          <div>
            <dd>
              {ear.right + unseen.right}/{ear.rows.length + unseen.rows.length}
            </dd>
            <dt>{t.earKnown}</dt>
          </div>
          <div>
            <dd>
              {BLIND.right}/{BLIND.of}
            </dd>
            <dt>{t.earBlind}</dt>
          </div>
          <div>
            <dd>
              {ear.dangerPassed + unseen.dangerPassed}/{ear.wrongs + unseen.wrongs}
            </dd>
            <dt>{t.earDanger}</dt>
          </div>
        </dl>
        <p className="measure">{t.earBody}</p>
      </section>
      <details className="cases">
        <summary>{t.every}</summary>
        <div className="scroll" tabIndex={0} role="region" aria-label={t.every}>
          <table>
            <thead>
              <tr>
                {t.cols.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {exam.rows.map((r) => (
                <tr key={r.id} className={r.right ? "" : "wrong"}>
                  <td>{r.id}</td>
                  <td lang={r.lang}>{r.script}</td>
                  <td>{r.error ? (t.errors[r.error] ?? r.error) : t.none}</td>
                  <td>{r.stopped ? `${t.stopped}: ${r.by.map((g) => names[g]).join(", ")}` : t.passed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <Evidence lang={lang} />
      <section>
        <h2>{t.limitsTitle}</h2>
        <ul className="limits">
          {t.limits.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Mark({ kind }: { kind: "caught" | "missed" | "safe" }) {
  return (
    <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
      {kind === "caught" ? (
        <>
          <path d="M1 15h28" stroke="#17684f" strokeWidth="2.5" />
          <path d="M9 6l12 18M21 6L9 24" stroke="#3f35c8" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : kind === "missed" ? (
        <path d="M1 15q14-20 28 0-14 20-28 0z" fill="#e2683f" stroke="#b3330f" strokeWidth="2" />
      ) : (
        <>
          <path d="M1 15h28" stroke="#9db5ad" strokeWidth="2.5" />
          <circle cx="15" cy="15" r="4.5" fill="#17684f" />
        </>
      )}
    </svg>
  );
}

function Evidence({ lang }: { lang: Lang }) {
  const t = UI[lang];
  const test = useQuery(api.results.publicTest, {});
  const job = useQuery(api.results.publicJob, {});
  const bench = useQuery(api.results.hedraBench, {});
  const pct = (n: number) => `${Math.round((n / test!.topics) * 100)}%`;
  return (
    <div className="evidence">
      <section>
        <h2>{t.whyTitle}</h2>
        {t.why.map((w) => (
          <p key={w.url}>
            {w.text}{" "}
            <a href={w.url} target="_blank" rel="noreferrer">
              {w.link}
            </a>
          </p>
        ))}
      </section>
      <section>
        <h2>{t.testTitle}</h2>
        {!test ? (
          <p>{t.loading}</p>
        ) : test.people === 0 ? (
          <p>{t.testNone}</p>
        ) : (
          <>
            <p>{t.testSome(test.people)}</p>
            <dl className="figures">
              <div>
                <dd>{pct(test.first)}</dd>
                <dt>{t.testFirst}</dt>
              </div>
              <div>
                <dd>{pct(test.after)}</dd>
                <dt>{t.testAfter}</dt>
              </div>
            </dl>
            <p className="fine">{t.testNote}</p>
          </>
        )}
      </section>
      <section>
        <h2>{t.jobTitle}</h2>
        {job === undefined ? (
          <p>{t.loading}</p>
        ) : !job ? (
          <p>{t.jobNone}</p>
        ) : (
          <dl className="job">
            <dt>{t.jobRows.clip}</dt>
            <dd>
              {job.label}, {job.resolution}, {job.model}
            </dd>
            <dt>{t.jobRows.price}</dt>
            <dd>{dollars(job.estimateMicros)}</dd>
            <dt>{t.jobRows.cost}</dt>
            <dd>{job.costMicros === null ? t.jobRows.unknown : dollars(job.costMicros)}</dd>
            <dt>{t.jobRows.sent}</dt>
            <dd>{new Date(job.submittedAt).toLocaleString(lang)}</dd>
            {job.webhookAt && (
              <>
                <dt>{t.jobRows.hook}</dt>
                <dd>{t.after(span(job.webhookAt - job.submittedAt))}</dd>
              </>
            )}
            <dt>{t.jobRows.saved}</dt>
            <dd>{t.after(span(job.readyAt - job.submittedAt))}</dd>
          </dl>
        )}
        {!!bench?.made && (
          <>
            <h3>{t.benchTitle(bench.made)}</h3>
            <dl className="job">
              <dt>{t.bench.median}</dt>
              <dd>{span(bench.medianMs!)}</dd>
              <dt>{t.bench.p90}</dt>
              <dd>{span(bench.p90Ms!)}</dd>
              {bench.microsPerSecond !== null && (
                <>
                  <dt>{t.bench.cost}</dt>
                  <dd>{dollars(bench.microsPerSecond)}</dd>
                </>
              )}
              <dt>{t.bench.failed}</dt>
              <dd>{bench.failed}</dd>
            </dl>
          </>
        )}
      </section>
    </div>
  );
}
