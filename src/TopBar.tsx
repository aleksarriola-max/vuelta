import { useState } from "react";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";
import { setSound, soundOn } from "./sound";

/** Pages reached from "How we know". */
const UNDER_PROOF = ["listening", "crew", "guardrails"];

/** Drawn on a 24 point grid. On a phone the links become a bar at the bottom, and these show. */
const ICONS = {
  demo: "M5 4.8h9.500a2.500 2.500 0 0 1 2.500 2.500v5.400a2.500 2.500 0 0 1-2.500 2.500H10l-4 3.600v-3.600H5a2.500 2.500 0 0 1-2.500-2.500V7.300A2.500 2.500 0 0 1 5 4.800zM19.500 9.500a2 2 0 0 1 2 2v4.300a2 2 0 0 1-2 2v2.700l-3-2.700h-3",
  care: "M12 20.200s-8-4.700-8-10.700A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8 2.800c0 6-8 10.700-8 10.700zM12 10v5M9.500 12.500h5",
  proof:
    "M12 3l7.500 2.800v5.400c0 4.600-3.100 8-7.500 9.800-4.400-1.800-7.500-5.200-7.500-9.800V5.800zM8.700 12l2.400 2.400 4.300-4.600",
};

export function TopBar({ lang, page, setLang }: { lang: Lang; page: string; setLang: (l: Lang) => void }) {
  const [sound, hear] = useState(soundOn);
  const t = SITE[lang].nav;
  const links = [
    ["demo", t.demo],
    ["care", t.care],
    ["proof", t.proof],
  ] as const;
  const on = (id: string) =>
    page === id
      ? "page"
      : (id === "proof" && UNDER_PROOF.includes(page)) || (id === "demo" && page === "judge")
        ? "true"
        : undefined;
  return (
    <header className="top">
      <a className="brand" href="#/">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M20 12a8 8 0 1 1-2.700-6" />
          <path d="M20.500 3.500 17.300 6l3.200 2.600" />
        </svg>
        Vuelta
      </a>
      <nav aria-label="Vuelta">
        {links.map(([id, name]) => (
          <a key={id} href={`#/${id}`} aria-current={on(id)}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d={ICONS[id]} />
            </svg>
            {name}
          </a>
        ))}
      </nav>
      <div className="top-tools">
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
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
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
        <div className="langs seg" role="group" aria-label="Language / Idioma">
          <button aria-pressed={lang === "en"} aria-label="EN, English" onClick={() => setLang("en")}>
            EN
          </button>
          <button aria-pressed={lang === "es"} aria-label="ES, Español" onClick={() => setLang("es")}>
            ES
          </button>
        </div>
      </div>
    </header>
  );
}
