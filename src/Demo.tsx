import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { GUIDES, type Flag } from "../convex/care/guides";
import { Board } from "./Board";
import { Family } from "./Family";
import { UI, type Lang } from "./i18n";
import { errorText } from "./errorText";
import { Patient } from "./Patient";
import { PhoneCode } from "./PhoneCode";
import { boardChanged, forgetTrips } from "./crossing";
import { JudgeCard } from "./Judge";
import { Thread } from "./Thread";
import { THREAD } from "./threadText";
import { art, askFor } from "./felt";

type Demo = { boardToken: string; patientToken: string; want: string };
/** The demo goes on when they come back from the shift or the doctor's page. */
let last: Demo | null = null;

/** Nurse and patient side by side. Every visit gets its own board. */
export function DemoPage({
  lang,
  plan: asked,
  flags,
  judge = false,
}: {
  lang: Lang;
  plan?: string;
  flags?: Flag[];
  /** For someone with ninety seconds: one next step at a time. */
  judge?: boolean;
}) {
  // Stitches is the plan the demo opens with; it needs no name.
  const plan = GUIDES.find((g) => g.id === asked && g.id !== "stitches")?.id;
  const want = `${lang} ${plan ?? ""} ${flags?.join("+") ?? ""}`;
  const t = UI[lang];
  const startDemo = useMutation(api.boards.startDemo);
  const [demo, setDemo] = useState<Demo | null>(last?.want === want ? last : null);
  const [helping, setHelping] = useState(false);
  const [tab, setTab] = useState<"phone" | "board">("phone");
  const [error, setError] = useState("");
  const [seen, setSeen] = useState("");
  const [slow, setSlow] = useState(false);
  const wanted = useRef<string | null>(demo?.want ?? null);
  const room = useRef<HTMLElement>(null);
  useEffect(() => askFor("room-home.webp", "dry", "nurse", "windows.webp"), []);
  const live = useQuery(api.boards.get, demo ? { boardToken: demo.boardToken } : "skip");
  const news = live?.patients.map((p) => p.statuses.join() + (p.home?.news.join() ?? "")).join("|") ?? "";
  useEffect(() => {
    if (tab === "board") setSeen(news);
  }, [tab, news]);

  const home = useQuery(api.home.get, demo ? { token: demo.patientToken } : "skip");
  const family = home?.family;
  const me = live?.patients.find((p) => p.token === demo?.patientToken);
  const missedOnce = !!me?.missed.length;
  const mine = me ? `${me.statuses.join()} ${me.missed.length}` : "";
  useEffect(() => {
    boardChanged();
  }, [mine]);
  const tour = [
    !!me && (me.phase !== "watch" || me.topicIndex > 0 || missedOnce),
    missedOnce,
    !!me &&
      missedOnce &&
      (me.statuses.some((s) => s === "recovered" || s === "call") ||
        (me.statuses[me.topicIndex] === "reteaching" && me.phase === "ask")),
    !!live?.patients.some((p) => p.auto),
    !!live?.patients.some((p) => p.home?.skipped),
  ];

  const start = async () => {
    wanted.current = want;
    setError("");
    try {
      const d = await startDemo({ lang, plan, flags, after: last?.boardToken });
      if (wanted.current === want) {
        last = { ...d, want };
        setDemo(last);
        setHelping(false);
        forgetTrips();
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
    if (wanted.current !== want || (live === null && last === demo)) void start();
  });

  const waiting = !demo || demo.want !== want;
  useEffect(() => {
    if (!waiting) return setSlow(false);
    const id = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(id);
  }, [waiting]);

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
          <p role="status">{slow ? t.slow : t.starting}</p>
        )}
        {(slow || error) && (
          <video src="/vuelta-film.mp4?v=4" poster="/film.jpg?v=4" controls playsInline preload="none" />
        )}
      </main>
    );
  return (
    <main className={`demo ${judge ? "judged" : ""}`} ref={room}>
      <div className="walls" aria-hidden="true">
        <i style={{ backgroundImage: `url(${art("room-ward.webp")})` }} />
        <i style={{ backgroundImage: `url(${art("room-home.webp")})` }} />
      </div>
      <Thread
        within={room}
        pulse={
          me
            ? `${me.statuses.join()} ${me.missed.length} ${me.home?.feels} ${me.home?.check} ${me.home?.news}`
            : ""
        }
      />
      <h1 className="sr-only">Demo</h1>
      {judge ? (
        <JudgeCard
          lang={lang}
          did={tour.with(2, !!me?.statuses.some((s) => s === "recovered" || s === "call"))}
          patients={live?.patients.length ?? 1}
          toBoard={
            tab === "phone"
              ? () => {
                  setTab("board");
                  scrollTo(0, 0);
                }
              : undefined
          }
        />
      ) : (
        <ol className="tour" aria-label={t.tourLabel}>
          {t.tour.map((text, i) => (
            <li key={text} className={tour[i] ? "did" : i === tour.indexOf(false) ? "now" : ""}>
              {text}
            </li>
          ))}
        </ol>
      )}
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
        {family && (
          <div className="phone-who" role="group" aria-label={t.phoneTab}>
            <button aria-pressed={!helping} onClick={() => setHelping(false)}>
              {THREAD[lang].who[0]}
            </button>
            <button aria-pressed={helping} onClick={() => setHelping(true)}>
              {THREAD[lang].who[1]}
            </button>
          </div>
        )}
        <div className="phone">
          {family && helping ? (
            <Family key={family} token={family} fallbackLang={lang} />
          ) : (
            <Patient key={demo.patientToken} token={demo.patientToken} fallbackLang={lang} />
          )}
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
