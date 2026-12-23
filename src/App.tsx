import { useAction, useMutation, useQuery } from "convex/react";
import { lazy, Suspense, useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import type { Flag } from "../convex/care/guides";
import { Board } from "./Board";
import { CarePage } from "./Care";
import { CrewPage, GuardrailsPage } from "./Crew";
import { DemoPage } from "./Demo";
import { DoctorPage } from "./Doctor";
import { Family } from "./Family";
import { Home } from "./Home";
import { ListeningPage } from "./Listening";
import { browserLang, UI, type Lang } from "./i18n";
import { errorText, Patient } from "./Patient";
import { ProofPage } from "./Proof";
import { ShiftPage } from "./Shift";
import { Offline } from "./Safety";
import { SITE } from "./siteText";
import { setSound, soundOn } from "./sound";
import { connectVoice } from "./voice";

const Admin = lazy(() => import("./Admin"));

const isFlag = (f: string): f is Flag => ["diabetes", "thinner", "alone"].includes(f);

/** Pages reached from "How we know". */
const UNDER_PROOF = ["listening", "crew", "guardrails"];

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return hash.replace(/^#\/?/, "").split("/");
}

export function App() {
  const [lang, setLang] = useState<Lang>(browserLang);
  return (
    <>
      <Offline lang={lang} />
      <Pages lang={lang} setLang={setLang} />
    </>
  );
}

function Pages({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [page, token, extra] = useHash();
  const [sound, hear] = useState(soundOn);
  // Alma's own ear and voice, when the server has them. Without them the browser's are used.
  const ready = useQuery(api.voice.speech.ready, {});
  const say = useAction(api.voice.speech.say);
  const pass = useAction(api.voice.speech.pass);
  connectVoice(ready ? { say, pass } : null);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    const s = SITE[lang];
    const names: Record<string, string> = {
      demo: s.nav.demo,
      judge: s.nav.demo,
      care: s.nav.care,
      proof: s.nav.proof,
      listening: s.listen.title,
      crew: s.crew.title,
      guardrails: s.guards.title,
    };
    document.title = names[page] ? `${names[page]} | Vuelta` : `Vuelta: ${s.home.title}`;
  }, [page, lang]);
  if (page === "p" && token)
    return (
      <main className="solo">
        <Patient key={token} token={token} fallbackLang={lang} />
      </main>
    );
  if (page === "family" && token)
    return (
      <main className="solo">
        <Family key={token} token={token} fallbackLang={lang} />
      </main>
    );
  if (page === "doctor" && token)
    return (
      <main className="solo wide">
        <DoctorPage token={token} lang={lang} />
      </main>
    );
  if (page === "board" && token)
    return (
      <main className="solo wide">
        <Board token={token} lang={lang} />
      </main>
    );
  if (page === "shift" && token)
    return (
      <main className="solo wide">
        <ShiftPage token={token} lang={lang} />
      </main>
    );
  if (page === "test" && token) return <Join board={token} lang={lang} setLang={setLang} />;
  if (page === "admin")
    return (
      <Suspense fallback={<p className="notice">Loading…</p>}>
        <Admin />
      </Suspense>
    );
  const t = SITE[lang].nav;
  const links = [
    ["demo", t.demo],
    ["care", t.care],
    ["proof", t.proof],
  ] as const;
  return (
    <>
      <header className="top over-hero">
        <a className="brand" href="#/">
          Vuelta
        </a>
        <nav aria-label="Vuelta">
          {links.map(([id, name]) => (
            <a
              key={id}
              href={`#/${id}`}
              aria-current={
                page === id ? "page" : id === "proof" && UNDER_PROOF.includes(page) ? "true" : undefined
              }
            >
              {name}
            </a>
          ))}
        </nav>
        <button
          className="sound"
          aria-pressed={sound}
          aria-label={t.sound}
          title={t.sound}
          onClick={() => {
            setSound(!sound);
            hear(!sound);
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
            <path
              d={sound ? "M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" : "M16.500 9.500l5 5m0-5l-5 5"}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div className="langs" role="group" aria-label="Language / Idioma">
          <button aria-pressed={lang === "en"} aria-label="EN, English" onClick={() => setLang("en")}>
            EN
          </button>
          <button aria-pressed={lang === "es"} aria-label="ES, Español" onClick={() => setLang("es")}>
            ES
          </button>
        </div>
      </header>
      {page === "judge" ? (
        <DemoPage lang={lang} judge />
      ) : page === "demo" ? (
        <DemoPage lang={lang} plan={token} flags={extra?.split("+").filter(isFlag)} />
      ) : page === "care" ? (
        <CarePage lang={lang} plan={token} />
      ) : page === "listening" ? (
        <ListeningPage lang={lang} />
      ) : page === "crew" ? (
        <CrewPage lang={lang} />
      ) : page === "guardrails" ? (
        <GuardrailsPage lang={lang} />
      ) : page === "proof" ? (
        <ProofPage lang={lang} />
      ) : (
        <Home lang={lang} />
      )}
      <footer className="site-foot">
        <p>{UI[lang].disclaimer}</p>
      </footer>
    </>
  );
}

function Join({ board, lang, setLang }: { board: string; lang: Lang; setLang: (l: Lang) => void }) {
  const t = UI[lang];
  const join = useMutation(api.boards.joinTest);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      location.hash = `#/p/${(await join({ boardToken: board, lang })).patientToken}`;
    } catch (e) {
      setError((e as any)?.data?.code === "BOARD_NOT_FOUND" ? t.badLink : errorText(e, t));
      setBusy(false);
    }
  };
  return (
    <main className="solo">
      <div className="patient">
        <div className="langs" role="group" aria-label="Language / Idioma">
          <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>
            English
          </button>
          <button aria-pressed={lang === "es"} onClick={() => setLang("es")}>
            Español
          </button>
        </div>
        <h1>{t.joinTitle}</h1>
        <p className="lead">{t.joinBody}</p>
        <button className="primary" disabled={busy} onClick={() => void start()}>
          {t.joinStart}
        </button>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
