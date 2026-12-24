import { useEffect, useRef, useState } from "react";
import { art, lightArt, useStill, whenIdle } from "./felt";

export type Night = "home" | "wet" | "dry";
const CLIPS = ["home", "wet", "dry"] as const;

/**
 * Tonight, in a doll's house. The answer isn't graded here: it happens. Say you
 * will shower and she showers; say you will keep it dry and she goes to bed.
 * Made in blender/tonight.py. Without motion, or if a phone won't play it, the
 * last picture of each clip tells the same thing.
 */
export function Tonight({ now, alt }: { now: Night; alt: string }) {
  const still = useStill();
  const [ready, setReady] = useState(false); // the clips wait until the page has painted
  const [playing, setPlaying] = useState<Night | null>(null);
  const [stuck, setStuck] = useState(false);
  const clips = useRef<Partial<Record<Night, HTMLVideoElement | null>>>({});
  useEffect(() => whenIdle(() => setReady(true)), []);
  useEffect(() => {
    if (still || !ready) return;
    for (const c of CLIPS) if (c !== now) clips.current[c]?.pause();
    const clip = clips.current[now];
    if (!clip) return;
    clip.currentTime = 0;
    clip.play().catch((e: Error) => e.name !== "AbortError" && setStuck(true));
  }, [now, still, ready]);
  const picture = still || stuck;
  return (
    <div className="tonight" role="img" aria-label={alt}>
      <img src={lightArt("tonight-home")} alt="" width="1120" height="700" fetchPriority="high" />
      {picture && now !== "home" && (
        <img src={lightArt(`tonight-${now}`)} alt="" width="1120" height="700" key={now} />
      )}
      {!picture &&
        ready &&
        CLIPS.map((c) => (
          <video
            key={c}
            ref={(v) => {
              clips.current[c] = v;
            }}
            src={art(`tonight-${c}.mp4`)}
            className={playing === c && now === c ? "on" : ""}
            muted
            playsInline
            loop={c === "home"}
            preload="auto"
            tabIndex={-1}
            onPlaying={() => setPlaying(c)}
            onError={() => setStuck(true)}
          />
        ))}
    </div>
  );
}
