import { useEffect, useState } from "react";
import { SCRIPTS } from "../convex/content";
import { understand } from "../convex/voice/understand";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";
import { Tonight, type Night } from "./Tonight";

/** Alma's approved words for each scene, sentence by sentence, exactly as they are written in content.ts. */
const sentences = (text: string) => text.split(/(?<=\.) /);
type Topic = keyof typeof SCRIPTS;
const from = (topic: Topic, variant: "main" | "reteach", first: number, last?: number) => (lang: Lang) =>
  sentences(SCRIPTS[topic][variant][lang]).slice(first, last).join(" ");
const WORDS = {
  pat: from("dry", "reteach", 1),
  dry: from("dry", "main", 0, 1),
  wash: from("dry", "main", 1),
  look: from("signs", "main", 0),
  call: from("call", "main", 0, 1),
} satisfies Partial<Record<Night, (lang: Lang) => string>>;
const hasWords = (night: Night): night is keyof typeof WORDS => night in WORDS;

/** The advice that goes with a scene, or nothing when the scene is the mistake. */
export function How({ night, lang }: { night: Night; lang: Lang }) {
  if (!hasWords(night)) return null;
  return (
    <p className="opening-how" key={night}>
      <b>{SITE[lang].home.try.how[night]}</b> {WORDS[night](lang)}
    </p>
  );
}

/** The topics whose answer happens in the house: the mistake, how to do it, and what a good answer brings. */
export const HOUSE: Record<string, { miss: Night; how: Night; good: Night[] }> = {
  dry: { miss: "wet", how: "pat", good: ["dry", "wash"] },
  signs: { miss: "wait", how: "look", good: ["look"] },
  call: { miss: "wait", how: "call", good: ["call"] },
};

/**
 * What the patient's answer does tonight, on their phone. Someone who said "I
 * don't know" made no mistake, so nothing bad happens in the house.
 */
export function Told({
  topicId,
  attempt,
  said,
  own,
  correct,
  lang,
}: {
  topicId: string;
  attempt: number;
  said: string;
  own: boolean;
  correct: boolean;
  lang: Lang;
}) {
  const house = HOUSE[topicId];
  const [at, setAt] = useState(0);
  useEffect(() => setAt(0), [topicId, attempt, said]);
  if (!house) return null;
  const unsure = own && !correct && understand(topicId, attempt, said).outcome !== "misunderstood";
  const scenes = correct ? house.good : attempt === 2 ? [house.how] : unsure ? [] : [house.miss];
  const night = scenes[Math.min(at, scenes.length - 1)];
  if (!night) return null;
  return (
    <div className="told-home">
      <Tonight
        now={night}
        only={scenes}
        alt={SITE[lang].home.try.night[night]}
        onEnd={() => setAt((n) => n + 1)}
      />
      <How night={night} lang={lang} />
    </div>
  );
}
