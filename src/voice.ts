import type { Lang } from "./i18n";

let on = false;
/** Follows the sound button on the clip: the nurse only talks if the patient turned her on. */
export const setVoice = (value: boolean) => {
  on = value;
};
export const voiceOn = () => on;
export function speak(text: string, lang: Lang) {
  if (!on || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "es" ? "es-US" : "en-US";
  u.rate = 0.96;
  const match = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (match) u.voice = match;
  speechSynthesis.speak(u);
}
