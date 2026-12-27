import { useEffect, useRef, useState } from "react";
import { art, lightArt, useStill, whenIdle } from "./felt";

export type Night = "home" | "wet" | "pat" | "dry" | "wash" | "wait" | "look" | "call";
/** What the shower question can need. Other screens say which ones they want. */
const CLIPS: readonly Night[] = ["home", "wet", "pat", "dry", "wash"];

/**
 * Tonight, in a doll's house. The answer isn't graded here: it happens. Say you
 * will shower and she showers; say you will keep it dry and she goes to bed.
 * Then it shows how: patting around the stitches, and washing around them later.
 * Made in blender/tonight.py. Without motion, or if a phone won't play it, the
 * last picture of each clip tells the same thing.
 */
export function Tonight({
  now,
  alt,
  onEnd,
  loop = false,
  only = CLIPS,
}: {
  now: Night;
  alt: string;
  onEnd?: () => void;
  loop?: boolean;
  /** The clips this screen can need. The rest are never asked for. */
  only?: readonly Night[];
}) {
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
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!picture || now === "home") return;
    const id = setTimeout(() => end.current?.(), 5000); // a still picture stays long enough to read
    return () => clearTimeout(id);
  }, [picture, now]);
  return (
    <div className="tonight" role="img" aria-label={alt}>
      <img src={lightArt("tonight-home")} alt="" width="1120" height="700" fetchPriority="high" />
      {picture && now !== "home" && (
        <img src={lightArt(`tonight-${now}`)} alt="" width="1120" height="700" key={now} />
      )}
      {!picture &&
        ready &&
        only.map((c) => (
          <video
            key={c}
            ref={(v) => {
              clips.current[c] = v;
            }}
            src={art(`tonight-${c}.mp4`)}
            className={playing === c && now === c ? "on" : ""}
            muted
            playsInline
            loop={c === "home" || (loop && c === now)}
            preload={now === "home" && (c === "pat" || c === "wash") ? "none" : "auto"}
            tabIndex={-1}
            onPlaying={(e) => {
              // "Playing" can come before the first picture. A slow phone would show a black box.
              const v = e.currentTarget;
              if (!v.requestVideoFrameCallback) return setPlaying(c);
              v.requestVideoFrameCallback(() => setPlaying(c));
            }}
            onEnded={() => c === now && end.current?.()}
            onError={() => setStuck(true)}
          />
        ))}
    </div>
  );
}
