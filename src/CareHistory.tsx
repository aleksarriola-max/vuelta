import { useSyncExternalStore, useState } from "react";
import { art } from "./felt";
import { GUIDES, type Flag } from "../convex/care/guides";
import { Again } from "./Again";
import { CARE } from "./careText";
import type { Lang } from "./i18n";

type Feel = "better" | "same" | "worse";
/** `home` and the days in `felt` are dates like 2026-12-22, in the person's own time. */
type Entry = {
  key: string;
  plan: string;
  home: string;
  flags: Flag[];
  felt: Record<string, Feel>;
  again?: string;
};

const PLACE = "vuelta-care";
const EVENT = "vuelta-care";
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const daysSince = (home: string) => Math.round((Date.parse(today()) - Date.parse(home)) / 86_400_000);

let kept: Entry[] | null = null;
/** A private window can refuse to store anything. Then the history lasts until the page closes. */
function read(): Entry[] {
  if (kept) return kept;
  try {
    const all = JSON.parse(localStorage.getItem(PLACE) ?? "[]");
    kept = Array.isArray(all)
      ? all.filter((e) => GUIDES.some((g) => g.id === e?.plan) && e.home && e.felt)
      : [];
  } catch {
    kept = [];
  }
  return kept;
}
function write(next: Entry[]) {
  kept = next;
  try {
    localStorage.setItem(PLACE, JSON.stringify(next));
  } catch {
    /* kept in memory only */
  }
  dispatchEvent(new Event(EVENT));
}
const follow = (on: () => void) => {
  addEventListener(EVENT, on);
  return () => removeEventListener(EVENT, on);
};

export const inHistory = (plan: string) => read().some((e) => e.plan === plan && daysSince(e.home) < 60);
export const addCare = (plan: string, flags: Flag[]) =>
  write([{ key: `${plan}-${Date.now()}`, plan, home: today(), flags, felt: {} }, ...read()]);

/** Everything that happened to this person, which day they are on, and what today asks of them. */
export function CareHistory({ lang }: { lang: Lang }) {
  const t = CARE[lang];
  const all = useSyncExternalStore(follow, read);
  const change = (key: string, to: Partial<Entry>) =>
    write(all.map((e) => (e.key === key ? { ...e, ...to } : e)));
  return (
    <section className="care-history">
      <h2>{t.history}</h2>
      <p>{t.historyLead}</p>
      {!all.length && (
        <p className="care-empty">
          <img src={art("person-patient.webp")} alt="" width="594" height="814" loading="lazy" />
          {t.historyEmpty}
        </p>
      )}
      <ul>
        {all.map((e) => (
          <One
            key={e.key}
            e={e}
            lang={lang}
            change={(to) => change(e.key, to)}
            remove={() => write(all.filter((x) => x.key !== e.key))}
          />
        ))}
      </ul>
    </section>
  );
}

function One({
  e,
  lang,
  change,
  remove,
}: {
  e: Entry;
  lang: Lang;
  change: (to: Partial<Entry>) => void;
  remove: () => void;
}) {
  const t = CARE[lang];
  const g = GUIDES.find((x) => x.id === e.plan)!;
  const n = Math.max(0, daysSince(e.home));
  const now = g.days.filter((d) => d.from <= n).at(-1)!;
  const next = g.days.find((d) => d.from > n);
  const feel = e.felt[today()];
  const [asked, setAsked] = useState(false);
  const marks = Object.entries(e.felt)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-21);
  return (
    <li>
      <div className="one-head">
        <h3>
          <a href={`#/care/${g.id}`}>{g.name[lang]}</a>
        </h3>
        <p className="one-day">{t.day(n)}</p>
      </div>
      <p className="one-now">{now.text[lang]}</p>
      {next && (
        <p className="fine">
          {t.next}, {next.when[lang].toLowerCase()}: {next.text[lang]}
        </p>
      )}
      {e.flags.map(
        (f) =>
          g.flags[f] && (
            <p key={f} className="plan-own">
              {g.flags[f]![lang]}
            </p>
          ),
      )}
      <div className="one-feel" role="group" aria-label={t.how}>
        <span>{t.how}</span>
        {(["better", "same", "worse"] as const).map((f) => (
          <button
            key={f}
            className="ghost small"
            aria-pressed={feel === f}
            onClick={() => {
              setAsked(true);
              change({ felt: { ...e.felt, [today()]: f } });
            }}
          >
            {t.feels[f]}
          </button>
        ))}
      </div>
      {marks.length > 0 && (
        <p
          className="one-marks"
          role="img"
          aria-label={marks.map(([d, f]) => `${d}: ${t.feels[f]}`).join(", ")}
        >
          {marks.map(([d, f]) => (
            <i key={d} className={f} title={`${d}: ${t.feels[f]}`} />
          ))}
        </p>
      )}
      {feel === "worse" && (
        <div className="one-worse" role={asked ? "alert" : undefined}>
          <p>{t.worse}</p>
          <ul>
            {g.lines
              .filter((l) => l.kind === "now" || l.kind === "call")
              .map((l) => (
                <li key={l.text.en}>{l.text[lang]}</li>
              ))}
          </ul>
        </div>
      )}
      {n >= 2 && n < 60 && !e.again && (
        <Again plan={g.id} lang={lang} done={() => change({ again: today() })} />
      )}
      <div className="one-foot">
        <label>
          {t.when}
          <input
            type="date"
            value={e.home}
            max={today()}
            onChange={(x) =>
              x.target.value &&
              x.target.value <= today() &&
              change({ home: x.target.value, again: undefined })
            }
          />
        </label>
        <button className="ghost small" onClick={remove}>
          {t.remove}
        </button>
      </div>
    </li>
  );
}
