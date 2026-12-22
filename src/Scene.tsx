import { useEffect, useRef, useState } from "react";
import { art, useStill } from "./felt";

/**
 * The first night at home, sewn in felt: the ward on the left, the patient on
 * the right, one thread between them. Rendered by blender/hero.py.
 */
export function Scene({ pause, play }: { pause: string; play: string }) {
  const [on, setOn] = useState(false);
  const still = useStill();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (still) return;
    let url = "";
    let gone = false;
    // Safari only streams from servers that answer in ranges, so hand it the whole small file.
    fetch(art("hero.mp4"))
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("no film"))))
      .then((b) => {
        if (gone || !ref.current) return;
        url = URL.createObjectURL(new Blob([b], { type: "video/mp4" }));
        ref.current.src = url;
        ref.current.play().catch(() => {});
      })
      .catch(() => {}); // the poster stays
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [still]);
  return (
    <div className="scene">
      <video
        ref={ref}
        poster={art("hero.webp")}
        width={1600}
        height={622}
        muted
        loop
        playsInline
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setOn(true)}
        onPause={() => setOn(false)}
      />
      {!still && (
        <button
          aria-label={on ? pause : play}
          onClick={() => (on ? ref.current?.pause() : void ref.current?.play().catch(() => {}))}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d={on ? "M7 5h4v14H7zM14 5h4v14h-4z" : "M8 5l11 7-11 7z"} fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}
