import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import type { Variant } from "../convex/content";
import { checkDraft, GUARDS, seal } from "../convex/crew/guards";
import { SHEET, SOURCES, TOPIC_LINES, TOPIC_NAMES as TOPICS } from "../convex/crew/sheet";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";

type Fault = "" | "number" | "medicine" | "softer";
const AGENTS = ["reader", "writer", "verifier", "examiner", "skeptic", "person", "director"] as const;

export function CrewPage({ lang }: { lang: Lang }) {
  const t = SITE[lang].crew;
  const [topicId, setTopic] = useState("call");
  const [fault, setFault] = useState<Fault>("softer");
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState("");
  const start = useMutation(api.crew.run.start);
  const decide = useMutation(api.crew.run.decide);
  const run = useQuery(api.crew.run.get, token ? { token } : "skip");
  const modelRuns = useQuery(api.crew.run.modelRuns, {});
  const act = async (work: () => Promise<unknown>) => { setError(""); try { await work(); } catch { setError(t.error); } };
  const steps = run?.steps ?? [];
  const working = run?.state === "working";
  const stopped = steps.some((s) => s.result === "blocked" && s.agent !== "person");
  const latest = (agent: string) => [...steps].reverse().find((s) => s.agent === agent);

  return (
    <main className="page">
      <header className="page-head"><h1>{t.title}</h1><p className="lead">{t.intro}</p></header>

      <section className="console" aria-label={t.runLabel}>
        <form className="controls" onSubmit={(e) => { e.preventDefault(); void act(async () => setToken(await start({ topicId, variant: "main", lang, ...(fault ? { fault } : {}) }))); }}>
          <label>{t.topic}<select value={topicId} onChange={(e) => setTopic(e.target.value)}>{TOPICS.map((x) => <option key={x.id} value={x.id}>{x.name[lang]}</option>)}</select></label>
          <label>{t.plant}<select value={fault} onChange={(e) => setFault(e.target.value as Fault)}>{(Object.keys(t.faults) as Fault[]).map((f) => <option key={f} value={f}>{t.faults[f]}</option>)}</select></label>
          <button className="primary" disabled={working}>{working ? t.running : token ? t.runAgain : t.run}</button>
        </form>
        {error && <p role="alert" className="error">{error}</p>}

        <ol className="lanes">
          {AGENTS.map((a) => {
            const s = latest(a);
            const active = working && run?.next === a;
            return (
              <li key={a} className={active ? "active" : s ? `is-${s.result}` : ""}>
                <b>{t.agents[a].name}</b><span>{t.agents[a].kind}</span><p>{t.agents[a].job}</p>
              </li>
            );
          })}
        </ol>

        {run ? (
          <ol className="trail" aria-live="polite">
            {steps.map((s, i) => (
              <li key={i} className={`is-${s.result}`}>
                <b>{t.agents[s.agent as (typeof AGENTS)[number]].name}</b>
                <div>
                  <p>{lang === "es" ? t.notes(s.note) : s.note}</p>
                  {s.draft && <blockquote lang={run.lang}>{s.draft}</blockquote>}
                  {s.findings?.map((f, j) => <p key={j} className="finding"><mark>{f.quote}</mark> {lang === "es" ? t.whys(f.why) : f.why}</p>)}
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="empty">{t.empty}</p>}

        {run?.state === "waiting" && (
          <div className="decision">
            <p><b>{t.yourTurn}</b> {stopped ? t.yourTurnFixed : t.yourTurnClean}</p>
            <blockquote lang={run.lang}>{run.draft}</blockquote>
            <div className="row-actions">
              <button className="primary" onClick={() => void act(() => decide({ token: run.token, approve: true }))}>{t.approve}</button>
              <button className="ghost" onClick={() => void act(() => decide({ token: run.token, approve: false }))}>{t.reject}</button>
            </div>
          </div>
        )}
        {run?.state === "approved" && run.seal && <SealTest key={run.token} run={{ ...run, seal: run.seal }} lang={lang} />}
        <p className="fine">{t.honest}</p>
      </section>

      <section className="split">
        <div>
          <h2>{t.sheetTitle}</h2>
          <p>{t.sheetBody}</p>
        </div>
        <ol className="sheet">
          {SHEET.map((l) => (
            <li key={l.n} className={TOPIC_LINES[topicId].includes(l.n) ? "on" : ""}><b>{l.n}</b><span>{l.text[lang]} <a href={SOURCES[l.source].url} target="_blank" rel="noreferrer">{t.source}</a></span></li>
          ))}
        </ol>
      </section>

      <section>
        <h2>{t.modelTitle}</h2>
        {!modelRuns?.length ? <p>{t.modelNone}</p> : modelRuns.map((r) => (
          <details key={r.token} className="model-run">
            <summary>{TOPICS.find((x) => x.id === r.topicId)?.name[lang]}, {r.lang.toUpperCase()}, {r.model}, {t.drafts(r.tries)}, ${(r.costMicros / 1e6).toFixed(4)}</summary>
            {r.steps.map((s, i) => <div key={i} className="finding"><b>{t.agents[s.agent as (typeof AGENTS)[number]].name}:</b> {lang === "es" ? t.notes(s.note) : s.note}{s.draft && <blockquote lang={r.lang}>{s.draft}</blockquote>}</div>)}
          </details>
        ))}
      </section>
    </main>
  );
}

/** Edit the approved words and watch the seal stop matching. */
function SealTest({ run, lang }: { run: { topicId: string; variant: Variant; lang: Lang; draft: string; seal: string }; lang: Lang }) {
  const t = SITE[lang].crew;
  const [words, setWords] = useState(run.draft);
  const [now, setNow] = useState(run.seal);
  useEffect(() => { let live = true; void seal(run.topicId, run.variant, run.lang, words).then((s) => live && setNow(s)); return () => { live = false; }; }, [words, run]);
  const same = now === run.seal;
  return (
    <div className="seal-test">
      <h3>{t.sealTitle}</h3>
      <p>{t.sealBody}</p>
      <label>{t.sealWords}<textarea rows={3} value={words} onChange={(e) => setWords(e.target.value)} lang={run.lang} /></label>
      <p className={`verdict ${same ? "good" : "bad"}`} role="status">{same ? t.sealOk : t.sealBroken}</p>
      <code>{now.slice(0, 32)}…</code>
    </div>
  );
}

export function GuardrailsPage({ lang }: { lang: Lang }) {
  const t = SITE[lang].guards;
  const [topicId, setTopic] = useState("call");
  const [script, setScript] = useState(t.attacks[0].script);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setTopic(t.attacks[0].topicId); setScript(t.attacks[0].script); }, [t]);
  const v = checkDraft({ topicId, lang, variant: "main", script });
  const hit = new Set(v.findings.map((f) => f.guard));
  return (
    <main className="page">
      <header className="page-head"><h1>{t.title}</h1><p className="lead">{t.intro}</p></header>
      <section className="lab">
        <div className="lab-in">
          <div className="attacks" role="group" aria-label={t.tryLabel}>
            {t.attacks.map((a) => <button key={a.name} className="ghost small" aria-pressed={a.script === script} onClick={() => { setTopic(a.topicId); setScript(a.script); }}>{a.name}</button>)}
          </div>
          <label>{t.topic}<select value={topicId} onChange={(e) => setTopic(e.target.value)}>{TOPICS.map((x) => <option key={x.id} value={x.id}>{x.name[lang]}</option>)}</select></label>
          <label>{t.words}<textarea rows={6} value={script} maxLength={600} onChange={(e) => setScript(e.target.value)} /></label>
          <p className={`verdict ${v.ok ? "good" : "bad"}`} role="status">{v.ok ? t.pass : t.stop(v.findings.length)}</p>
          {v.findings.map((f, i) => <p key={i} className="finding"><b>{t.names[f.guard]}</b> <mark>{f.quote.length > 90 ? `${f.quote.slice(0, 90)}…` : f.quote}</mark> {lang === "es" ? SITE.es.crew.whys(f.why) : f.why}</p>)}
        </div>
        <ul className="guards">
          {GUARDS.map((g) => <li key={g.id} className={hit.has(g.id) ? "hit" : ""}><b>{t.names[g.id]}</b><span>{lang === "es" ? t.stops[g.id] : g.stops}</span></li>)}
        </ul>
      </section>
      <p className="fine">{t.note}</p>
    </main>
  );
}
