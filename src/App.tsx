import { useAction, useMutation, useQuery } from "convex/react";
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import type { Flag } from "../convex/care/guides";
import { browserLang, UI, type Lang } from "./i18n";
import { whenIdle } from "./felt";
import { errorText } from "./errorText";
import { Offline } from "./Safety";
import { SITE } from "./siteText";
import { TopBar } from "./TopBar";
import { connectVoice } from "./voice";

/** Each page brings its own code, so a patient's phone never loads the studio or the exams. */
const Admin = lazy(() => import("./Admin"));
const Board = lazy(() => import("./Board").then((m) => ({ default: m.Board })));
const CarePage = lazy(() => import("./Care").then((m) => ({ default: m.CarePage })));
const CrewPage = lazy(() => import("./Crew").then((m) => ({ default: m.CrewPage })));
const GuardrailsPage = lazy(() => import("./Crew").then((m) => ({ default: m.GuardrailsPage })));
const DemoPage = lazy(() => import("./Demo").then((m) => ({ default: m.DemoPage })));
const DoctorPage = lazy(() => import("./Doctor").then((m) => ({ default: m.DoctorPage })));
const Family = lazy(() => import("./Family").then((m) => ({ default: m.Family })));
const Home = lazy(() => import("./Home").then((m) => ({ default: m.Home })));
const HowPage = lazy(() => import("./How").then((m) => ({ default: m.HowPage })));
const ListeningPage = lazy(() => import("./Listening").then((m) => ({ default: m.ListeningPage })));
const Patient = lazy(() => import("./Patient").then((m) => ({ default: m.Patient })));
const ProofPage = lazy(() => import("./Proof").then((m) => ({ default: m.ProofPage })));
const ShiftPage = lazy(() => import("./Shift").then((m) => ({ default: m.ShiftPage })));

const isFlag = (f: string): f is Flag => ["diabetes", "thinner", "alone"].includes(f);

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
      <Suspense fallback={<main className="coming" aria-busy="true" />}>
        <Pages lang={lang} setLang={setLang} />
      </Suspense>
    </>
  );
}

function Pages({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [page, token, extra] = useHash();
  // Alma's own ear and voice, when the server has them. Without them the browser's are used.
  const ready = useQuery(api.voice.speech.ready, {});
  const say = useAction(api.voice.speech.say);
  const pass = useAction(api.voice.speech.pass);
  connectVoice(ready ? { say, pass } : null);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // They left the written home page before the app was ready.
  useLayoutEffect(() => {
    if (page) document.getElementById("first")?.remove();
  }, [page]);
  useEffect(() => {
    scrollTo(0, 0);
  }, [page]);
  // Someone reading the home page usually goes to one of these two next.
  useEffect(() => {
    if (page) return;
    whenIdle(() => void Promise.all([import("./Demo"), import("./Care")]).catch(() => {}));
  }, [page]);
  useEffect(() => {
    const s = SITE[lang];
    const names: Record<string, string> = {
      demo: s.nav.demo,
      judge: s.nav.demo,
      care: s.nav.care,
      proof: s.nav.proof,
      how: s.home.more,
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
  return (
    <>
      <TopBar lang={lang} page={page} setLang={setLang} />
      <Suspense fallback={<main className="coming" aria-busy="true" />}>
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
        ) : page === "how" ? (
          <HowPage lang={lang} />
        ) : page === "proof" ? (
          <ProofPage lang={lang} />
        ) : (
          <Home lang={lang} />
        )}
      </Suspense>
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
        <div className="langs seg" role="group" aria-label="Language / Idioma">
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
