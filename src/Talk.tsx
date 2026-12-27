import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { FOLLOW_UPS, LINES } from "../convex/voice/lines";
import { disagree } from "../convex/voice/understand";
import { CARE_SAMPLES } from "./careSamples";
import { answerLeft, answerStayed } from "./crossing";
import { UI, type Lang } from "./i18n";
import { Library } from "./Library";
import { errorText } from "./errorText";
import { Face } from "./Puppet";
import { SAMPLES } from "./samples";
import { useListener } from "./useListener";
import { haveReady, speak } from "./voice";

export type Settled = { correct: boolean; why: string; next: "reteach" | "topic" | "done" };
/** What Alma most often says back. */
const NEXT = [LINES.readBack, LINES.which, LINES.again, FOLLOW_UPS.exactly, FOLLOW_UPS.now, FOLLOW_UPS.call];
type Props = {
  token: string;
  lang: Lang;
  step: { topicId: string; topicIndex: number; attempt: number; openPrompt: string };
  demo: boolean;
  onSending: (sending: boolean) => void;
  onSettled: (said: string, result: Settled, say: string | null) => void;
  onChoices: () => void;
};

/** The patient answers in their own words. Nothing is judged until they confirm we heard them right. */
export function Talk({ token, lang, step, demo, onSending, onSettled, onChoices }: Props) {
  const t = UI[lang].talk;
  const reply = useMutation(api.voice.talk.reply);
  const [options, setOptions] = useState<string[] | null>(null);
  const [nurse, setNurse] = useState<{ text: string; tone: "" | "alert" }>({
    text: LINES.hello[lang],
    tone: "",
  });
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const heard = useRef<HTMLDivElement>(null);
  const ear = useListener(lang, (found) => setOptions(found), token);
  const pair = options && disagree(step.topicId, step.attempt, options);
  // The nurse sees the words arrive. They count only after the patient confirms them.
  const tell = useMutation(api.voice.live.speaking);
  const now = options ? options[0] : ear.live;
  const told = useRef({ at: 0, text: "" });
  useEffect(() => {
    if (busy || now === told.current.text) return;
    const wait = now && !options ? Math.max(0, told.current.at + 350 - Date.now()) : 0;
    const id = setTimeout(() => {
      told.current = { at: Date.now(), text: now };
      tell({ token, text: now, checking: !!options }).catch(() => {});
    }, wait);
    return () => clearTimeout(id);
  }, [now, !!options, busy, token, tell]);
  const canHear = ear.supported && ear.state !== "denied" && ear.state !== "offline";

  useEffect(
    () =>
      void haveReady(
        NEXT.map((l) => l[lang]),
        lang,
      ),
    [lang],
  );
  useEffect(() => {
    if (typing) box.current?.focus();
  }, [typing]);
  useEffect(() => {
    if (options) {
      heard.current?.focus({ preventScroll: true });
      heard.current?.scrollIntoView({ block: "nearest" });
      void speak([pair ? LINES.which[lang] : LINES.readBack[lang]], lang, pair ? "" : options[0]);
    }
  }, [options]);
  useEffect(() => {
    if (ear.state === "quiet") setNurse({ text: LINES.quiet[lang], tone: "" });
  }, [ear.state, lang]);

  const send = async (text: string, spoken: boolean) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    onSending(true);
    setError("");
    answerLeft();
    try {
      const r = await reply({ token, topicIndex: step.topicIndex, attempt: step.attempt, text, spoken });
      setOptions(null);
      setDraft("");
      if (r.settled) {
        void speak([r.say, r.settled.why], lang);
        return onSettled(r.words, r.settled, r.say);
      }
      setNurse({ text: r.say!, tone: r.outcome === "urgent" || r.outcome === "distress" ? "alert" : "" });
      void speak([r.say], lang);
      if (r.choices) setFallback(true);
    } catch (e) {
      setError(errorText(e, UI[lang]));
    } finally {
      answerStayed();
      onSending(false);
      setBusy(false);
    }
  };
  const again = () => {
    setOptions(null);
    if (canHear) void ear.start();
    else setTyping(true);
  };

  const ready =
    CARE_SAMPLES[step.topicId]?.[step.attempt - 1]?.[lang] ?? SAMPLES[lang][step.topicId]?.[step.attempt - 1];
  const samples = Object.entries(ready ?? {}) as [keyof typeof t.sample, string][];
  // Why the microphone is off, until Alma has something to ask. Then her question matters more.
  const off = ear.state === "denied" ? t.denied : ear.state === "offline" ? t.offline : null;
  const line = off && nurse.text === LINES.hello[lang] ? off : nurse.text;
  if (ear.state === "listening" || (ear.state === "quiet" && ear.live)) {
    return (
      <div className="talk">
        <div className={`hearing ${ear.cloud ? "real" : ""}`} role="status" ref={ear.meter}>
          <Face mood="listen" beat={Math.ceil(ear.live.split(/\s+/).filter(Boolean).length / 3)} />
          <i />
          <i />
          <i />
          <i />
          <i />
          <span>{t.listening}</span>
        </div>
        <p className="live" aria-live="off">
          {ear.live || t.speakNow}
        </p>
        <button className="primary" onClick={ear.finish}>
          {t.finished}
        </button>
        <button className="ghost" onClick={ear.cancel}>
          {t.cancel}
        </button>
      </div>
    );
  }
  if (options) {
    return (
      <div className="talk" ref={heard} tabIndex={-1}>
        <div className="says">
          <Face mood="listen" text={pair ? LINES.which[lang] : LINES.readBack[lang]} />
          <p className="nurse-says">{pair ? LINES.which[lang] : LINES.readBack[lang]}</p>
        </div>
        {pair ? (
          pair.map((p) => (
            <button key={p} className="heard-option" disabled={busy} onClick={() => void send(p, true)}>
              “{p}”
            </button>
          ))
        ) : (
          <>
            <blockquote>“{options[0]}”</blockquote>
            <button className="primary" disabled={busy} onClick={() => void send(options[0], true)}>
              {t.yes}
            </button>
          </>
        )}
        <div className="row-actions">
          <button className="ghost small" onClick={again}>
            {t.again}
          </button>
          <button
            className="ghost small"
            onClick={() => {
              setDraft(options[0]);
              setOptions(null);
              setTyping(true);
            }}
          >
            {t.fix}
          </button>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="talk">
      <div className="says">
        <Face mood="listen" text={line} />
        <p className={`nurse-says ${nurse.tone}`} role="status">
          {line}
        </p>
      </div>
      {canHear && !typing && (
        <button className="mic" onClick={() => void ear.start()} disabled={busy}>
          <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
            <rect x="17" y="5" width="14" height="24" rx="7" fill="currentColor" />
            <path
              d="M10 23a14 14 0 0 0 28 0M24 37v7"
              stroke="currentColor"
              strokeWidth="3.6"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          {t.speak}
        </button>
      )}
      {(typing || !canHear) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft, false);
          }}
        >
          <label>
            {t.type}
            <textarea
              ref={box}
              rows={3}
              maxLength={400}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy || !draft.trim()}>
            {t.send}
          </button>
        </form>
      )}
      <div className="row-actions">
        {canHear && (
          <button className="ghost small" onClick={() => setTyping(!typing)}>
            {typing ? t.useMic : t.typeInstead}
          </button>
        )}
        <button className={fallback ? "primary small" : "ghost small"} onClick={onChoices}>
          {t.choices}
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {demo && (
        <div className="samples">
          <p>{t.samples}</p>
          <div className="row-actions">
            {samples.map(([k, said]) => (
              <button key={k} className="ghost small" disabled={busy} onClick={() => setOptions([said])}>
                {t.sample[k]}
              </button>
            ))}
          </div>
        </div>
      )}
      {ear.supported && (
        <p className="fine">
          {ear.cloud ? t.privateCloud : ear.onDevice ? t.privateOnDevice : t.privateOnline}
        </p>
      )}
    </div>
  );
}

/** "Can I put cream on it?" The sheet answers, or the nurse gets the question. */
export function AskNurse({ token, lang, close }: { token: string; lang: Lang; close: () => void }) {
  const t = UI[lang].talk;
  const ask = useMutation(api.voice.talk.question);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<{ say: string; lines: string[]; look: boolean; asked: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (q: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await ask({ token, text: q });
      setReply({ ...r, asked: q });
      void speak([r.say, ...r.lines], lang);
    } catch (e) {
      setError(errorText(e, UI[lang]));
    } finally {
      setBusy(false);
    }
  };
  const ear = useListener(
    lang,
    (found) => {
      setText(found[0]);
      void send(found[0]);
    },
    token,
  );
  const hearing = ear.state === "listening";
  return (
    <div className="ask-nurse">
      <h3>{t.askTitle}</h3>
      {reply && (
        <div role="status">
          <p className="nurse-says">{reply.say}</p>
          {reply.lines.map((l) => (
            <blockquote key={l}>{l}</blockquote>
          ))}
          {reply.look && <Library text={reply.asked} lang={lang} />}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <label>
          {t.askLabel}
          <textarea
            rows={2}
            maxLength={400}
            value={hearing ? ear.live : text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.askExample}
          />
        </label>
        <div className="row-actions">
          <button className="primary small" disabled={busy || !text.trim()}>
            {t.askSend}
          </button>
          {ear.supported && ear.state !== "denied" && (
            <button
              type="button"
              className="ghost small"
              onClick={() => (hearing ? ear.finish() : void ear.start())}
            >
              {hearing ? t.finished : t.askAloud}
            </button>
          )}
          <button type="button" className="ghost small" onClick={close}>
            {t.askClose}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
