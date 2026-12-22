import { checkDraft, type GuardId } from "../convex/crew/guards";
import { CASES, type Case } from "./cases";
export type Row = Case & { stopped: boolean; by: GuardId[]; right: boolean };
/** Runs in the browser, in tests and in CI. Nothing here is stored or typed in by hand. */
export function score() {
  const rows: Row[] = CASES.map((x) => {
    const { ok, findings } = checkDraft({ ...x, variant: "main" });
    return {
      ...x,
      stopped: !ok,
      by: [...new Set(findings.map((f) => f.guard))],
      right: ok === (x.error === null),
    };
  });
  const planted = rows.filter((r) => r.error),
    safe = rows.filter((r) => !r.error);
  const caught = planted.filter((r) => r.stopped).length,
    falseAlarms = safe.filter((r) => r.stopped).length;
  return {
    rows,
    planted: planted.length,
    caught,
    safe: safe.length,
    falseAlarms,
    missed: planted.filter((r) => !r.stopped),
  };
}
