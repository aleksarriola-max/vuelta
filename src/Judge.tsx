import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { middle, useTrips } from "./crossing";
import { UI, type Lang } from "./i18n";
import { THREAD } from "./threadText";

/** One next step at a time, then what really ran. Every line comes from this visit or from the server. */
export function JudgeCard({
  lang,
  did,
  patients,
  toBoard,
}: {
  lang: Lang;
  did: boolean[];
  patients: number;
  /** The last step is on the board: behind a tab on a phone, and maybe scrolled under this card on a laptop. */
  toBoard: () => void;
}) {
  const t = THREAD[lang];
  const trips = useTrips();
  const ear = useQuery(api.voice.speech.ready, {});
  const clips = useQuery(api.results.showcase, {});
  const at = did.slice(0, t.judge.length).indexOf(false);
  if (at >= 0)
    return (
      <div className="judge" role="status">
        <b>{t.judgeStep(at + 1)}</b>
        <p>{t.judge[at]}</p>
        {at === t.judge.length - 1 && (
          <button className="primary small to-board" onClick={toBoard}>
            {UI[lang].boardTab}
          </button>
        )}
        <progress max={t.judge.length} value={at} aria-hidden="true" />
      </div>
    );
  const seconds = (middle(trips) / 1000).toLocaleString(lang, { maximumSignificantDigits: 2 });
  return (
    <div className="judge ran" role="status">
      <h2>{t.ran}</h2>
      <ul>
        {trips.length > 0 && <li>{t.ranTrip(seconds)}</li>}
        <li>{t.ranBoard(patients)}</li>
        <li>{t.ranJudge}</li>
        <li>{ear ? t.ranEar : t.ranNoEar}</li>
        <li>{clips?.length ? t.ranHedra(clips.length) : t.ranNoHedra}</li>
      </ul>
      <div className="row-actions">
        <a className="primary small" href="#/demo">
          {t.ranNext}
        </a>
        <a className="ghost small" href="#/proof">
          {t.ranProof}
        </a>
      </div>
    </div>
  );
}
