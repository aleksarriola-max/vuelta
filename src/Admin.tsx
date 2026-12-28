import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { NurseVoice } from "./NurseVoice";
import { TOPIC_NAMES } from "../convex/crew/sheet";

const usd = (m: number) => `$${(m / 1e6).toFixed(3)}`;
const read = () => {
  try {
    return sessionStorage.getItem("adminKey") ?? "";
  } catch {
    return "";
  }
};
type Resolution = "540p" | "720p";

/** Team only. Every call is checked on the server against ADMIN_KEY. */
export default function Admin() {
  const [key, setKey] = useState(read);
  const [draft, setDraft] = useState("");
  const [wrong, setWrong] = useState(false);
  const inspect = useAction(api.admin.inspect);
  if (key)
    return (
      <Panel
        adminKey={key}
        leave={() => {
          try {
            sessionStorage.removeItem("adminKey");
          } catch {
            /* nothing to clear */
          }
          setKey("");
        }}
      />
    );
  return (
    <main className="solo">
      <form
        className="patient"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await inspect({ adminKey: draft });
          } catch (err) {
            if (["WRONG_ADMIN_KEY", "ADMIN_KEY_NOT_SET"].includes((err as any)?.data?.code))
              return setWrong(true);
          }
          try {
            sessionStorage.setItem("adminKey", draft);
          } catch {
            /* stays in memory */
          }
          setKey(draft);
        }}
      >
        <h1>Studio</h1>
        <label>
          Admin key
          <input
            type="password"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <button className="primary" disabled={!draft}>
          Open
        </button>
        {wrong && (
          <p role="alert" className="error">
            That key doesn't match ADMIN_KEY in this Convex deployment.
          </p>
        )}
      </form>
    </main>
  );
}

function Panel({ adminKey, leave }: { adminKey: string; leave: () => void }) {
  const o = useQuery(api.admin.overview, { adminKey });
  const inspect = useAction(api.admin.inspect);
  const makeClip = useAction(api.admin.makeClip);
  const makePortrait = useAction(api.admin.makePortrait);
  const chooseAlma = useAction(api.admin.useAlma);
  const resend = useAction(api.admin.resend);
  const discard = useMutation(api.admin.discard);
  const approve = useMutation(api.admin.approve);
  const retire = useMutation(api.admin.retire);
  const setVoices = useMutation(api.admin.setVoices);
  const createTest = useMutation(api.boards.createTest);
  const [info, setInfo] = useState<Awaited<ReturnType<typeof inspect>> | null>(null);
  const [voices, setV] = useState({ voiceEn: "", voiceEs: "" });
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  useEffect(() => {
    if (o) setV({ voiceEn: o.voiceEn, voiceEs: o.voiceEs });
  }, [o?.voiceEn, o?.voiceEs]);
  if (!o) return <p className="notice">Loading…</p>;

  const attempt = async (label: string, work: () => Promise<unknown>) => {
    setBusy(true);
    setSay(`${label}…`);
    try {
      const r = (await work()) as { outcome?: string; error?: string } | null | undefined;
      const words: Record<string, string> = {
        created: "sent to Hedra",
        exists: "already made or under way, nothing new was bought",
        over_limit: "stopped: this would pass the $8 limit",
        refused: `not sent. ${r?.error ?? ""}`,
      };
      setSay(`${label}: ${r?.outcome ? words[r.outcome] : "done"}`);
    } catch (e) {
      setSay(`${label}: ${(e as any)?.data?.code ?? (e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };
  const all = (lang: "en" | "es", resolution: Resolution) =>
    attempt(`${lang.toUpperCase()} at ${resolution}`, async () => {
      const field = resolution === "540p" ? "video540" : "video720";
      for (const s of o.slots.filter((x) => !x.showcase && x.lang === lang && x[field]?.state !== "ready")) {
        const r = await makeClip({ adminKey, topicId: s.topicId, variant: s.variant, lang, resolution });
        if (r.outcome === "refused" || r.outcome === "over_limit") return r;
      }
      return { outcome: "created" };
    });

  return (
    <main className="admin">
      <header className="board-head">
        <h1>Studio</h1>
        <button className="ghost small" onClick={leave}>
          Lock
        </button>
      </header>
      {!o.generationOn && (
        <p className="error">Generation is off here. Set HEDRA_GENERATION to “on” in production only.</p>
      )}
      <p className="money">
        <b>{usd(o.spentMicros)}</b> spent, <b>{usd(o.reservedMicros)}</b> set aside, limit{" "}
        {usd(o.limitMicros)}
      </p>
      <meter min={0} max={o.limitMicros} value={o.spentMicros + o.reservedMicros} />
      <p role="status" className="note">
        {say}
      </p>

      <section>
        <h2>1. Check prices (free)</h2>
        <button
          className="ghost"
          disabled={busy}
          onClick={() => void attempt("Prices", async () => setInfo(await inspect({ adminKey })))}
        >
          Get prices and voices
        </button>
        {info && (
          <dl className="job">
            <dt>Wallet</dt>
            <dd>{info.balance}</dd>
            <dt>All 12 voice lines</dt>
            <dd>{info.voiceMicros === null ? info.voiceError : usd(info.voiceMicros)}</dd>
            <dt>All 12 videos, about {info.seconds} s</dt>
            <dd>
              {usd(info.video540Micros)} at 540p, {usd(info.video720Micros)} at 720p (published rate,
              estimated length)
            </dd>
          </dl>
        )}
      </section>

      <section>
        <h2>2. Presenter and voices</h2>
        {o.portraitUrl && <img className="portrait" src={o.portraitUrl} alt="Fictional presenter" />}
        <button
          className="ghost"
          disabled={busy}
          onClick={() => {
            if (o.portraitUrl && !confirm("Use Alma from now on? Clips already made keep the old face."))
              return;
            void attempt("Alma", async () => {
              await chooseAlma({ adminKey });
            });
          }}
        >
          Use Alma, our own character (free)
        </button>
        <button
          className="ghost"
          disabled={busy}
          onClick={() => {
            if (
              o.portraitUrl &&
              !confirm(
                "Make a new presenter? It costs money again, and clips already made keep the old face.",
              )
            )
              return;
            void attempt("Portrait", async () => {
              if (o.portraitUrl) await retire({ adminKey, what: "portrait" });
              return await makePortrait({ adminKey });
            });
          }}
        >
          Generate a realistic presenter instead (costs money)
        </button>
        <NurseVoice adminKey={adminKey} nurse={o.nurse} attempt={attempt} busy={busy} />
        {(["voiceEn", "voiceEs"] as const).map((f) => (
          <label key={f}>
            {f === "voiceEn" ? "English voice" : "Spanish voice"}
            {info ? (
              <select value={voices[f]} onChange={(e) => setV({ ...voices, [f]: e.target.value })}>
                <option value="">Choose…</option>
                {info.voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.labels})
                  </option>
                ))}
              </select>
            ) : (
              <input value={voices[f]} readOnly placeholder="Get prices and voices first" />
            )}
            {info?.voices.find((v) => v.id === voices[f])?.previewUrl && (
              <audio controls src={info.voices.find((v) => v.id === voices[f])!.previewUrl!} />
            )}
          </label>
        ))}
        <button
          className="ghost"
          disabled={busy || !voices.voiceEn || !voices.voiceEs}
          onClick={() => void attempt("Voices", () => setVoices({ adminKey, ...voices }))}
        >
          Save voices
        </button>
      </section>

      <section>
        <h2>3. Clips</h2>
        <p>
          Read every script before generating. Start with one clip. Patients only see a clip after you watch
          it and press “Show to patients”.
        </p>
        <div className="row-actions">
          {(["en", "es"] as const).flatMap((l) =>
            (["540p", "720p"] as const).map((r) => (
              <button key={l + r} className="ghost small" disabled={busy} onClick={() => void all(l, r)}>
                All {l.toUpperCase()} at {r}
              </button>
            )),
          )}
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Clip</th>
                <th>Script</th>
                <th>Voice</th>
                <th>540p</th>
                <th>720p</th>
              </tr>
            </thead>
            <tbody>
              {o.slots.map((s) => (
                <tr key={s.topicId + s.variant + s.lang}>
                  <td>
                    {s.topic}
                    <br />
                    {s.variant === "main" ? "first" : "second"}, {s.lang}
                  </td>
                  <td>{s.script}</td>
                  <td>{s.audio ?? "none"}</td>
                  {(["540p", "720p"] as const).map((r) => {
                    const v = r === "540p" ? s.video540 : s.video720;
                    const make = () =>
                      makeClip({
                        adminKey,
                        topicId: s.topicId,
                        variant: s.variant,
                        lang: s.lang,
                        resolution: r,
                      });
                    const redo = (what: "video" | "voice") => {
                      if (!confirm(`Make this ${what} again? It costs money again.`)) return;
                      void attempt(`Remake ${s.topic}`, async () => {
                        await retire({ adminKey, what, id: v!.id });
                        return await make();
                      });
                    };
                    if (s.showcase && r === "540p" && !v) return <td key={r}>—</td>;
                    if (v?.state === "ready")
                      return (
                        <td key={r}>
                          <div className="thumb">
                            {v.url && <video src={v.url} controls preload="metadata" />}
                            <button
                              className={v.approved ? "ghost small" : "primary small"}
                              disabled={busy}
                              onClick={() =>
                                void attempt(v.approved ? "Hidden from patients" : "Shown to patients", () =>
                                  approve({ adminKey, id: v.id, approved: !v.approved }),
                                )
                              }
                            >
                              {v.approved ? "Hide from patients" : "Show to patients"}
                            </button>
                            <button className="ghost small" disabled={busy} onClick={() => redo("video")}>
                              Remake video
                            </button>
                            <button className="ghost small" disabled={busy} onClick={() => redo("voice")}>
                              Remake voice too
                            </button>
                          </div>
                        </td>
                      );
                    return (
                      <td key={r}>
                        {v && v.state !== "failed" ? (
                          v.state
                        ) : (
                          <button
                            className="ghost small"
                            disabled={busy}
                            onClick={() => void attempt(`${s.topic} ${r}`, make)}
                          >
                            {v ? "Try again" : "Make"}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModelCrew adminKey={adminKey} attempt={attempt} busy={busy} />

      <section>
        <h2>Jobs</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Job</th>
                <th>State</th>
                <th>Quoted</th>
                <th>Final</th>
                <th>Timing</th>
              </tr>
            </thead>
            <tbody>
              {o.jobs.map((j) => (
                <tr key={j.id}>
                  <td>
                    {j.label} {j.resolution}
                  </td>
                  <td>
                    {j.state}
                    {j.retired && ", replaced"}
                    {j.error && (
                      <>
                        <br />
                        <small>{j.error}</small>
                      </>
                    )}
                    {j.state === "uncertain" && (
                      <div className="row-actions">
                        <button
                          className="ghost small"
                          disabled={busy}
                          onClick={() => void attempt("Resend", () => resend({ adminKey, id: j.id }))}
                        >
                          Resend safely
                        </button>
                        <button
                          className="ghost small"
                          disabled={busy}
                          onClick={() =>
                            void attempt("Discard", () => discard({ adminKey, id: j.id, wasCharged: true }))
                          }
                        >
                          Discard, count as spent
                        </button>
                        <button
                          className="ghost small"
                          disabled={busy}
                          onClick={() =>
                            void attempt("Discard", () => discard({ adminKey, id: j.id, wasCharged: false }))
                          }
                        >
                          Discard, not charged
                        </button>
                      </div>
                    )}
                  </td>
                  <td>{usd(j.estimateMicros)}</td>
                  <td>
                    {j.costMicros === null
                      ? ""
                      : `${usd(j.costMicros)}${j.costSource === "estimate" ? " (quote)" : ""}`}
                  </td>
                  <td>
                    {j.readyAt && j.submittedAt
                      ? `${Math.round((j.readyAt - j.submittedAt) / 1000)} s`
                      : j.state === "running" && j.etaAt
                        ? `Expected ${new Date(j.etaAt).toLocaleTimeString()}`
                        : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Test with real people</h2>
        <button
          className="ghost"
          disabled={busy}
          onClick={() =>
            void attempt("Test link", async () =>
              setLink(`${location.origin}${location.pathname}#/test/${await createTest({ adminKey })}`),
            )
          }
        >
          Create a test link
        </button>
        {link && (
          <p>
            <a href={link}>{link}</a>
          </p>
        )}
      </section>
    </main>
  );
}

/** The crew with a real model through Hedra. Approved runs appear on the public Crew page. */
function ModelCrew({
  adminKey,
  attempt,
  busy,
}: {
  adminKey: string;
  attempt: (label: string, work: () => Promise<unknown>) => Promise<void>;
  busy: boolean;
}) {
  const startModel = useMutation(api.crew.run.startModel);
  const decide = useMutation(api.crew.run.decide);
  const [topicId, setTopic] = useState("call");
  const [lang, setLang] = useState<"en" | "es">("en");
  const [token, setToken] = useState("");
  const run = useQuery(api.crew.run.get, token ? { token } : "skip");
  return (
    <section>
      <h2>4. Run the crew with a model</h2>
      <p>
        Uses a text model through the same Hedra wallet, inside the $8 limit. Approved runs become public,
        with every stopped draft. They don't change the clips.
      </p>
      <div className="controls">
        <label>
          Clip
          <select value={topicId} onChange={(e) => setTopic(e.target.value)}>
            {TOPIC_NAMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name.en}
              </option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select value={lang} onChange={(e) => setLang(e.target.value as "en" | "es")}>
            <option value="en">English</option>
            <option value="es">Spanish</option>
          </select>
        </label>
        <button
          className="ghost"
          disabled={busy || run?.state === "working"}
          onClick={() =>
            void attempt("Crew", async () =>
              setToken(await startModel({ adminKey, topicId, variant: "main", lang })),
            )
          }
        >
          Run the crew
        </button>
      </div>
      {run && (
        <ol className="trail">
          {run.steps.map((s, i) => (
            <li key={i} className={`is-${s.result}`}>
              <b>{s.agent}</b>
              <div>
                <p>{s.note}</p>
                {s.draft && <blockquote>{s.draft}</blockquote>}
                {s.findings?.map((f, j) => (
                  <p key={j}>
                    <mark>{f.quote}</mark> {f.why}
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
      {run?.state === "waiting" && (
        <div className="row-actions">
          <button
            className="primary"
            onClick={() => void attempt("Crew", () => decide({ adminKey, token, approve: true }))}
          >
            Approve and publish
          </button>
          <button
            className="ghost"
            onClick={() => void attempt("Crew", () => decide({ adminKey, token, approve: false }))}
          >
            Reject
          </button>
        </div>
      )}
    </section>
  );
}
