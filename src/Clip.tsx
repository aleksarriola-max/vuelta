import { useEffect, useMemo, useState } from "react";
import type { Lang, Strings } from "./i18n";

/** Short phrases, each shown for a share of the clip that matches its length. */
function phrases(script: string) {
  const parts = script.match(/[^.?!,:]+[.?!,:]+/g)?.map((p) => p.trim()) ?? [script];
  const lines: string[] = [];
  for (const p of parts) {
    const last = lines[lines.length - 1];
    if (last && !/[.?!]$/.test(last) && last.length + p.length < 44) lines[lines.length - 1] = `${last} ${p}`;
    else lines.push(p);
  }
  const total = lines.reduce((n, l) => n + l.length, 0);
  let sum = 0;
  return lines.map((text) => ({ text, until: (sum += text.length) / total }));
}

export function Clip({ script, videoUrl, lang, t, onEnded }: { script: string; videoUrl: string | null; lang: Lang; t: Strings; onEnded: () => void }) {
  const [broken, setBroken] = useState(false);
  const [at, setAt] = useState(0);
  const lines = useMemo(() => phrases(script), [script]);
  if (!videoUrl || broken) return <Drawing script={script} lang={lang} t={t} note={broken ? t.videoFailed : t.noVideo} />;
  const line = lines.find((l) => at < l.until) ?? lines[lines.length - 1];
  return (
    <figure className="clip">
      <video
        src={videoUrl}
        controls
        autoPlay
        playsInline
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        onEnded={onEnded}
        onError={() => setBroken(true)}
      />
      <figcaption className="caption" lang={lang}>{line.text}</figcaption>
      <p className="fine">{t.aiPresenter}</p>
    </figure>
  );
}

/** Same words without a video, so a missing file never blocks a patient. */
function Drawing({ script, lang, t, note }: { script: string; lang: Lang; t: Strings; note: string }) {
  const [speaking, setSpeaking] = useState(false);
  const canSpeak = "speechSynthesis" in window;
  useEffect(() => () => { if (canSpeak) speechSynthesis.cancel(); }, [canSpeak]);
  const toggle = () => {
    speechSynthesis.cancel();
    if (speaking) return setSpeaking(false);
    const u = new SpeechSynthesisUtterance(script);
    u.lang = lang === "es" ? "es-US" : "en-US";
    u.rate = 0.95;
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };
  return (
    <figure className="clip">
      <div className={`drawing ${speaking ? "is-speaking" : ""}`}>
        <svg viewBox="0 0 240 150" aria-hidden="true">
          <path d="M52 150c4-30 28-42 68-42s64 12 68 42z" fill="#2f8a78" />
          <path d="M104 98h32v18l-16 14-16-14z" fill="#b9805c" />
          <path d="M80 62c-4-34 14-50 40-50s44 16 40 50c-2 20-4 26-8 30H88c-4-4-6-10-8-30z" fill="#2a211f" />
          <ellipse cx="120" cy="66" rx="29" ry="37" fill="#cd946e" />
          <path d="M90 56c4-20 16-26 30-26s28 6 30 26c-10-4-18-12-22-18-8 10-24 16-38 18z" fill="#2a211f" />
          <circle cx="109" cy="64" r="3" fill="#2a211f" /><circle cx="131" cy="64" r="3" fill="#2a211f" />
          <path className="mouth" d="M111 84q9 7 18 0" stroke="#7a3f2c" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        {canSpeak && <button className="ghost small" onClick={toggle}>{speaking ? t.stopReading : t.readAloud}</button>}
      </div>
      <figcaption className="caption full" lang={lang}>{script}</figcaption>
      <p className="fine">{note}</p>
    </figure>
  );
}
