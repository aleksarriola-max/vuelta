import { useRef, useState, type VideoHTMLAttributes } from "react";

/** A clip that downloads nothing until someone presses play. The picture is small and ours. */
export function ClipVideo({
  play,
  onPlay,
  ...rest
}: { play: string } & VideoHTMLAttributes<HTMLVideoElement>) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  return (
    <div className="clip-video">
      <video
        {...rest}
        ref={video}
        controls={started}
        playsInline
        preload="none"
        poster="/felt/alma-clip.webp"
        onPlay={(e) => {
          setStarted(true);
          onPlay?.(e);
        }}
      />
      {!started && (
        <button
          type="button"
          className="clip-play"
          aria-label={play}
          onClick={() => void video.current?.play().catch(() => {})}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.500v13l11-6.500z" fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}
