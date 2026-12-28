import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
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
          ? "Videos en inglés hechos con Hedra, con voz de IA."
          : "Videos made with Hedra, with an AI voice."}
      </p>
      <ul lang="en">
        {clips.map((c) => (
          <li key={c.id}>
            <video src={c.url} controls playsInline preload="metadata" aria-label={c.title} />
            <h3>{c.title}</h3>
            <p>{c.script}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
