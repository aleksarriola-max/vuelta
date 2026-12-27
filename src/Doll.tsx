import { useState } from "react";
import { GUIDES } from "../convex/care/guides";
import { art } from "./felt";
import type { Lang } from "./i18n";

const Dot = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 12v16" />
    <path d="M12 20h16" />
  </svg>
);

/** The felt doll. Each dot is a reason for going home. */
export function Doll({
  picked,
  label,
  lang,
  onPick,
}: {
  picked: string | null;
  label: string;
  lang: Lang;
  onPick: (plan: string) => void;
}) {
  const [near, setNear] = useState<string | null>(null);
  const shown = GUIDES.find((g) => g.id === (near ?? picked));
  return (
    <div className="doll" role="group" aria-label={label}>
      <img
        src={art("doll.webp")}
        srcSet={`${art("doll-small.webp")} 600w, ${art("doll.webp")} 1080w`}
        sizes="(max-width: 760px) 45vw, 34vw"
        alt=""
        width="1080"
        height="1440"
      />
      {GUIDES.map((g) => (
        <button
          key={g.id}
          type="button"
          style={{ left: `${g.spot[0]}%`, top: `${g.spot[1]}%` }}
          aria-pressed={g.id === picked}
          aria-label={g.name[lang]}
          onClick={() => onPick(g.id)}
          onPointerEnter={(e) => e.pointerType === "mouse" && setNear(g.id)}
          onPointerLeave={() => setNear(null)}
          onFocus={() => setNear(g.id)}
          onBlur={() => setNear(null)}
        >
          <Dot />
        </button>
      ))}
      {shown && (
        <span
          className={`doll-tag ${shown.spot[0] > 60 ? "left" : ""}`}
          style={{ left: `${shown.spot[0]}%`, top: `${shown.spot[1]}%` }}
          aria-hidden="true"
        >
          {shown.name[lang]}
        </span>
      )}
    </div>
  );
}
