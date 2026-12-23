import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { GUIDES, type Flag } from "../convex/care/guides";
import { Board } from "./Board";
import { UI, type Lang } from "./i18n";
import { errorText, Patient } from "./Patient";
import { PhoneCode } from "./PhoneCode";
import { Thread } from "./Thread";
import { art } from "./felt";

type Demo = { boardToken: string; patientToken: string; want: string };

/** Nurse and patient side by side. Every visit gets its own board. */
export function DemoPage({ lang, plan: asked, flags }: { lang: Lang; plan?: string; flags?: Flag[] }) {
  // Stitches is the plan the demo opens with; it needs no name.
  const plan = GUIDES.find((g) => g.id === asked && g.id !== "stitches")?.id;
  const want = `${lang} ${plan ?? ""} ${flags?.join("+") ?? ""}`;
  const t = UI[lang];
  const startDemo = useMutation(api.boards.startDemo);
  const [demo, setDemo] = useState<Demo | null>(null);
  const [tab, setTab] = useState<"phone" | "board">("phone");
  const [error, setError] = useState("");
  const [seen, setSeen] = useState("");
  const wanted = useRef<string | null>(null);
  const room = useRef<HTMLElement>(null);
  const live = useQuery(api.boards.get, demo ? { boardToken: demo.boardToken } : "skip");
  const news = live?.patients.map((p) => p.statuses.join()).join("|") ?? "";
  useEffect(() => {
    if (tab === "board") setSeen(news);
  }, [tab, news]);

  const me = live?.patients.find((p) => p.token === demo?.patientToken);
  const missedOnce = !!me?.missed.length;
  const tour = [
    !!me && (me.phase !== "watch" || me.topicIndex > 0 || missedOnce),
    missedOnce,
    !!me &&
      missedOnce &&
      (me.statuses.some((s) => s === "recovered" || s === "call") ||
        (me.statuses[me.topicIndex] === "reteaching" && me.phase === "ask")),
    !!live?.patients.some((p) => p.auto),
  ];

  const start = async () => {
    wanted.current = want;
    setError("");
    try {
      const d = await startDemo({ lang, plan, flags });
      if (wanted.current === want) {
        setDemo({ ...d, want });
        setTab("phone");
        setSeen("");
      }
    } catch (e) {
      wanted.current = null;
      setError(errorText(e, t));
    }
  };
  // Another language or another plan needs new clips and questions, so it starts a new patient.
  useEffect(() => {
    if (wanted.current !== want) void start();
  });

  if (!demo || demo.want !== want)
    return (
      <main className="page demo-wait">
        <h1>{UI[lang].phoneTab}</h1>
        {error ? (
          <>
            <p role="alert" className="error">
              {error}
            </p>
            <button className="primary" onClick={() => void start()}>
              {t.restart}
            </button>
          </>
        ) : (
          <p>{t.starting}</p>
        )}
      </main>
    );
  return (
    <main className="demo" ref={room}>
      <div className="walls" aria-hidden="true">
        <i style={{ backgroundImage: `url(${art("room-ward.webp")})` }} />
        <i style={{ backgroundImage: `url(${art("room-home.webp")})` }} />
      </div>
      <Thread within={room} pulse={me ? `${me.statuses.join()} ${me.missed.length}` : ""} />
      <h1 className="sr-only">Demo</h1>
      <ol className="tour" aria-label={t.tourLabel}>
        {t.tour.map((text, i) => (
          <li key={text} className={tour[i] ? "did" : i === tour.indexOf(false) ? "now" : ""}>
            {text}
          </li>
        ))}
      </ol>
      <div className="tabs">
        <button aria-pressed={tab === "phone"} onClick={() => setTab("phone")}>
          {t.phoneTab}
        </button>
        <button aria-pressed={tab === "board"} onClick={() => setTab("board")}>
          {t.boardTab}
          {tab === "phone" && news !== seen && /[a-z]/.test(news.replaceAll("pending", "")) && (
            <span className="dot">{t.boardChanged}</span>
          )}
        </button>
      </div>
      <div className={`pane pane-board ${tab === "board" ? "on" : ""}`}>
        <div className="pane-label">
          <label className="why">
            {t.cameFor}
            <select value={plan ?? "stitches"} onChange={(e) => (location.hash = `#/demo/${e.target.value}`)}>
              {GUIDES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name[lang]}
                </option>
              ))}
            </select>
          </label>
          <button className="ghost small" onClick={() => void start()}>
            {t.restart}
          </button>
        </div>
        <Board token={demo.boardToken} lang={lang} activePatient={demo.patientToken} />
      </div>
      <div className={`pane pane-phone ${tab === "phone" ? "on" : ""}`}>
        <div className="pane-label">
          <span>{t.phoneTab}</span>
          <PhoneCode key={demo.patientToken} token={demo.patientToken} t={t} />
        </div>
        <div className="phone">
          <Patient key={demo.patientToken} token={demo.patientToken} fallbackLang={lang} />
        </div>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </main>
  );
}
