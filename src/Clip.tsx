import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useMemo, useState } from "react";
import type { Lang, Strings } from "./i18n";
import { ClipVideo } from "./ClipVideo";
import { Presenter } from "./Presenter";
import { setVoice } from "./voice";

/** Short phrases, each shown for a share of the clip that matches its length. */
function phrases(script: string) {
  const parts = script.match(/[^.?!,:]+[.?!,:]+/g)?.map((p) => p.trim()) ?? [script];
  const lines: string[] = [];
  for (const p of parts) {
    const last = lines[lines.length - 1];
    if (last && !/[.?!]$/.test(last) && last.length + p.length < 44) lines[lines.length - 1] = `${last} ${p}`;
    else lines.push(p);
  }
  const total = lines.reduce((n, l) => n + l.length, 0);
  let sum = 0;
  return lines.map((text) => ({ text, until: (sum += text.length) / total }));
}

export function Clip({
  script,
  topicId,
  second,
  videoUrl,
  nurseVoice,
  lang,
  t,
  onEnded,
}: {
  script: string;
  topicId: string;
  second: boolean;
  videoUrl: string | null;
  nurseVoice: { name: string; speaks: Lang } | null;
  lang: Lang;
  t: Strings;
  onEnded: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const [at, setAt] = useState(0);
  const lent = useQuery(api.voice.speech.nurse, {});
  const lines = useMemo(() => phrases(script), [script]);
  if (!videoUrl || broken)
    return (
      <Presenter
        script={script}
        topicId={topicId}
        second={second}
        lang={lang}
        t={t}
        note={broken ? t.videoFailed : lent ? t.nurseVoice(lent.name, lent.speaks !== lang) : t.noVideo}
        onEnded={() => {}}
      />
    );
  const line = lines.find((l) => at < l.until) ?? lines[lines.length - 1];
  return (
    <figure className="clip">
      <ClipVideo
        src={videoUrl}
        play={lang === "es" ? "Ver el video de Alma" : "Play Alma's video"}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        // This clip has its own sound button. Whoever hears it also hears Alma's questions after it.
        onPlay={(e) => setVoice(!e.currentTarget.muted)}
        onVolumeChange={(e) => setVoice(!e.currentTarget.muted)}
        onEnded={onEnded}
        onError={() => setBroken(true)}
      />
      <figcaption className="caption" lang={lang}>
        {line.text}
      </figcaption>
      <p className="fine">
        {nurseVoice ? t.nurseVoice(nurseVoice.name, nurseVoice.speaks !== lang) : t.aiPresenter}
      </p>
    </figure>
  );
}
