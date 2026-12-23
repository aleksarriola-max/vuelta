/** Streams the microphone to AssemblyAI and reports the words so far. */
export type Ear = { stop(): Promise<string>; cancel(): void };
export class NoMicrophone extends Error {}

/** 0 for a quiet room, 1 for someone speaking up. */
export function loudness(sound: ArrayBuffer) {
  const s = new Int16Array(sound);
  let sum = 0;
  for (const x of s) sum += (x / 32768) ** 2;
  return Math.min(1, Math.sqrt(sum / (s.length || 1)) * 7);
}

export const canStream = () =>
  typeof navigator !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia &&
  typeof AudioWorkletNode !== "undefined" &&
  typeof WebSocket !== "undefined";

export async function openEar(
  getPass: () => Promise<string | null>,
  on: { text(words: string): void; lost(): void; level?(loud: number): void },
): Promise<Ear | null> {
  // Created before anything else: phones only allow it right after the tap.
  const audio = new AudioContext();
  let mic: MediaStream | null = null;
  let socket: WebSocket | null = null;
  let over = false;
  const hush = () => {
    mic?.getTracks().forEach((t) => t.stop());
    if (audio.state !== "closed") void audio.close();
  };
  const drop = () => {
    over = true;
    hush();
    socket?.close();
  };
  try {
    try {
      mic = await navigator.mediaDevices.getUserMedia({
        // The sound as it is. The service sets the room's noise aside by itself (voice_focus), and a
        // browser that also cleans it can eat the ends of words.
        audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      throw new NoMicrophone();
    }
    // Start recording before the line is open, so the first word isn't lost.
    const waiting: ArrayBuffer[] = [];
    await audio.audioWorklet.addModule("/ear-worklet.js");
    if (audio.state === "suspended") await audio.resume();
    const node = new AudioWorkletNode(audio, "ear");
    node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
      on.level?.(loudness(e.data));
      if (socket?.readyState === WebSocket.OPEN) socket.send(e.data);
      else if (!over) waiting.push(e.data);
    };
    const mute = audio.createGain();
    mute.gain.value = 0;
    audio.createMediaStreamSource(mic).connect(node).connect(mute).connect(audio.destination);

    const url = await getPass();
    if (!url) {
      drop();
      return null;
    }
    const turns = new Map<number, string>();
    const words = () =>
      [...turns.keys()]
        .sort((a, b) => a - b)
        .map((k) => turns.get(k)!.trim())
        .filter(Boolean)
        .join(" ");
    let ended = () => {};
    let opened = false; // a line that never opened isn't a lost one: the browser's ear takes over
    socket = new WebSocket(url);
    const line = socket;
    await new Promise<void>((ok, no) => {
      const late = setTimeout(() => no(new Error("late")), 6000);
      line.onopen = () => {
        clearTimeout(late);
        opened = true;
        for (const x of waiting.splice(0)) line.send(x);
        ok();
      };
      line.onmessage = (e) => {
        const m = JSON.parse(String(e.data));
        if (m.type === "Turn") {
          turns.set(m.turn_order, m.transcript ?? "");
          on.text(words());
        } else if (m.type === "Termination") ended();
      };
      line.onclose = () => {
        clearTimeout(late);
        no(new Error("closed"));
        ended();
        if (opened && !over) {
          drop();
          on.lost();
        }
      };
    });
    return {
      async stop() {
        if (over) return words();
        over = true;
        await new Promise((r) => setTimeout(r, 250)); // the end of the last word
        hush();
        if (line.readyState === WebSocket.OPEN) {
          await new Promise<void>((r) => {
            ended = r;
            setTimeout(r, 3000);
            line.send(JSON.stringify({ type: "Terminate" }));
          });
          line.close();
        }
        return words();
      },
      cancel: drop,
    };
  } catch (e) {
    drop();
    if (e instanceof NoMicrophone) throw e;
    return null;
  }
}
