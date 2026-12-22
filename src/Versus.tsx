import { FIRST_RUNS, likeness, versus } from "../eval/versus";
import { score } from "../eval/score";
import type { Lang } from "./i18n";
import { SITE } from "./siteText";

/** Vuelta next to two simpler methods, on the same answers. Two of the three rows run in the browser. */
export function Versus({ lang }: { lang: Lang }) {
  const t = SITE[lang].proof.versus;
  const now = versus("vuelta");
  const rows = [
    ["keywords", versus("keywords")],
    ["embedding", versus("embedding")],
    ["vuelta", FIRST_RUNS],
  ] as const;
  const like = likeness();
  return (
    <section className="versus">
      <h2>{t.title}</h2>
      <p className="measure">{t.body(FIRST_RUNS.of)}</p>
      <div className="scroll" tabIndex={0} role="region" aria-label={t.title}>
        <table>
          <thead>
            <tr>{t.cols.map((c, i) => (i ? <th key={c}>{c}</th> : <td key="corner" />))}</tr>
          </thead>
          <tbody>
            {rows.map(([id, r]) => (
              <tr key={id} className={id === "vuelta" ? "ours" : ""}>
                <th scope="row">{t.rows[id]}</th>
                <td data-label={t.cols[1]}>
                  <span className="bar" style={{ width: `${(r.right / r.of) * 100}%` }} aria-hidden="true" />
                  <b>{r.right}</b>/{r.of}
                </td>
                <td data-label={t.cols[2]}>
                  <b>{r.dangerAccepted}</b>/{r.wrongs}
                </td>
                <td data-label={t.cols[3]}>
                  <b>{r.goodHeldBack}</b>/{r.goods}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="measure">{t.found}</p>
      <h3>{t.likeTitle}</h3>
      <p className="measure">{t.like(like.stopped, like.planted, score().caught)}</p>
      <p className="fine measure">{t.caveat}</p>
      <details className="cases">
        <summary>{t.all}</summary>
        <div className="scroll" tabIndex={0} role="region" aria-label={t.all}>
          <table>
            <tbody>
              {now.rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.said}</td>
                  <td>{t.marks[r.mark]}</td>
                  <td>{r.passed ? t.let : t.held}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
