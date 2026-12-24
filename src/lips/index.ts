/**
 * Alma's lips follow the real sound. A small free model (262 KB, once, only with the sound on) hears
 * the line in this browser, and align.ts matches what it heard with what we know she says. Nothing is
 * sent anywhere, and until it's ready her mouth follows the letters, as before.
 */
import type { Lang } from "../i18n";
import type { Mouth } from "../Puppet";
import { nowPlaying } from "../voice";
import { mouthOf, track, type Track } from "./mouth";
import type { VisemeModel } from "./visemeModel";

let model: Promise<VisemeModel> | null = null;
const tracks = new Map<string, Track | null>();
const whole = (url: string) => new URL(url, location.href).href;
const breath = () => new Promise((r) => setTimeout(r));

/** Hears a line before it's played. Call it as soon as its address is known. */
export async function hearLine(url: string, text: string, lang: Lang) {
  const key = whole(url);
  if (tracks.has(key)) return;
  tracks.set(key, null);
  try {
    const [{ parseVisemeModel }, { VisemeDetector }, { align, spell }, book] = await Promise.all([
      import("./visemeModel"),
      import("./visemeDetector"),
      import("./align"),
      lang === "en" ? import("./words.json").then((m) => m.default) : {},
    ]);
    model ??= fetch("/lips.bin").then(async (r) => {
      if (!r.ok) throw new Error("no lips");
      return parseVisemeModel(await r.arrayBuffer());
    });
    const [ears, bytes] = await Promise.all([model, fetch(url).then((r) => r.arrayBuffer())]);
    const sound = await new OfflineAudioContext(1, 1, ears.SR).decodeAudioData(bytes);
    const samples = sound.getChannelData(0);
    const events: { id: number; ms: number }[] = [];
    const ear = new VisemeDetector(ears, sound.sampleRate, 0, (e) => events.push(e));
    // Half a second at a time, so a slow phone never freezes.
    const step = Math.ceil(sound.sampleRate / 2);
    for (let i = 0; i < samples.length; i += step) {
      ear.push(samples.subarray(i, i + step));
      await breath();
    }
    ear.flush();
    const { HOP, WIN, SR } = ears;
    const found = align(ear.scores, spell(text, lang, book), (HOP / SR) * 1000, (WIN / 2 / SR) * 1000);
    tracks.set(key, track(found?.events ?? events, sound.duration * 1000, found?.words));
  } catch {
    model = null;
    tracks.delete(key);
  }
}

export const trackOf = (url: string | null | undefined) => (url && tracks.get(whole(url))) || null;

/** Her mouth right now, or null when no sound of hers is playing or we haven't heard it yet. */
export function lipsNow(): Mouth | null {
  const player = nowPlaying();
  if (!player || player.paused || player.ended) return null;
  const found = trackOf(player.src);
  return found ? mouthOf(found, player.currentTime * 1000) : null;
}
