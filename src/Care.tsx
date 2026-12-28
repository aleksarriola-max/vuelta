import { useEffect, useRef, useState } from "react";
import {
  FLAG_SOURCE,
  GUIDES,
  linesFor,
  planFor,
  type Flag,
  type Guide,
  type Kind,
  type Line,
} from "../convex/care/guides";
import { aboutMedicine } from "../convex/crew/guards";
import { LINES } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { CARE, type CareText } from "./careText";
import { addCare, CareHistory, inHistory } from "./CareHistory";
import { Doll } from "./Doll";
import { UI, type Lang } from "./i18n";
import { Library } from "./Library";
import { sewn } from "./sound";

const KINDS: Kind[] = ["now", "call", "do", "dont"];

/** Touch the doll or say what happened. Twelve plans of our own, and the public library for the rest. */
export function CarePage({ lang, plan }: { lang: Lang; plan?: string }) {
  const t = CARE[lang];
  const guide = GUIDES.find((g) => g.id === plan) ?? null;
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const [look, setLook] = useState(false); // the plans don't cover it: ask the library
  const card = useRef<HTMLDivElement>(null);
  const urgent = asked ? understand("call", 1, asked).outcome : "";
  const alarm = urgent === "urgent" || urgent === "distress" ? urgent : null;

  const open = (id: string) => {
    setLook(false);
    location.hash = `#/care/${id}`;
  };
  const find = (said: string) => {
    if (!said.trim()) return;
    setText(said);
    setAsked(said.trim());
    const g = planFor(said);
    setLook(!g);
    if (g) {
      sewn(false);
      open(g.id);
    }
  };
  const shown = look ? null : (guide?.id ?? null);
  const pick = (id: string) => {
    setAsked("");
    sewn(false);
    open(id);
    // On a phone the card sits above the doll.
    if (innerWidth <= 860)
      setTimeout(() => card.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
  };
  return (
    <main className="care">
      <section className="care-top">
        <div className="care-words">
          <h1>{t.title}</h1>
          <p className="lead">{t.lead}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) find(text);
              else document.getElementById("what")?.focus();
            }}
          >
            <label htmlFor="what">{t.ask}</label>
            <div className="care-ask">
              <input
                id="what"
                value={text}
                maxLength={200}
                placeholder={t.placeholder}
                onChange={(e) => setText(e.target.value)}
                autoComplete="off"
              />
              <button className="primary">{t.go}</button>
            </div>
          </form>
          <p className="care-tries">
            {t.tries.map((x) => (
              <button key={x} onClick={() => find(x)}>
                {x}
              </button>
            ))}
          </p>
          {alarm ? (
            <p className="alarm" role="alert">
              {LINES[alarm][lang]}
            </p>
          ) : look ? (
            <div className="care-found">
              <Library text={asked} lang={lang} />
            </div>
          ) : (
            guide && (
              <div className="care-found" key={guide.id} ref={card}>
                <h2>{guide.name[lang]}</h2>
                <p>
                  <b>{t.today}:</b> {guide.days[0].text[lang]}
                </p>
                <div className="care-go">
                  <a className="primary" href={`#/demo/${guide.id}`}>
                    {t.practice}
                  </a>
                  <button
                    className="ghost"
                    onClick={() => document.getElementById("plan")?.scrollIntoView({ behavior: "smooth" })}
                  >
                    {t.see}
                  </button>
                </div>
                {asked && (
                  <button className="care-other" onClick={() => setLook(true)}>
                    {t.other}
                  </button>
                )}
              </div>
            )
          )}
        </div>
        <Doll picked={shown} label={t.doll} lang={lang} onPick={pick} />
        {/* The same twelve, in words: nobody has to guess what a dot means. */}
        <div className="care-all" role="group" aria-label={t.ask}>
          {GUIDES.map((g) => (
            <button key={g.id} type="button" aria-pressed={g.id === shown} onClick={() => pick(g.id)}>
              {g.name[lang]}
            </button>
          ))}
        </div>
      </section>
      {guide && !look && <Plan key={guide.id} guide={guide} lang={lang} t={t} />}
      <CareHistory lang={lang} />
    </main>
  );
}

function Lines({ guide, lang, t, kinds }: { guide: Guide; lang: Lang; t: CareText; kinds: Kind[] }) {
  return kinds.map((k) => {
    const lines = guide.lines.filter((l) => l.kind === k);
    return (
      lines.length > 0 && (
        <div key={k} className={`plan-${k}`}>
          <h3>{t.kinds[k]}</h3>
          <ul>
            {lines.map((l) => (
              <li key={l.text.en}>{l.text[lang]}</li>
            ))}
          </ul>
        </div>
      )
    );
  });
}

function Plan({ guide, lang, t }: { guide: Guide; lang: Lang; t: CareText }) {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [saved, setSaved] = useState(() => inHistory(guide.id));
  const own = Object.keys(guide.flags) as Flag[];
  const reviewed = new Date(`${guide.source.reviewed}T12:00:00`).toLocaleDateString(lang, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return (
    <section className="plan" id="plan">
      <header>
        <h2>{guide.name[lang]}</h2>
        <button
          className="ghost"
          disabled={saved}
          onClick={() => {
            addCare(guide.id, flags);
            setSaved(true);
          }}
        >
          {saved ? t.saved : t.save}
        </button>
      </header>
      {own.length > 0 && (
        <fieldset className="plan-flags">
          <legend>{t.flagsTitle}</legend>
          {own.map((f) => (
            <button
              key={f}
              className="ghost small"
              aria-pressed={flags.includes(f)}
              onClick={() => setFlags(flags.includes(f) ? flags.filter((x) => x !== f) : [...flags, f])}
            >
              {t.flags[f]}
            </button>
          ))}
          {flags.map((f) => (
            <p key={f} className="plan-own">
              {guide.flags[f]![lang]}{" "}
              <a href={FLAG_SOURCE[f]} target="_blank" rel="noreferrer">
                {t.flagSource}
              </a>
            </p>
          ))}
        </fieldset>
      )}
      {/* When to call and what each day asks on one side, what to do and what to ask on the other. */}
      <div className="plan-lines">
        <div>
          <Lines guide={guide} lang={lang} t={t} kinds={KINDS.slice(0, 2)} />
          <div>
            <h3>{t.days}</h3>
            <ol className="plan-days">
              {guide.days.map((d) => (
                <li key={d.from}>
                  <b>{d.when[lang]}</b>
                  <span>{d.text[lang]}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div>
          <Lines guide={guide} lang={lang} t={t} kinds={KINDS.slice(2)} />
          <Ask guide={guide} lang={lang} t={t} />
        </div>
      </div>
      <div className="care-go">
        <a className="primary big" href={`#/demo/${guide.id}${flags.length ? `/${flags.join("+")}` : ""}`}>
          {t.practice}
        </a>
      </div>
      <p className="help-now">{UI[lang].helpNow}</p>
      <p className="fine">
        <a href={guide.source.url} target="_blank" rel="noreferrer">
          {t.source(reviewed)}
        </a>
      </p>
    </section>
  );
}

/** A question about one plan. The plan answers with its own lines, or the library is asked. */
function Ask({ guide, lang, t }: { guide: Guide; lang: Lang; t: CareText }) {
  const [text, setText] = useState("");
  const [reply, setReply] = useState<{
    asked: string;
    lines: Line[];
    alarm?: "urgent" | "distress";
    pills: boolean;
  }>();
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reply) top.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [reply]);
  const ask = () => {
    const asked = text.trim();
    if (!asked) return;
    const o = understand("call", 1, asked).outcome;
    const pills = aboutMedicine(asked, false);
    setReply({
      asked,
      pills,
      lines: pills ? [] : linesFor(guide, asked),
      ...(o === "urgent" || o === "distress" ? { alarm: o } : {}),
    });
  };
  return (
    <div className="plan-ask">
      <h3>{t.question}</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
      >
        <input
          aria-label={t.question}
          value={text}
          maxLength={200}
          placeholder={t.questionPlaceholder}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button className="primary">{t.questionGo}</button>
      </form>
      <div ref={top}>
        {!reply ? (
          <p className="fine">{t.privacy}</p>
        ) : reply.alarm ? (
          <p className="alarm" role="alert">
            {LINES[reply.alarm][lang]}
          </p>
        ) : reply.pills ? (
          <p role="status">{t.person}</p>
        ) : reply.lines.length ? (
          <div role="status">
            <p className="fine">{t.from}</p>
            {reply.lines.map((l) => (
              <blockquote key={l.text.en}>{l.text[lang]}</blockquote>
            ))}
          </div>
        ) : (
          <Library text={reply.asked} lang={lang} />
        )}
      </div>
    </div>
  );
}
