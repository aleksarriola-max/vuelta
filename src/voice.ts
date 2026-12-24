import type { Lang } from "./i18n";

type Say = (a: { text: string; lang: Lang }) => Promise<string | null>;
type Pass = (a: { token?: string }) => Promise<string | null>;
let on = false;
let cloud: { say: Say; pass: Pass } | null = null;
let player: HTMLAudioElement | null = null;
let turn = 0;
const urls = new Map<string, Promise<string | null>>();
const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA";

/** Set once by the app when the server has a voice and an ear to offer. */
export const connectVoice = (c: typeof cloud) => {
  cloud = c;
};
export const cloudPass = () => cloud?.pass ?? null;
export const hasVoice = () => !!cloud || "speechSynthesis" in window;

/** Follows the sound button on the clip: Alma only talks if the patient turned her on. */
export const setVoice = (value: boolean) => {
  on = value;
  if (!value) return hush();
  // Phones let a page play sound later only if it played something during a tap.
  player ??= new Audio();
  player.src = SILENCE;
  player.play().catch(() => {});
};
export const voiceOn = () => on;
/** What is sounding, if anything ever has. Doesn't make a player. */
export const nowPlaying = () => player;
export const audioPlayer = () => (player ??= new Audio());

/** Where to hear a written line, or null to fall back to the browser's voice. */
export function voiceOf(text: string, lang: Lang): Promise<string | null> {
  if (!cloud) return Promise.resolve(null);
  const key = `${lang}|${text}`;
  let url = urls.get(key);
  if (!url) {
    url = cloud.say({ text, lang }).catch(() => null);
    urls.set(key, url);
    void url.then((u) => {
      if (u) void import("./lips").then((m) => m.hearLine(u, text, lang));
      else urls.delete(key);
    });
  }
  return url;
}

/** Gets lines she may need next, one by one, so she answers without a wait. */
export async function haveReady(lines: string[], lang: Lang) {
  if (on) for (const line of lines) if (!(await voiceOf(line, lang))) return;
}

export function hush() {
  turn++;
  player?.pause();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/** Says written lines in order. `own` is the patient's own words: only the browser reads those back. */
export async function speak(lines: (string | null | undefined)[], lang: Lang, own = "") {
  if (!on) return;
  hush();
  const mine = turn;
  const all = lines.filter((l): l is string => !!l);
  const found = await Promise.all(all.map((l) => voiceOf(l, lang)));
  if (mine !== turn) return;
  if (all.length && found.every(Boolean)) {
    for (const url of found) {
      const a = audioPlayer();
      a.src = url!;
      const ended = new Promise((r) => (a.onended = a.onerror = r));
      if (
        !(await a.play().then(
          () => true,
          () => false,
        ))
      )
        return;
      await ended;
      if (mine !== turn) return;
    }
    return;
  }
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance([...all, own].join(" "));
  u.lang = lang === "es" ? "es-US" : "en-US";
  u.rate = 0.96;
  const match = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (match) u.voice = match;
  speechSynthesis.speak(u);
}
