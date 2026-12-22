import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { Board } from "./Board";
import { UI, type Lang } from "./i18n";
import { errorText, Patient } from "./Patient";
import { Suture } from "./Suture";

const dollars = (micros: number) => `$${(micros / 1e6).toFixed(micros < 10_000 ? 4 : 2)}`;
const span = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };

export function Home({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const t = UI[lang];
  const startDemo = useMutation(api.boards.startDemo);
  const [demo, setDemo] = useState<{ boardToken: string; patientToken: string } | null>(null);
  const [tab, setTab] = useState<"phone" | "board">("phone");
  const [seen, setSeen] = useState("");
  const live = useQuery(api.boards.get, demo ? { boardToken: demo.boardToken } : "skip");
  const news = live?.patients.map((p) => p.statuses.join()).join("|") ?? "";
  useEffect(() => { if (tab === "board") setSeen(news); }, [tab, news]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const start = async (l: Lang) => {
    setBusy(true);
    setError("");
    try { setDemo(await startDemo({ lang: l })); setTab("phone"); scrollTo({ top: 0 }); } catch (e) { setError(errorText(e, UI[l])); } finally { setBusy(false); }
  };
  const change = (l: Lang) => { if (l === lang) return; setLang(l); if (demo) void start(l); };

  return (
    <>
      <header className="top">
        <a className="brand" href="#/" onClick={() => setDemo(null)}>Vuelta</a>
        <div className="top-actions">
          {demo && <button className="ghost small" disabled={busy} onClick={() => void start(lang)}>{t.restart}</button>}
          <div className="langs" role="group" aria-label="Language / Idioma">
            <button aria-pressed={lang === "en"} onClick={() => change("en")}>English</button>
            <button aria-pressed={lang === "es"} onClick={() => change("es")}>Español</button>
          </div>
        </div>
      </header>

      {demo ? (
        <main className="demo">
          <h1 className="sr-only">{t.heroTitle}</h1>
          <div className="tabs">
            <button aria-pressed={tab === "phone"} onClick={() => setTab("phone")}>{t.phoneTab}</button>
            <button aria-pressed={tab === "board"} onClick={() => setTab("board")}>{t.boardTab}{tab === "phone" && news !== seen && /[a-z]/.test(news.replaceAll("pending", "")) && <span className="dot">{t.boardChanged}</span>}</button>
          </div>
          <div className={`pane pane-board ${tab === "board" ? "on" : ""}`}>
            <p className="pane-label">{t.boardTab}</p>
            <Board token={demo.boardToken} lang={lang} activePatient={demo.patientToken} />
          </div>
          <div className={`pane pane-phone ${tab === "phone" ? "on" : ""}`}>
            <p className="pane-label">{t.phoneTab}</p>
            <div className="phone"><Patient key={demo.patientToken} token={demo.patientToken} fallbackLang={lang} /></div>
          </div>
        </main>
      ) : (
        <main>
          <section className="hero">
            <h1>{t.heroTitle}</h1>
            <p className="lead">{t.heroBody}</p>
            <div className="cta">
              <button className="primary big" disabled={busy} onClick={() => void start(lang)}>{busy ? t.starting : t.start}</button>
              <p>{t.startHint}</p>
            </div>
            {error && <p role="alert" className="error">{error}</p>}
            <Suture statuses={["understood", "recovered", "reteaching"]} label="" />
          </section>
          <Evidence lang={lang} />
        </main>
      )}
      <footer className="site-foot">{t.disclaimer}</footer>
    </>
  );
}

function Evidence({ lang }: { lang: Lang }) {
  const t = UI[lang];
  const test = useQuery(api.results.publicTest, {});
  const job = useQuery(api.results.publicJob, {});
  const pct = (n: number) => `${Math.round((n / test!.topics) * 100)}%`;
  return (
    <div className="evidence">
      <section>
        <h2>{t.whyTitle}</h2>
        {t.why.map((w) => <p key={w.url}>{w.text} <a href={w.url} target="_blank" rel="noreferrer">{w.link}</a></p>)}
      </section>
      <section>
        <h2>{t.testTitle}</h2>
        {!test ? <p>{t.loading}</p> : test.people === 0 ? <p>{t.testNone}</p> : (
          <>
            <p>{t.testSome(test.people)}</p>
            <dl className="figures">
              <div><dd>{pct(test.first)}</dd><dt>{t.testFirst}</dt></div>
              <div><dd>{pct(test.after)}</dd><dt>{t.testAfter}</dt></div>
            </dl>
            <p className="fine">{t.testNote}</p>
          </>
        )}
      </section>
      <section>
        <h2>{t.jobTitle}</h2>
        {job === undefined ? <p>{t.loading}</p> : !job ? <p>{t.jobNone}</p> : (
          <dl className="job">
            <dt>{t.jobRows.clip}</dt><dd>{job.label}, {job.resolution}, {job.model}</dd>
            <dt>{t.jobRows.price}</dt><dd>{dollars(job.estimateMicros)}</dd>
            <dt>{t.jobRows.cost}</dt><dd>{job.costMicros === null ? t.jobRows.unknown : dollars(job.costMicros)}</dd>
            <dt>{t.jobRows.sent}</dt><dd>{new Date(job.submittedAt).toLocaleString(lang)}</dd>
            {job.webhookAt && <><dt>{t.jobRows.hook}</dt><dd>{t.after(span(job.webhookAt - job.submittedAt))}</dd></>}
            <dt>{t.jobRows.saved}</dt><dd>{t.after(span(job.readyAt - job.submittedAt))}</dd>
          </dl>
        )}
      </section>
    </div>
  );
}
