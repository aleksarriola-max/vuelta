import { useEffect, useMemo, useRef, useState } from "react";
import type { Lang, Strings } from "./i18n";
import { setVoice, voiceOn } from "./voice";

type Mouth = "rest" | "open" | "wide" | "round" | "closed";
const MOUTHS: Record<Mouth, string> = {
  rest: "M185 176q15 9 30 0q-15 5-30 0z",
  closed: "M186 178q14 3 28 0q-14 4-28 0z",
  open: "M186 174q14-3 28 0q-2 17-14 17t-14-17z",
  wide: "M182 174q18-3 36 0q-4 12-18 12t-18-12z",
  round: "M192 175q8-5 16 0q4 8-8 13q-12-5-8-13z",
};
/** Rough mouth shape for a letter. Good enough to read as speech at this size. */
const shape = (c: string): Mouth =>
  /[aáà]/i.test(c)
    ? "open"
    : /[eéiíy]/i.test(c)
      ? "wide"
      : /[oóuúw]/i.test(c)
        ? "round"
        : /[mbpfv]/i.test(c)
          ? "closed"
          : "rest";
const seconds = (word: string) =>
  0.17 + word.length * 0.047 + (/[.?!]$/.test(word) ? 0.42 : /[,:;]$/.test(word) ? 0.2 : 0);

/**
 * The stand-in for a clip whose Hedra video doesn't exist yet. It plays the
 * same words with timed captions, moves its mouth with them, and can speak
 * with the browser's own voice.
 */
export function Presenter({
  script,
  topicId,
  second,
  lang,
  t,
  note,
  onEnded,
}: {
  script: string;
  topicId: string;
  second: boolean;
  lang: Lang;
  t: Strings;
  note: string;
  onEnded: () => void;
}) {
  const words = useMemo(() => script.split(/\s+/), [script]);
  const starts = useMemo(() => {
    let at = 0;
    return words.map((w) => {
      const s = at;
      at += seconds(w);
      return s;
    });
  }, [words]);
  const total = starts[starts.length - 1] + seconds(words[words.length - 1]);
  const offsets = useMemo(() => {
    let from = 0;
    return words.map((w) => {
      const i = script.indexOf(w, from);
      from = i + w.length;
      return i;
    });
  }, [script, words]);
  const [playing, setPlaying] = useState(true);
  const [sound, setSoundState] = useState(voiceOn);
  const setSound = (next: boolean) => {
    setVoice(next);
    setSoundState(next);
  };
  const [at, setAt] = useState(0);
  const clock = useRef(0);
  const ended = useRef(onEnded);
  ended.current = onEnded;
  const voice = "speechSynthesis" in window;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      clock.current = Math.min(total, clock.current + Math.min(0.1, (now - last) / 1000));
      last = now;
      setAt(clock.current);
      if (clock.current >= total) {
        setPlaying(false);
        ended.current();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    // With sound on, the voice drives the captions instead of the clock.
    if (sound && voice) {
      const from = Math.max(
        0,
        starts.findLastIndex((s) => s <= clock.current),
      );
      const base = offsets[from];
      const u = new SpeechSynthesisUtterance(script.slice(base));
      u.lang = lang === "es" ? "es-US" : "en-US";
      u.rate = 0.96;
      const match = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
      if (match) u.voice = match;
      let live = true;
      let heard = false;
      u.onboundary = (e) => {
        if (!live) return;
        heard = true;
        const i = offsets.findLastIndex((o) => o <= base + e.charIndex);
        if (i >= 0) {
          clock.current = Math.max(clock.current, starts[i]);
        }
      };
      u.onend = () => {
        if (live) {
          clock.current = total;
          setAt(total);
          setPlaying(false);
          ended.current();
        }
      };
      u.onerror = () => {
        if (live) {
          setSound(false);
        }
      };
      const follow = (now: number) => {
        if (!live) return;
        const i = Math.max(
          0,
          starts.findLastIndex((s) => s <= clock.current),
        );
        const limit = heard ? (starts[i + 1] ?? total) - 0.02 : total - 0.05;
        clock.current = Math.min(limit, clock.current + Math.min(0.1, (now - last) / 1000));
        last = now;
        setAt(clock.current);
        frame = requestAnimationFrame(follow);
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      frame = requestAnimationFrame(follow);
      return () => {
        live = false;
        cancelAnimationFrame(frame);
        speechSynthesis.cancel();
      };
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, sound, voice, script, lang, starts, offsets, total]);

  const index = Math.max(
    0,
    starts.findLastIndex((s) => s <= at),
  );
  const word = words[index];
  const letters = word.replace(/[^\p{L}]/gu, "");
  const part = Math.min(0.999, (at - starts[index]) / (0.12 + word.length * 0.047));
  const mouth: Mouth =
    playing && part < 0.98 && letters ? shape(letters[Math.floor(part * letters.length)]) : "rest";
  const done = at >= total;
  // Captions show one sentence at a time.
  let from = index;
  while (from > 0 && !/[.?!]$/.test(words[from - 1])) from--;
  let to = index;
  while (to < words.length - 1 && !/[.?!]$/.test(words[to])) to++;

  const toggle = () => {
    if (done) {
      clock.current = 0;
      setAt(0);
    }
    setPlaying((p) => !p || done);
  };
  return (
    <figure className="clip">
      <div className={`stage ${second ? "second" : ""}`}>
        <svg viewBox="0 0 400 300" aria-hidden="true">
          <Backdrop topicId={topicId} />
          <g className="figure">
            <g className="sway">
              <path d="M82 320c6-70 48-98 118-98s112 28 118 98z" fill="#2f9a85" />
              <path d="M176 216l24 34 24-34 14 6-38 52-38-52z" fill="#23796a" />
              <path d="M180 190h40v32l-20 24-20-24z" fill="#b47a52" />
              <g className="nod">
                <path
                  d="M142 146c-14-66 14-100 60-100 48 0 74 34 58 100-3 26-6 44-14 58h-26l-40 0h-24c-8-14-12-34-14-58z"
                  fill="#251a18"
                />
                <ellipse cx="200" cy="146" rx="45" ry="56" fill="#cd946e" />
                <path
                  d="M153 138c2-34 22-52 50-52 26 0 44 18 45 52-16-6-28-18-34-28-12 16-36 26-61 28z"
                  fill="#251a18"
                />
                <ellipse cx="154" cy="150" rx="6" ry="10" fill="#c0855f" />
                <ellipse cx="246" cy="150" rx="6" ry="10" fill="#c0855f" />
                <g className="eyes">
                  <ellipse cx="183" cy="146" rx="4.4" ry="5.4" fill="#251a18" />
                  <ellipse cx="217" cy="146" rx="4.4" ry="5.4" fill="#251a18" />
                </g>
                <path
                  d="M174 133q9-5 18-1M208 132q9-4 18 1"
                  stroke="#251a18"
                  strokeWidth="3.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M200 150q-5 12 2 13"
                  stroke="#a9714d"
                  strokeWidth="2.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={MOUTHS[mouth]}
                  fill="#7b2f2a"
                  stroke="#8f4536"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        </svg>
        <div className="stage-controls">
          <button onClick={toggle} aria-label={done ? t.replay : playing ? t.pause : t.play}>
            <Icon name={done ? "again" : playing ? "pause" : "play"} />
          </button>
          {voice && (
            <button
              onClick={() => {
                if (done) {
                  clock.current = 0;
                  setAt(0);
                  setPlaying(true);
                }
                setSound(!sound);
              }}
              aria-label={sound ? t.soundOff : t.soundOn}
            >
              <Icon name={sound ? "sound" : "mute"} />
              {!sound && <span aria-hidden="true">{t.soundOn}</span>}
            </button>
          )}
        </div>
        <div className="scrub">
          <i style={{ width: `${(at / total) * 100}%` }} />
        </div>
      </div>
      <figcaption lang={lang}>
        <span className="sr-only">{script}</span>
        <span className="caption" aria-hidden="true">
          {words.slice(from, to + 1).map((w, i) => (
            <span key={from + i} className={from + i <= index ? "said" : ""}>
              {w}{" "}
            </span>
          ))}
        </span>
      </figcaption>
      <p className="fine">{note}</p>
    </figure>
  );
}

function Icon({ name }: { name: "play" | "pause" | "again" | "sound" | "mute" }) {
  const d = {
    play: <path d="M8 5l11 7-11 7z" fill="currentColor" />,
    pause: <path d="M7 5h4v14H7zM14 5h4v14h-4z" fill="currentColor" />,
    again: (
      <path
        d="M5 12a7 7 0 1 0 2.4-5.3M5 4v4h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
    sound: (
      <path
        d="M4 10v4h3l5 4V6L7 10zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
    mute: (
      <path
        d="M4 10v4h3l5 4V6L7 10zM16 10l4 4m0-4l-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  }[name];
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {d}
    </svg>
  );
}

/** What the clip is about, drawn beside the nurse. The second clip leads with it. */
function Backdrop({ topicId }: { topicId: string }) {
  return (
    <>
      <path d="M0 0h400v300H0z" fill="#d3e6de" />
      <path d="M0 214h400v86H0z" fill="#c2dad0" />
      <g className="prop">
        {topicId === "dry" && (
          <>
            <rect x="20" y="40" width="112" height="112" rx="16" fill="#fbfdfc" />
            <path d="M44 120q30-22 64-10l10 6v26H36z" fill="#e8b088" />
            <path
              d="M66 108l9 17m0-17l-9 17M84 105l9 17m0-17l-9 17"
              stroke="#3f35c8"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <g className="drops" fill="#4f9fd0">
              <path d="M58 56q-8 12 0 15 8-3 0-15zM78 50q-8 12 0 15 8-3 0-15zM98 56q-8 12 0 15 8-3 0-15z" />
            </g>
            <path
              className="strike"
              d="M42 52l70 26"
              stroke="#b3330f"
              strokeWidth="6"
              strokeLinecap="round"
              pathLength={1}
            />
            <rect x="42" y="136" width="68" height="24" rx="12" fill="#12201d" />
            <text x="76" y="153" textAnchor="middle">
              24–48 h
            </text>
          </>
        )}
        {topicId === "signs" && (
          <>
            <rect x="20" y="40" width="112" height="112" rx="16" fill="#fbfdfc" />
            <path d="M20 104q56-36 112 0v32a16 16 0 0 1-16 16H36a16 16 0 0 1-16-16z" fill="#e8b088" />
            <ellipse className="flare" cx="76" cy="112" rx="38" ry="20" fill="#dd5a3a" opacity=".55" />
            <path
              d="M44 112h64M58 103l9 18m0-18l-9 18M84 103l9 18m0-18l-9 18"
              stroke="#3f35c8"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <circle cx="76" cy="108" r="5" fill="#ecc94b" />
            <g className="heat">
              <rect x="104" y="50" width="12" height="38" rx="6" fill="#d3e6de" />
              <rect x="107" y="62" width="6" height="26" rx="3" fill="#b3330f" />
              <circle cx="110" cy="90" r="9" fill="#b3330f" />
            </g>
          </>
        )}
        {topicId === "call" && (
          <>
            <rect x="20" y="40" width="112" height="112" rx="16" fill="#fbfdfc" />
            <g className="ring">
              <rect x="54" y="56" width="44" height="80" rx="9" fill="#12201d" />
              <rect x="59" y="64" width="34" height="60" rx="4" fill="#9fe0cd" />
              <circle cx="76" cy="94" r="12" fill="#17684f" />
              <path d="M71 89q0 9 10 10l2-4-4-3-2 2q-2-2-2-3l2-2-2-4z" fill="#fff" />
            </g>
            <path
              className="waves"
              d="M44 78q-8 18 0 36M108 78q8 18 0 36M34 70q-14 26 0 52M118 70q14 26 0 52"
              stroke="#3f35c8"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
    </>
  );
}
