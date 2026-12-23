import { useAction } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import type { Found } from "../convex/care/library";
import { LINES } from "../convex/voice/lines";
import { CARE } from "./careText";
import type { Lang } from "./i18n";

/** What the public medical library says about `text`, in its own words and with its link. */
export function Library({ text, lang }: { text: string; lang: Lang }) {
  const t = CARE[lang];
  const search = useAction(api.care.library.search);
  const [found, setFound] = useState<Found | null>(null);
  useEffect(() => {
    let live = true;
    setFound(null);
    search({ text, lang })
      .catch((): Found => ({ state: "offline", hits: [] }))
      .then((f) => live && setFound(f));
    return () => {
      live = false;
    };
  }, [text, lang, search]);
  if (!found) return <p role="status">{t.looking}</p>;
  if (found.state === "urgent" || found.state === "distress")
    return (
      <p className="alarm" role="alert">
        {LINES[found.state][lang]}
      </p>
    );
  if (found.state !== "found") return <p role="status">{t[found.state]}</p>;
  return (
    <div className="library" role="status">
      <p className="fine">{t.library}</p>
      {found.hits.map((h) => (
        <article key={h.url}>
          <h3>{h.title}</h3>
          <p>{h.summary}</p>
          <a href={h.url} target="_blank" rel="noreferrer">
            {t.read}
          </a>
        </article>
      ))}
    </div>
  );
}
