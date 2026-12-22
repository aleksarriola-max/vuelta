import { Fragment, type ReactNode } from "react";

/** Wraps each quoted phrase where it appears in the text. Overlaps are merged. */
export function Marked({ text, quotes }: { text: string; quotes: string[] }) {
  const spans = quotes
    .map((q) => ({ at: text.toLowerCase().indexOf(q.toLowerCase()), n: q.length }))
    .filter((s) => s.at >= 0 && s.n > 0)
    .sort((a, b) => a.at - b.at || b.n - a.n);
  const out: ReactNode[] = [];
  let end = 0;
  for (const s of spans) {
    if (s.at + s.n <= end) continue;
    const from = Math.max(s.at, end);
    out.push(
      <Fragment key={from}>
        {text.slice(end, from)}
        <mark>{text.slice(from, s.at + s.n)}</mark>
      </Fragment>,
    );
    end = s.at + s.n;
  }
  return (
    <>
      {out}
      {text.slice(end)}
    </>
  );
}

/** The new draft, with the words that weren't in the old one underlined. */
export function Changed({ before, after }: { before: string; after: string }) {
  const a = before.split(/\s+/),
    b = after.split(/\s+/);
  const same: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      same[i][j] = a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const kept = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length;)
    if (a[i] === b[j]) {
      kept.add(j);
      i++;
      j++;
    } else if (same[i + 1][j] >= same[i][j + 1]) i++;
    else j++;
  return (
    <>
      {b.map((w, j) => (
        <Fragment key={j}>
          {j > 0 && " "}
          {kept.has(j) ? w : <ins>{w}</ins>}
        </Fragment>
      ))}
    </>
  );
}
