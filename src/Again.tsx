import { useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { guideOf } from "../convex/care/guides";
import { echoes } from "../convex/voice/echo";
import { FOLLOW_UPS, LINES } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { CARE } from "./careText";
import type { Lang } from "./i18n";
import { Sewn } from "./Sewn";
import { sewn } from "./sound";

/**
 * Days after going home, part of what was clear has faded. Alma asks once more
 * about the part people miss most: when to call. Judged by the same code as the
 * demo, on this device, and nothing the person writes leaves it.
 */
export function Again({
  plan,
  lang,
  done,
  onResult,
}: {
  plan: string;
  lang: Lang;
  done: () => void;
  /** Told only how it went. The words stay here. */
  onResult?: (result: "understood" | "recovered" | "call") => void;
}) {
  const t = CARE[lang].again;
  const [open, setOpen] = useState(false);
  const round = useQuery(api.care.round.last, open ? { lang, plan } : "skip");
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [mine, setMine] = useState("");
  const [said, setSaid] = useState("");
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (round) box.current?.focus();
  }, [!!round]);
  if (!open)
    return (
      <div className="one-again">
        <p>{t.ask}</p>
        <button className="primary" onClick={() => setOpen(true)}>
          {t.go}
        </button>
      </div>
    );
  if (!round) return <p className="one-again">{t.wait}</p>;

  const judge = (words: string) => {
    const read = understand(round.topicId, attempt, words);
    const right = read.outcome === "understood" || read.missing[0] === "exactly";
    const echo = right && echoes(words, { main: round.main, reteach: round.reteach });
    return { missing: read.missing, outcome: echo ? ("echo" as const) : read.outcome };
  };
  const read = said ? judge(said) : null;
  const outcome = read?.outcome;
  const missed = outcome === "misunderstood" || outcome === "unsure";
  const stop = outcome === "urgent" || outcome === "distress" ? LINES[outcome][lang] : null;
  const answer = () => {
    if (!mine.trim()) return box.current?.focus();
    setSaid(mine.trim());
    const how = judge(mine.trim()).outcome;
    if (how === "understood") onResult?.(attempt === 1 ? "understood" : "recovered");
    else if (attempt === 2 && (how === "misunderstood" || how === "unsure")) onResult?.("call");
  };
  const change = (to: string) => {
    setMine(to);
    if (said) setSaid("");
  };
  const good = outcome === "understood";
  return (
    <div className="one-again">
      {!stop && <p className="one-ask">{round.ask[attempt - 1]}</p>}
      {!good && !stop && !(missed && attempt === 2) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answer();
          }}
        >
          <input
            ref={box}
            value={mine}
            maxLength={300}
            autoComplete="off"
            aria-label={round.ask[attempt - 1]}
            onChange={(e) => change(e.target.value)}
          />
          <button className="primary">{t.send}</button>
        </form>
      )}
      <div role="status">
        {good && (
          <>
            <p>
              <Sewn text={said} topicId={round.topicId} attempt={attempt} />
            </p>
            <p>
              <b>{attempt === 1 ? t.still : t.back}</b>
            </p>
          </>
        )}
        {outcome === "echo" && <p>{t.echo}</p>}
        {outcome === "unclear" && <p>{LINES.again[lang]}</p>}
        {outcome === "partial" && <p>{(FOLLOW_UPS[read!.missing[0]]?.[lang] ?? t.more) + " " + t.add}</p>}
        {missed && attempt === 1 && <p>{round.reteach[lang]}</p>}
        {missed && attempt === 2 && (
          <>
            <p>
              <b>{t.person}</b>
            </p>
            <ul>
              {guideOf(plan)
                .lines.filter((l) => l.kind === "now" || l.kind === "call")
                .map((l) => (
                  <li key={l.text.en}>{l.text[lang]}</li>
                ))}
            </ul>
          </>
        )}
        {stop && <p className="one-stop">{stop}</p>}
      </div>
      {missed && attempt === 1 && (
        <button
          className="ghost small"
          onClick={() => {
            setAttempt(2);
            setSaid("");
            setMine("");
            box.current?.focus();
          }}
        >
          {t.next}
        </button>
      )}
      {(good || (missed && attempt === 2)) && (
        <button
          className="ghost small"
          onClick={() => {
            if (good) sewn(attempt === 2);
            done();
          }}
        >
          {t.close}
        </button>
      )}
    </div>
  );
}
