/**
 * Small cloth sounds, made on the spot: no files to load. They only answer
 * something the person just did, never play by themselves, and one button
 * turns them off.
 */
let context: AudioContext | null = null;
const KEY = "vuelta-sound";
let on = true;
try {
  on = localStorage.getItem(KEY) !== "off";
} catch {
  // Storage can be blocked. Sound just starts on.
}
export const soundOn = () => on;
export function setSound(value: boolean) {
  on = value;
  try {
    localStorage.setItem(KEY, value ? "on" : "off");
  } catch {
    // Only this visit remembers it.
  }
  if (value) pull(0);
}

const ready = () => {
  if (!on || typeof AudioContext === "undefined") return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
};

/** Thread going through felt: a short brush of noise and a soft knock. */
function pull(after: number) {
  const c = ready();
  if (!c) return;
  const at = c.currentTime + after;
  const noise = c.createBufferSource();
  const buffer = c.createBuffer(1, c.sampleRate * 0.16, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  noise.buffer = buffer;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.4;
  band.frequency.setValueAtTime(900, at);
  band.frequency.exponentialRampToValueAtTime(2600, at + 0.14);
  const soft = c.createGain();
  soft.gain.value = 0.1;
  noise.connect(band).connect(soft).connect(c.destination);
  noise.start(at);
  tone(190, after + 0.1, 0.12, 0.16);
}

function tone(pitch: number, after: number, length: number, volume: number) {
  const c = ready();
  if (!c) return;
  const at = c.currentTime + after;
  const o = c.createOscillator();
  o.type = "triangle";
  o.frequency.value = pitch;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(volume, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + length + 0.05);
}

/** Three stitches and a small chord. A second explanation ends one step higher. */
export function sewn(second = false) {
  for (let i = 0; i < 3; i++) pull(0.35 + i * 0.5);
  for (const [i, p] of (second ? [392, 494, 659] : [330, 415, 494]).entries())
    tone(p, 1.95 + i * 0.09, 1.1, 0.07);
}
/** The cut opens. Cloth, not a buzzer: nobody is being told off. */
export function cutOpens() {
  pull(0.05);
  tone(147, 0.12, 0.35, 0.09);
}
