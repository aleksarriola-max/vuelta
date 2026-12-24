/**
 * The voice we get is quiet, and a phone in a hospital room is not a quiet place. An MP3 keeps its volume
 * as a number inside each short frame, in steps of 1.5 decibels. Raising that number makes her louder
 * without decoding the sound or losing any of it.
 */
const KBPS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const RATES = [22050, 24000, 16000];

/** Only for the kind of file we ask for: one channel, 16 to 24 kHz. Anything else comes back untouched. */
export function louder(sound: Uint8Array, steps: number): Uint8Array {
  const out = sound.slice();
  let at = 0;
  while (at + 13 <= out.length) {
    const [a, b, c, d] = out.subarray(at, at + 4);
    const kbps = KBPS[c >> 4];
    const rate = RATES[(c >> 2) & 3];
    // MPEG-2, layer 3, no checksum, mono.
    if (a !== 0xff || b !== 0xf3 || !kbps || !rate || d >> 6 !== 3) return at ? out : sound;
    // The volume is eight bits, thirty bits after the header: two in one byte and six in the next.
    const i = at + 4 + 3;
    const gain = ((out[i] & 3) << 6) | (out[i + 1] >> 2);
    if (gain) {
      const more = Math.min(255, gain + steps);
      out[i] = (out[i] & ~3) | (more >> 6);
      out[i + 1] = (out[i + 1] & 3) | ((more & 63) << 2);
    }
    at += Math.floor((72_000 * kbps) / rate) + ((c >> 1) & 1);
  }
  return out;
}
