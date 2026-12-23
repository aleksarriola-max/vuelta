import { useCallback, useEffect, useRef, useState } from "react";
import { canStream, NoMicrophone, openEar, type Ear } from "./ear";
import type { Lang } from "./i18n";
import { cloudPass, hush } from "./voice";

/** The parts of the browser's speech recognition that we use. Types aren't in every TypeScript DOM library. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type RecognitionClass = {
  new (): Recognition;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
};
const Speech: RecognitionClass | undefined =
  typeof window === "undefined"
    ? undefined
    : ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition);

export type ListenState = "idle" | "listening" | "quiet" | "denied" | "offline";
const PAUSE_MS = 4500; // people stop to think in the middle of an answer
const QUIET_MS = 9000;
const LIMIT_MS = 60_000;
const TAG: Record<Lang, string> = { en: "en-US", es: "es-US" };

/**
 * Two ears. AssemblyAI's when the server offers it: it follows a mix of
 * languages, sets the room's noise aside and works in any modern browser.
 * Otherwise the browser's own.
 *
 * Listens until the patient is done, not until the browser gets bored.
 * Browsers end a session after a short silence, so we start another one and
 * keep what we have. Every guess the browser offers is kept, because the
 * second guess is sometimes the right one.
 */
export function useListener(lang: Lang, onDone: (options: string[]) => void, token?: string) {
  const [state, setState] = useState<ListenState>("idle");
  const [live, setLive] = useState("");
  const [onDevice, setOnDevice] = useState(false);
  const [cloud, setCloud] = useState(false);
  /** Put it on an element and its --level follows the voice, from 0 to 1. */
  const meter = useRef<HTMLDivElement>(null);
  const stopRef = useRef<(keep: boolean) => void>(() => {});
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => () => stopRef.current(false), [lang]);

  const start = useCallback(async () => {
    hush(); // never listen to our own voice
    stopRef.current(false);
    const pass = cloudPass();
    if (pass && canStream()) {
      setLive("");
      setState("listening");
      let ear: Ear | null = null;
      let text = "";
      let wanted = true;
      let last = Date.now();
      const began = last;
      const finish = async (keep: boolean) => {
        if (!wanted) return;
        wanted = false;
        clearInterval(timer);
        setLive("");
        if (!keep) {
          ear?.cancel();
          setState((s) => (s === "listening" || s === "quiet" ? "idle" : s));
          return;
        }
        const words = (await ear?.stop()) ?? text;
        setState(words.trim() ? "idle" : "quiet");
        if (words.trim()) done.current([words.trim()]);
      };
      stopRef.current = (keep) => void finish(keep);
      const timer = setInterval(() => {
        const now = Date.now();
        if (now - began > LIMIT_MS || (text && now - last > PAUSE_MS)) void finish(true);
        else if (!text && now - last > QUIET_MS) setState("quiet");
      }, 250);
      try {
        ear = await openEar(() => pass({ token }).catch(() => null), {
          text: (words) => {
            if (!wanted || words === text) return;
            text = words;
            last = Date.now();
            setState("listening");
            setLive(words);
          },
          lost: () => void finish(true),
          level: (loud) => meter.current?.style.setProperty("--level", loud.toFixed(2)),
        });
        if (ear) {
          setCloud(true);
          if (!wanted) ear.cancel();
          return;
        }
      } catch (e) {
        void finish(false);
        if (e instanceof NoMicrophone) return setState("denied");
      }
      if (!wanted) return;
      wanted = false;
      clearInterval(timer);
      if (!Speech) return setState("offline");
    }
    if (!Speech) return;
    // Keep the voice on this device when the browser already can. Asked only after the
    // patient presses the button: some automated browsers crash on this question.
    let local = false;
    try {
      if (Speech.available && "processLocally" in Speech.prototype)
        local = (await Speech.available({ langs: [TAG[lang]], processLocally: true })) === "available";
    } catch {
      // Older browser: the online service is used.
    }
    setOnDevice(local);
    const kept: string[][] = []; // one list of guesses for each finished phrase
    let interim = "";
    let wanted = true;
    let current: Recognition | null = null;
    let last = Date.now();
    const began = last;

    const finish = (keep: boolean) => {
      if (!wanted) return;
      wanted = false;
      clearInterval(timer);
      try {
        current?.abort();
      } catch {
        /* already stopped */
      }
      setLive("");
      const phrases = interim.trim() ? [...kept, [interim.trim()]] : kept;
      if (!keep) {
        setState((s) => (s === "listening" || s === "quiet" ? "idle" : s));
        return;
      }
      if (!phrases.length) {
        setState("quiet");
        return;
      }
      setState("idle");
      const first = phrases.map((p) => p[0]).join(", ");
      const others = phrases.flatMap((p, i) =>
        p.slice(1).map((alt) => phrases.map((q, j) => (i === j ? alt : q[0])).join(", ")),
      );
      done.current([...new Set([first, ...others])].slice(0, 8));
    };
    stopRef.current = finish;

    const open = () => {
      const r = new Speech();
      current = r;
      r.lang = TAG[lang];
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 5;
      if (local) r.processLocally = true;
      const base = kept.length;
      r.onresult = (e) => {
        last = Date.now();
        setState("listening");
        interim = "";
        kept.length = base;
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i];
          const guesses = Array.from({ length: res.length }, (_, k) =>
            String(res[k].transcript).trim(),
          ).filter(Boolean);
          if (!res.isFinal) {
            interim += ` ${guesses[0] ?? ""}`;
            continue;
          }
          const before = kept.at(-1);
          // Some phones repeat the whole sentence so far in each result.
          if (before && kept.length > base && guesses[0]?.toLowerCase().startsWith(before[0].toLowerCase()))
            kept.pop();
          if (guesses.length) kept.push(guesses);
        }
        setLive([...kept.map((p) => p[0]), interim.trim()].filter(Boolean).join(" "));
      };
      r.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          finish(false);
          setState("denied");
        } else if (e.error === "network" || e.error === "language-not-supported") {
          finish(false);
          setState("offline");
        }
      };
      r.onend = () => {
        if (interim.trim()) {
          kept.push([interim.trim()]);
          interim = "";
        }
        if (wanted) setTimeout(() => wanted && open(), 120);
      };
      try {
        r.start();
      } catch {
        finish(false);
        setState("offline");
      }
    };
    const timer = setInterval(() => {
      const now = Date.now();
      const some = kept.length > 0 || interim.trim() !== "";
      if (now - began > LIMIT_MS || (some && now - last > PAUSE_MS)) finish(true);
      else if (!some && now - last > QUIET_MS) setState("quiet");
    }, 250);
    setLive("");
    setState("listening");
    open();
  }, [lang, token]);

  return {
    supported: !!Speech || (!!cloudPass() && canStream()),
    cloud: cloud || (!!cloudPass() && canStream()),
    state,
    live,
    onDevice,
    meter,
    start,
    finish: () => stopRef.current(true),
    cancel: () => stopRef.current(false),
  };
}
