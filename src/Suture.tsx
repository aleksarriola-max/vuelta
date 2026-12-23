import { useEffect, useRef, useState } from "react";
import { frameStyle, useSheet, useStill } from "./felt";

export type TopicStatus = "pending" | "understood" | "reteaching" | "recovered" | "call" | "helped";

const COLS = 4;
const ROWS = 15;
/** Where each move starts and ends in the sheet that blender/suture.py renders. */
const REST = { pending: 0, reteaching: 8, call: 8, understood: 32, recovered: 58, helped: 58 };
const SEW = { understood: [9, 32], recovered: [33, 58] };
const span = (a: number, b: number) =>
  Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + Math.sign(b - a) * i);
const BREATH = {
  pending: [0, 0, 1, 1, 2, 2, 2, 1, 1, 0, 0, 0],
  reteaching: [8, 8, 7, 7, 6, 6, 6, 7, 7, 8, 8, 8],
  call: [8, 5, 8, 6, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
};

/** The frames that take a part from one state to another. */
export function moves(from: TopicStatus, to: TopicStatus): number[] {
  if (from === to) return [];
  // Cleared up in person: the cut is sewn in gold too.
  if (to === "helped") to = "recovered";
  if (to === "understood" || to === "recovered") return span(SEW[to][0], SEW[to][1]);
  if (from === "pending") return span(0, 8);
  return [REST[to]];
}

function Part({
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
  useSheet("suture");
  const before = useRef(status);
  const [frame, setFrame] = useState(REST[status]);
  const [queue, setQueue] = useState<number[]>([]);
  useEffect(() => {
    // Sew only a stitch that just went in. Reordering the board must not replay the old ones.
    if (before.current === status) return;
    const next = moves(before.current, status);
    before.current = status;
    if (still) setFrame(REST[status]);
    else setQueue(next);
  }, [status, still]);
  useEffect(() => {
    if (!queue.length) return;
    let i = 0;
    const id = setInterval(() => {
      setFrame(queue[i++]);
      if (i >= queue.length) {
        clearInterval(id);
        setQueue([]);
      }
    }, 1000 / 12);
    return () => clearInterval(id);
  }, [queue]);
  const loop = status in BREATH ? BREATH[status as keyof typeof BREATH] : null;
  const breathing = alive && !still && !queue.length && !!loop;
  useEffect(() => {
    if (!breathing || !loop) return;
    let i = 0;
    const id = setInterval(() => setFrame(loop[i++ % loop.length]), 1000 / 7);
    return () => clearInterval(id);
  }, [breathing, loop]);
  const shown = queue.length || breathing ? frame : REST[status];
  return <i style={frameStyle("suture", shown, COLS, ROWS, [index, of])} />;
}

/**
 * The progress line: a band of felt with three cuts. Each idea the patient
 * understands gets sewn shut, in violet the first time and in gold if it took
 * a second explanation. The part they are on now breathes.
 */
export function Suture({
  statuses,
  label,
  quiet = false,
}: {
  statuses: TopicStatus[];
  label: string;
  quiet?: boolean;
}) {
  const now = statuses.findIndex((s) => s !== "understood" && s !== "recovered" && s !== "helped");
  return (
    <div className="suture" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {statuses.map((s, i) => (
        <Part key={i} status={s} index={i} of={statuses.length} alive={!quiet && i === now} />
      ))}
    </div>
  );
}
