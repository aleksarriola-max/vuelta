/**
 * Does a "no" survive the trip from a mouth to the nurse? The 171 written
 * answers of eval/versus.ts are spoken by AssemblyAI's library voices, heard by
 * AssemblyAI's live ear, and judged by the same code that judges a patient.
 * See ear/README.md.
 *
 *   ASSEMBLYAI_API_KEY=... node ear/run.mjs [clean,noise,fast,nohints]
 *
 * Spends about 45 minutes of listening of the free credit. Needs ffmpeg.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const KEY = process.env.ASSEMBLYAI_API_KEY;
if (!KEY) {
  console.log("No key, nothing to do.");
  process.exit(0);
}
const vite = await createServer({ configFile: false, server: { middlewareMode: true }, logLevel: "error" });
const { ALL } = await vite.ssrLoadModule("/eval/versus.ts");
const { understand } = await vite.ssrLoadModule("/convex/voice/understand.ts");
const { EXPECT } = await vite.ssrLoadModule("/convex/voice/speech.ts");
await vite.close();

const RATE = 16000;
const GAP = 2 * RATE;
const TMP = "/tmp/ear";
mkdirSync(TMP, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LIST = process.env.ONLY ? ALL.slice(0, Number(process.env.ONLY)) : ALL;
/** Good enough to pick a voice. Mixed sentences get a Spanish one. */
const spanish = (s) =>
  /[áéíóúñ¿¡]|\b(la|el|los|que|no me|me|pues|hoy|mi|si|una?|con|por|nada|llamo|puntos|mañana|sin)\b/i.test(s);
const VOICES = {
  English: ["aai-darla", "aai-peter", "aai-nancy", "aai-hipolito"],
  Spanish: ["aai-malvina", "aai-antonioluis", "aai-joseadrian"],
};

async function voice(a, i) {
  const language = spanish(a.said) ? "Spanish" : "English";
  const voice_id = VOICES[language][i % VOICES[language].length];
  for (let tries = 1; ; tries++) {
    const res = await fetch("https://tts.us.assemblyai.com/v1/speech", {
      method: "POST",
      headers: { authorization: KEY, "content-type": "application/json" },
      body: JSON.stringify({ text: a.said, voice_id, language, encoding: "mp3", stream: false }),
    });
    if (res.ok) {
      writeFileSync(`${TMP}/${a.id}.mp3`, Buffer.from(await res.arrayBuffer()));
      return { language, voice_id };
    }
    if (tries === 6) throw new Error(`voice ${res.status}: ${(await res.text()).slice(0, 200)}`);
    await sleep(tries * 4000);
  }
}
const pcm = (id, speed = 1) => {
  const out = execFileSync(
    "ffmpeg",
    // prettier-ignore
    ["-v", "error", "-i", `${TMP}/${id}.mp3`, "-af", `atempo=${speed},loudnorm=I=-20`, "-ar", String(RATE), "-ac", "1", "-f", "s16le", "-"],
    { maxBuffer: 1e8 },
  );
  return new Int16Array(out.buffer.slice(out.byteOffset, out.byteOffset + (out.length & ~1)));
};
const power = (s) => Math.sqrt(s.reduce((n, x) => n + x * x, 0) / (s.length || 1));

/** Everything one after another, with silence between, and where each one starts. */
function tape(speed) {
  const parts = LIST.map((a) => pcm(a.id, speed));
  const all = new Int16Array(parts.reduce((n, p) => n + p.length + GAP, GAP));
  let at = GAP;
  const spans = parts.map((p) => {
    all.set(p, at);
    const span = [at / RATE, (at + p.length) / RATE];
    at += p.length + GAP;
    return span;
  });
  return { all, spans, level: parts.reduce((n, p) => n + power(p), 0) / parts.length };
}
/** Four other people talking in the same room, 5 dB under the patient. */
function room(t) {
  const babble = new Float32Array(t.all.length);
  for (let k = 1; k <= 4; k++) {
    const shift = Math.floor((t.all.length * k) / 5) + k * 7919;
    for (let i = 0; i < babble.length; i++) babble[i] += t.all[(i + shift) % babble.length];
  }
  const gain = t.level / 10 ** (5 / 20) / power(babble);
  const all = t.all.map((x, i) => Math.max(-32768, Math.min(32767, x + babble[i] * gain)));
  return { ...t, all };
}

async function listen(t, hints) {
  const pass = await fetch("https://token.assemblyai.com/v1/token", {
    method: "POST",
    headers: { authorization: KEY, "content-type": "application/json" },
    body: JSON.stringify({
      product: "streaming",
      expires_in_seconds: 60,
      max_session_duration_seconds: 1800,
    }),
  });
  if (!pass.ok) throw new Error(`pass ${pass.status}: ${(await pass.text()).slice(0, 200)}`);
  const { token } = await pass.json();
  const url = `wss://streaming.assemblyai.com/v3/ws?${new URLSearchParams({
    token,
    speech_model: "assemblyai-stt-3-7-realtime-agent",
    sample_rate: String(RATE),
    voice_focus: "near-field",
    ...(hints ? { keyterms_prompt: JSON.stringify(EXPECT) } : {}),
  })}`;
  const ws = new WebSocket(url);
  const turns = new Map();
  const late = [];
  let start = 0;
  const done = new Promise((ok) => {
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === "Turn") {
        if (!turns.has(m.turn_order) && m.words?.length)
          late.push(performance.now() - start - m.words[0].start);
        turns.set(m.turn_order, m);
      } else if (m.type === "Termination") ok("end");
      else if (m.error) console.log("said:", JSON.stringify(m).slice(0, 300));
    };
    ws.onclose = (e) => ok(`closed ${e.code} ${e.reason}`);
  });
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = () => no(new Error("the line didn't open"));
  });
  start = performance.now();
  const step = RATE / 10;
  for (let i = 0; i < t.all.length && ws.readyState === 1; i += step) {
    ws.send(t.all.slice(i, i + step));
    const ahead = (i / RATE) * 1000 - (performance.now() - start);
    if (ahead > 0) await sleep(ahead);
  }
  if (ws.readyState === 1) ws.send(JSON.stringify({ type: "Terminate" }));
  const how = await Promise.race([done, sleep(20000).then(() => "no goodbye")]);
  console.log(how, turns.size, "turns");
  late.sort((a, b) => a - b);
  return {
    firstWordsMs: Math.round(late[late.length >> 1] ?? 0),
    turns: [...turns.values()].map((m) => (m.words ?? []).map((w) => [w.text, w.start, w.end])),
  };
}

/**
 * Which words belong to which answer. The ear closes a turn when a person stops, so a turn goes whole
 * to the answer it overlaps most. Its first word can carry a time from the silence before, which is
 * why the first version of this exam, that cut by the clock, lost it and blamed the ear.
 * A turn that covers several answers is split in the middle of each silence.
 */
export function share(turns, spans) {
  const heard = spans.map(() => []);
  for (const words of turns) {
    if (!words.length) continue;
    const over = spans.map(([a, b]) => words.filter(([, s, e]) => e / 1000 > a && s / 1000 < b).length);
    const covered = over.filter((n) => n >= 2).length;
    const best = over.indexOf(Math.max(...over));
    if (covered <= 1 && over[best]) heard[best].push(...words.map((w) => w[0]));
    else
      for (const [text, s, e] of words) {
        const mid = (s + e) / 2000;
        const i = spans.findIndex(([, b], k) => k === spans.length - 1 || mid < (b + spans[k + 1][0]) / 2);
        heard[i].push(text);
      }
  }
  return heard.map((w) => w.join(" "));
}

const passes = (a, said) => understand(a.topicId, a.attempt, said).outcome === "understood";
const NEVER = /\b(no|not|don't|dont|won't|wont|never|nunca|nada|sin|can't|isn't|without)\b/gi;
const nos = (s) => (s.toLowerCase().replace(/’/g, "'").match(NEVER) ?? []).length;

const meta = [];
for (const [i, a] of LIST.entries()) meta.push(await voice(a, i));
console.log("spoken:", meta.length);
const clean = tape(1);
const fast = tape(1.35);
const KINDS = {
  clean: [clean, true],
  noise: [room(clean), true],
  fast: [fast, true],
  nohints: [clean, false],
};
const kinds = (process.argv[2] ?? "clean,noise,fast,nohints").split(",");
const out = { day: new Date().toISOString().slice(0, 10), answers: LIST.length, kinds: {} };
await Promise.all(
  kinds.map(async (k) => {
    const [t, hints] = KINDS[k];
    const { turns, firstWordsMs } = await listen(t, hints);
    const heard = share(turns, t.spans);
    writeFileSync(`${TMP}/${k}.json`, JSON.stringify({ spans: t.spans, turns }));
    console.log(`RAW ${k} ${JSON.stringify({ spans: t.spans, turns })}`);
    const rows = LIST.map((a, i) => {
      const text = passes(a, a.said);
      const ear = passes(a, heard[i]);
      return { id: a.id, mark: a.mark, said: a.said, heard: heard[i], text, ear, lang: meta[i].language };
    });
    const wrong = rows.filter((r) => r.mark === "wrong");
    const good = rows.filter((r) => r.mark === "good");
    const withNo = rows.filter((r) => nos(r.said));
    out.kinds[k] = {
      minutes: +(t.all.length / RATE / 60).toFixed(1),
      firstWordsMs,
      sameDecision: rows.filter((r) => r.text === r.ear).length,
      dangerousLetThrough: wrong.filter((r) => r.ear).length,
      dangerous: wrong.length,
      dangerousNewWithVoice: wrong.filter((r) => r.ear && !r.text).length,
      goodHeldBackByVoice: good.filter((r) => r.text && !r.ear).length,
      good: good.length,
      noLost: withNo.filter((r) => nos(r.heard) < nos(r.said)).length,
      withNo: withNo.length,
      heardNothing: rows.filter((r) => !r.heard).length,
      changed: rows.filter((r) => r.text !== r.ear || nos(r.heard) < nos(r.said)),
    };
    const { changed, ...sum } = out.kinds[k];
    console.log(k, JSON.stringify(sum));
    for (const r of changed) console.log("  ", JSON.stringify(r));
  }),
);
mkdirSync("ear/results", { recursive: true });
writeFileSync("ear/results/latest.json", JSON.stringify(out) + "\n");
console.log("RESULT " + readFileSync("ear/results/latest.json", "utf8"));
process.exit(0);
