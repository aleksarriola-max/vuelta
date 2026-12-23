import { guideOf, type Flag } from "../convex/care/guides";
import { CARE } from "./careText";
import type { Lang } from "./i18n";

export type Feel = "better" | "same" | "worse";
/** Which day at home it is. The demo can jump ahead; a real clock can't run backwards. */
export const dayAtHome = (h: { leftAt: number; skipped: number }) =>
  Math.max(0, Math.floor((Date.now() - h.leftAt) / 86_400_000)) + h.skipped;

/** What today asks for, what comes next, and what is different for this person. */
export function Today({ plan, day, flags, lang }: { plan: string; day: number; flags: Flag[]; lang: Lang }) {
  const t = CARE[lang];
  const g = guideOf(plan);
  const now = g.days.filter((d) => d.from <= day).at(-1)!;
  const next = g.days.find((d) => d.from > day);
  return (
    <>
      <p className="one-now">{now.text[lang]}</p>
      {next && (
        <p className="fine">
          {t.next}, {next.when[lang].toLowerCase()}: {next.text[lang]}
        </p>
      )}
      {flags.map(
        (f) =>
          g.flags[f] && (
            <p key={f} className="plan-own">
              {g.flags[f]![lang]}
            </p>
          ),
      )}
    </>
  );
}

/** Every sign that needs a call, the most urgent first. */
export function Signs({ plan, lang }: { plan: string; lang: Lang }) {
  const lines = guideOf(plan).lines;
  return (
    <ul>
      {(["now", "call"] as const).flatMap((k) =>
        lines.filter((l) => l.kind === k).map((l) => <li key={l.text.en}>{l.text[lang]}</li>),
      )}
    </ul>
  );
}

export function HowIsIt({ feel, lang, onPick }: { feel?: Feel; lang: Lang; onPick: (f: Feel) => void }) {
  const t = CARE[lang];
  return (
    <div className="one-feel" role="group" aria-label={t.how}>
      <span>{t.how}</span>
      {(["better", "same", "worse"] as const).map((f) => (
        <button key={f} className="ghost small" aria-pressed={feel === f} onClick={() => onPick(f)}>
          {t.feels[f]}
        </button>
      ))}
    </div>
  );
}
