import { useEffect, useRef, useState } from "react";
import { art, useStill } from "./felt";

export type TopicStatus = "pending" | "understood" | "reteaching" | "recovered" | "call" | "helped";

/** The pictures of blender/windows.py, one under another. */
const FRAMES = 7;
const REST = { pending: 0, reteaching: 2, understood: 3, recovered: 4, helped: 4, call: 5 };

/** The pictures that take a window from one state to another: a light flickers before it stays on. */
export function moves(from: TopicStatus, to: TopicStatus): number[] {
  if (from === to) return [];
  if (to === "understood" || to === "recovered" || to === "helped") return [1, 2, 1, 2, REST[to]];
  if (to === "call") return [6, 5, 6, 5];
  if (to === "reteaching") return [1, 2];
  return [REST[to]];
}

function Pane({
  status,
  index,
  of,
  alive,
}: {
  status: TopicStatus;
  index: number;
  of: number;
  alive: boolean;
}) {
  const still = useStill();
  const before = useRef(status);
  const [frame, setFrame] = useState(REST[status]);
  useEffect(() => {
    // Only a window that just changed moves. Reordering the board must not replay the old ones.
    const steps = moves(before.current, status);
    before.current = status;
    if (still || !steps.length) return setFrame(REST[status]);
    let i = 0;
    const id = setInterval(() => {
      setFrame(steps[i++]);
      if (i >= steps.length) clearInterval(id);
    }, 130);
    return () => clearInterval(id);
  }, [status, still]);
  // While Alma explains it again, the small light comes and goes.
  useEffect(() => {
    if (status !== "reteaching" || !alive || still) return;
    const id = setInterval(() => setFrame((f) => (f === 1 ? 2 : 1)), 700);
    return () => clearInterval(id);
  }, [status, alive, still]);
  return (
    <i
      style={{
        backgroundImage: `url(${art("windows.webp")})`,
        backgroundSize: `${of * 100}% ${FRAMES * 100}%`,
        backgroundPosition: `${of > 1 ? (index / (of - 1)) * 100 : 0}% ${(frame / (FRAMES - 1)) * 100}%`,
      }}
    />
  );
}

/**
 * The patient's house, with a window for each part of the care. A window lights
 * up when they show they understood it, with a plant on the sill if it took a
 * second explanation. It turns red, with a mark, when someone has to call. The
 * words always stand beside it, so nobody has to tell the colours apart.
 */
export function Windows({
  statuses,
  label,
  quiet = false,
}: {
  statuses: TopicStatus[];
  label: string;
  quiet?: boolean;
}) {
  return (
    <div className="windows" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {statuses.map((s, i) => (
        <Pane key={i} status={s} index={i} of={statuses.length} alive={!quiet} />
      ))}
    </div>
  );
}
