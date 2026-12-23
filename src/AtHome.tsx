import { useMutation, useQuery } from "convex/react";
import { useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import type { Flag } from "../convex/care/guides";
import { Again } from "./Again";
import { dayAtHome, HowIsIt, Signs, Today, type Feel } from "./Day";
import { UI, type Lang } from "./i18n";
import { CARE } from "./careText";
import { THREAD } from "./threadText";

const errorText = (e: unknown, lang: Lang) =>
  (e as { data?: { code?: string } })?.data?.code === "TOO_BUSY" ? UI[lang].busy : UI[lang].offline;

/** The patient's one link, after the hospital: first a question about sharing, then each day at home. */
export function AtHome({
  token,
  plan,
  flags,
  lang,
  children,
}: {
  token: string;
  plan: string;
  flags: Flag[];
  lang: Lang;
  /** The sheet they take home. */ children: ReactNode;
}) {
  const t = THREAD[lang];
  const home = useQuery(api.home.get, { token });
  const start = useMutation(api.home.start);
  const tell = useMutation(api.home.tell);
  const check = useMutation(api.home.check);
  const share = useMutation(api.home.share);
  const invite = useMutation(api.home.invite);
  const [mine, setMine] = useState<Feel | null>(null); // kept here only, when nothing is shared
  const [checking, setChecking] = useState<"" | "open" | "done">("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const attempt = (work: Promise<unknown>) => {
    setNote("");
    work.catch((e) => setNote(errorText(e, lang)));
  };
  if (home === undefined) return null;
  const trouble = note && (
    <p role="alert" className="error">
      {note}
    </p>
  );
  if (home === null) {
    const go = (shares: boolean) => {
      attempt(start({ token, shares }));
    };
    return (
      <>
        <section className="leaving" aria-label={t.leaving}>
          <h3>{t.leavingAsk}</h3>
          <p>{t.leavingWhat}</p>
          <div className="row-actions">
            <button className="primary" onClick={() => go(true)}>
              {t.yes}
            </button>
            <button className="ghost" onClick={() => go(false)}>
              {t.no}
            </button>
          </div>
          {trouble}
        </section>
        {children}
      </>
    );
  }
  const day = dayAtHome(home);
  const today = home.felt.find((f) => f.day === day)?.how;
  const feel = home.shares ? today : (mine ?? undefined);
  // Asked from the second day on, and again on another day if it had faded.
  const faded = !home.check || (home.check.result !== "understood" && home.check.day < day);
  const family = home.family && `${location.origin}${location.pathname}#/family/${home.family}`;
  return (
    <section className="at-home" aria-label={t.atHome}>
      <div className="one-head">
        <p className="one-day">{CARE[lang].day(day)}</p>
      </div>
      <Today plan={plan} day={day} flags={flags} lang={lang} />
      <HowIsIt
        feel={feel}
        lang={lang}
        onPick={(how) => (home.shares ? attempt(tell({ token, how })) : setMine(how))}
      />
      {feel === "worse" ? (
        <div className="one-worse" role="alert">
          <p>{t.worseNow}</p>
          <Signs plan={plan} lang={lang} />
          <p className="fine">{home.shares ? t.nurseSees : t.onlyYou}</p>
        </div>
      ) : (
        feel && <p className="fine">{home.shares ? t.nurseSees : t.onlyYou}</p>
      )}
      {home.talkedAt && !home.open.length && <p className="nurse-says">{t.talked}</p>}
      {/* Someone who feels worse needs to call, not a question. */}
      {day >= 2 &&
        (feel !== "worse" || checking === "open") &&
        checking !== "done" &&
        (faded || checking === "open") && (
          <Again
            plan={plan}
            lang={lang}
            onResult={(result) => {
              setChecking("open"); // it stays so they can read it
              if (home.shares) attempt(check({ token, result }));
            }}
            done={() => setChecking("done")}
          />
        )}
      <div className="at-home-family">
        <h3>{t.invite}</h3>
        <p>{t.inviteWhat}</p>
        {family ? (
          <div className="row-actions">
            <button
              className="ghost small"
              onClick={() =>
                navigator.clipboard.writeText(family).then(
                  () => setCopied(true),
                  () => setNote(UI[lang].copyFailed),
                )
              }
            >
              {copied ? UI[lang].copied : t.inviteCopy}
            </button>
            <a className="ghost small" href={family} target="_blank" rel="noreferrer">
              {t.inviteOpen}
            </a>
            <button className="ghost small" onClick={() => attempt(invite({ token, on: false }))}>
              {t.inviteStop}
            </button>
          </div>
        ) : (
          <button
            className="ghost small"
            onClick={() => {
              setCopied(false);
              attempt(invite({ token, on: true }));
            }}
          >
            {t.inviteGo}
          </button>
        )}
      </div>
      <div className="at-home-share">
        <p className="fine">
          {home.shares ? `${t.shareOn} ${t.kept}` : t.shareOff}{" "}
          <button className="link" onClick={() => attempt(share({ token, on: !home.shares }))}>
            {home.shares ? t.shareStop : t.shareStart}
          </button>
        </p>
      </div>
      {trouble}
      <details>
        <summary>{t.sheet}</summary>
        {children}
      </details>
    </section>
  );
}
