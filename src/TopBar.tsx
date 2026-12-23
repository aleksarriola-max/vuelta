import { useState } from "react";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";
import { setSound, soundOn } from "./sound";

/** Pages reached from "How we know". */
const UNDER_PROOF = ["listening", "crew", "guardrails"];

export function TopBar({ lang, page, setLang }: { lang: Lang; page: string; setLang: (l: Lang) => void }) {
  const [sound, hear] = useState(soundOn);
  const t = SITE[lang].nav;
  const links = [
    ["demo", t.demo],
    ["care", t.care],
    ["proof", t.proof],
  ] as const;
  return (
    <header className="top over-hero">
      <a className="brand" href="#/">
        Vuelta
      </a>
      <nav aria-label="Vuelta">
        {links.map(([id, name]) => (
          <a
            key={id}
            href={`#/${id}`}
            aria-current={
              page === id ? "page" : id === "proof" && UNDER_PROOF.includes(page) ? "true" : undefined
            }
          >
            {name}
          </a>
        ))}
      </nav>
      <button
        className="sound"
        aria-pressed={sound}
        aria-label={t.sound}
        title={t.sound}
        onClick={() => {
          setSound(!sound);
          hear(!sound);
        }}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
          <path
            d={sound ? "M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" : "M16.500 9.500l5 5m0-5l-5 5"}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <div className="langs" role="group" aria-label="Language / Idioma">
        <button aria-pressed={lang === "en"} aria-label="EN, English" onClick={() => setLang("en")}>
          EN
        </button>
        <button aria-pressed={lang === "es"} aria-label="ES, Español" onClick={() => setLang("es")}>
          ES
        </button>
      </div>
    </header>
  );
}
