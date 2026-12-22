export type TopicStatus = "pending" | "understood" | "reteaching" | "recovered" | "call";

/**
 * The progress line. The cut starts open; each idea the patient understands
 * puts in a stitch and closes that part.
 */
export function Suture({ statuses, label }: { statuses: TopicStatus[]; label: string }) {
  const w = 100;
  return (
    <svg className="suture" viewBox={`0 0 ${w * statuses.length} 40`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {statuses.map((s, i) => {
        const x = i * w;
        const closed = s === "understood" || s === "recovered";
        const gap = closed ? 0 : s === "pending" ? 5 : 9;
        return (
          <g key={i} className={`stitch is-${s}`}>
            <path className="cut" d={`M${x} 20 Q${x + w / 2} ${20 - gap * 2} ${x + w} 20 Q${x + w / 2} ${20 + gap * 2} ${x} 20Z`} />
            {closed && <path className="thread" pathLength={1} d={`M${x + 38} 6 L${x + 62} 34 M${x + 62} 6 L${x + 38} 34`} />}
          </g>
        );
      })}
    </svg>
  );
}
