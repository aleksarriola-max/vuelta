import { useEffect, useMemo, useRef, useState } from "react";
import type { Lang, Strings } from "./i18n";
import { guideOf } from "../convex/care/guides";
import { art, frameStyle, useSheet, useStill } from "./felt";
import { lipsNow, trackOf } from "./lips";
import { sentenceStarts } from "./lips/mouth";
import { HOUSE } from "./Told";
import { Tonight } from "./Tonight";
import { pose, puppet, shape, type Mouth } from "./Puppet";
import { audioPlayer, hasVoice, setVoice, voiceOf, voiceOn } from "./voice";

/** The frame that says the most, for people who asked for no motion. */
const STILL: Record<string, number> = { dry: 8, signs: 24, call: 8 };
/** The doll, close to the place this plan is about. */
const closeUp = (topicId: string) => {
  const [x, y] = guideOf(topicId.split(".")[0]).spot;
  return { "--x": x, "--y": y } as React.CSSProperties;
};
const seconds = (word: string) =>
  0.17 + word.length * 0.047 + (/[.?!]$/.test(word) ? 0.42 : /[,:;]$/.test(word) ? 0.2 : 0);

/**
 * Alma says a script. With her real voice her lips follow the sound (lips/),
 * and each caption starts with its sentence. Without it, both follow a clock.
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
  const still = useStill();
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
  const voice = hasVoice();
  // Alma's recorded line: undefined while we ask, null when the browser has to read it.
  const [line, setLine] = useState<string | null>();
  useEffect(() => {
    setLine(undefined);
    if (!sound) return;
    let live = true;
    void voiceOf(script, lang).then((url) => live && setLine(url));
    return () => {
      live = false;
    };
  }, [sound, script, lang]);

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
    if (sound && line === undefined) return;
    if (sound && line) {
      const a = audioPlayer();
      let live = true;
      const length = () => (Number.isFinite(a.duration) && a.duration > 0 ? a.duration : total);
      if (!a.src.endsWith(line)) a.src = line;
      // Once we've heard the line, each word shows when she says it and not where we guessed.
      const firsts = starts.filter((_, i) => i > 0 && /[.?!]$/.test(words[i - 1]));
      let knots: [heard: number, shown: number][] | null = null;
      const captionAt = (now: number, long: number) => {
        const heard = trackOf(line);
        if (heard?.words?.length === starts.length)
          knots ??= [...starts.map((s, i): [number, number] => [heard.words![i] / 1000, s]), [long, total]];
        if (heard && !knots) {
          const found = sentenceStarts(
            heard,
            firsts.map((s) => (s / total) * long * 1000),
          );
          knots = [[0, 0], ...firsts.map((s, i): [number, number] => [found[i] / 1000, s]), [long, total]];
        }
        if (!knots) return (now / long) * total;
        const i = Math.max(
          0,
          knots.findLastIndex(([h]) => h <= now),
        );
        const [h, s] = knots[i];
        const [h2, s2] = knots[i + 1] ?? knots[i];
        return s2 > s && h2 > h ? s + ((now - h) / (h2 - h)) * (s2 - s) : s2;
      };
      const begin = () => {
        if (live) a.currentTime = (clock.current / total) * length();
      };
      if (a.readyState >= 1) begin();
      else a.addEventListener("loadedmetadata", begin, { once: true });
      a.onended = () => {
        if (!live) return;
        clock.current = total;
        setAt(total);
        setPlaying(false);
        ended.current();
      };
      a.onerror = () => live && setLine(null);
      a.play().catch(() => live && setSound(false));
      const follow = () => {
        if (!live) return;
        if (a.readyState >= 2 && !a.ended) {
          clock.current = Math.min(total - 0.02, captionAt(a.currentTime, length()));
          setAt(clock.current);
        }
        frame = requestAnimationFrame(follow);
      };
      frame = requestAnimationFrame(follow);
      return () => {
        live = false;
        cancelAnimationFrame(frame);
        a.pause();
        a.onended = a.onerror = null;
      };
    }
    // With sound on, the voice drives the captions instead of the clock.
    if (sound && "speechSynthesis" in window) {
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
  }, [playing, sound, line, script, lang, starts, offsets, total]);

  const index = Math.max(
    0,
    starts.findLastIndex((s) => s <= at),
  );
  const word = words[index];
  const letters = word.replace(/[^\p{L}]/gu, "");
  const part = Math.min(0.999, (at - starts[index]) / (0.12 + word.length * 0.047));
  const mouth: Mouth =
    (playing && sound && line && lipsNow()) ||
    (playing && part < 0.98 && letters ? shape(letters[Math.floor(part * letters.length)]) : "rest");
  const done = at >= total;
  // "burn.call" plays the scene about calling. The other parts of a plan show the doll.
  const set = topicId in STILL ? topicId : topicId.endsWith(".call") ? "call" : null;
  // The second time, the house shows how to do it while she says it.
  const how = second ? HOUSE[topicId]?.how : undefined;
  // Captions show one sentence at a time.
  let from = index;
  while (from > 0 && !/[.?!]$/.test(words[from - 1])) from--;
  let to = index;
  while (to < words.length - 1 && !/[.?!]$/.test(words[to])) to++;

  useSheet("nurse");
  useSheet(how ? null : set);

  const toggle = () => {
    if (done) {
      clock.current = 0;
      setAt(0);
    }
    setPlaying((p) => !p || done);
  };
  return (
    <figure className="clip">
      <div className={`stage ${second ? "second" : ""} ${how ? "in-house" : ""}`}>
        {how ? (
          <Tonight now={how} only={[how]} alt="" loop={playing} />
        ) : set ? (
          <i className="set" style={frameStyle(set, still ? STILL[set] : Math.floor(at * 12) % 36, 6, 6)} />
        ) : (
          <i
            className="set doll-set"
            style={{ backgroundImage: `url(${art("doll.webp")})`, ...closeUp(topicId) }}
          >
            <svg viewBox="0 0 40 40">
              <path d="M9 9 31 31" />
              <path d="M31 9 9 31" />
            </svg>
          </i>
        )}
        <i className="puppet" style={puppet(mouth, still ? 0 : pose(at))} />
        <div className="scrub">
          <i style={{ width: `${(at / total) * 100}%` }} />
        </div>
      </div>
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
