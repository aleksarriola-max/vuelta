import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { ClipVideo } from "./ClipVideo";
import type { Lang } from "./i18n";

/** Alma explains the whole project. Only clips a person approved; with none, nothing shows. */
export function Showcase({ lang }: { lang: Lang }) {
  const clips = useQuery(api.results.showcase, {});
  if (!clips?.length) return null;
  return (
    <section className="showcase" aria-labelledby="showcase-title">
      <h2 id="showcase-title">{lang === "es" ? "Alma explica Vuelta" : "Alma explains Vuelta"}</h2>
      <p className="fine">
        {lang === "es"
          ? "Esta es otra Alma: videos solo en inglés, hechos con Hedra y voz de IA. La Alma que te escucha y te responde habla inglés y español."
          : "This is a second Alma: English-only clips made with Hedra, with an AI voice. The Alma who listens and answers you speaks English and Spanish."}
      </p>
      <ul lang="en">
        {clips.map((c) => (
          <li key={c.id}>
            <ClipVideo
              src={c.url}
              aria-label={c.title}
              play={`${lang === "es" ? "Ver" : "Play"}: ${c.title}`}
            />
            <h3>{c.title}</h3>
            <p>{c.script}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
