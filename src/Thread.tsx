import { useLayoutEffect, useRef, useState, type RefObject } from "react";

/**
 * The thread between the patient's phone and the nurse's board. A needle runs
 * along it each time something reaches the nurse. It is drawn between the two
 * felt bands wherever they are on the page.
 */
export function Thread({ within, pulse }: { within: RefObject<HTMLElement | null>; pulse: string }) {
  const [at, setAt] = useState<{ x: number; w: number; from: number; to: number; gap: number } | null>(null);
  const first = useRef(pulse);
  first.current ||= pulse; // nothing has happened yet when the board first loads
  useLayoutEffect(() => {
    const root = within.current;
    if (!root) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const board = root.querySelector(".board");
      const left = root.querySelector(".board .mine .suture") ?? root.querySelector(".board .suture");
      const phone = root.querySelector(".phone");
      const right = root.querySelector(".phone .suture, .phone .family header img");
      if (!board || !left || !phone || !right) return setAt(null);
      const r = root.getBoundingClientRect();
      const [b, l, p, s] = [board, left, phone, right].map((e) => e.getBoundingClientRect());
      const x = l.right - r.left - 6;
      const w = s.left - l.right + 12;
      // On narrow screens only one of the two is showing.
      if (!b.width || !p.width || w < 20) return setAt(null);
      const next = {
        x: Math.round(x),
        w: Math.round(w),
        from: Math.round(l.top + l.height / 2 - r.top),
        to: Math.round(s.top + s.height / 2 - r.top),
        gap: Math.round((b.right + p.left) / 2 - r.left - x),
      };
      setAt((old) => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    const soon = () => (frame ||= requestAnimationFrame(measure));
    measure();
    const size = new ResizeObserver(soon);
    size.observe(root);
    const phone = root.querySelector(".phone");
    if (phone) size.observe(phone);
    // The phone follows the reader down the page, so its end of the thread does too.
    addEventListener("scroll", soon, { passive: true });
    return () => {
      size.disconnect();
      removeEventListener("scroll", soon);
      cancelAnimationFrame(frame);
    };
  }, [within, pulse]);
  if (!at) return null;
  const top = Math.min(at.from, at.to) - 40;
  const height = Math.abs(at.from - at.to) + 110;
  const [y1, y2] = [at.from - top, at.to - top];
  const sag = 34;
  // Drawn from the phone to the board, the way the news travels.
  const far = y1 - y2 > 420;
  // A long way down it hangs between the two, so it never covers another patient.
  const d = far
    ? `M ${at.w} ${y2} C ${at.w - 20} ${y2}, ${at.gap} ${y2 + 20}, ${at.gap} ${y2 + 130} L ${at.gap} ${y1 - 90} C ${at.gap} ${y1 - 10}, ${at.gap - 60} ${y1}, 0 ${y1}`
    : `M ${at.w} ${y2} C ${at.w * 0.6} ${y2 + sag}, ${at.w * 0.4} ${y1 + sag}, 0 ${y1}`;
  return (
    <svg
      className="thread"
      style={{ left: at.x, top, width: at.w, height }}
      viewBox={`0 0 ${at.w} ${height}`}
      aria-hidden="true"
    >
      <path className="shade" d={d} transform="translate(0 5)" />
      <path className="yarn" d={d} />
      <path className="twist" d={d} />
      {pulse !== first.current && (
        <g key={pulse} className="needle" style={{ offsetPath: `path("${d}")` }}>
          <path d="M-20 0 L16 -3.2 L24 0 L16 3.2 Z" />
        </g>
      )}
    </svg>
  );
}
