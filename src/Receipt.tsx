import { UI, type Lang } from "./i18n";

/**
 * What the patient keeps: when their answers arrived, whether a call is
 * pending, and what happens to their words. The times come from the server.
 * It never says they are ready to leave: that is the nurse's decision.
 */
export function Receipt({
  at,
  calledAt,
  call,
  home,
  lang,
}: {
  at: number;
  calledAt: number | null;
  call: boolean;
  /** Already at home: "before you go" no longer makes sense. */
  home: boolean;
  lang: Lang;
}) {
  const t = UI[lang].receipt;
  const when = (ms: number) =>
    new Date(ms).toLocaleString(lang === "es" ? "es-US" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  return (
    <section className="receipt" aria-label={t.title}>
      <h3>{t.title}</h3>
      <dl>
        <dt>{t.got}</dt>
        <dd>
          <time dateTime={new Date(at).toISOString()}>{when(at)}</time>
        </dd>
        <dt>{t.call}</dt>
        <dd>{call ? t.waiting : calledAt ? t.called(when(calledAt)) : t.noCall}</dd>
        {!home && (
          <>
            <dt>{t.next}</dt>
            <dd>{call ? t.nextCall : t.nextClear}</dd>
          </>
        )}
        <dt>{t.privacy}</dt>
        <dd>{t.deleted}</dd>
      </dl>
      <p className="fine">{t.demo}</p>
    </section>
  );
}
