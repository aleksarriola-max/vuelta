/**
 * Alma's ear and voice, through AssemblyAI.
 *
 * Ear: the patient's browser streams the microphone straight to AssemblyAI
 * with a short-lived pass. The key stays here and the sound never reaches us.
 * Voice: only sentences the team wrote can be spoken. Each one is made once
 * and kept, so the same line is never paid for twice.
 */
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  query,
  type ActionCtx,
} from "../_generated/server";
import { CARE_TOPICS } from "../care/checks";
import { GUIDES } from "../care/guides";
import { TOPICS, type Lang } from "../content";
import { SHEET } from "../crew/sheet";
import { fail, limitEach, limitPerDay, limitPerMinute, sessionByToken } from "../lib";
import { lang } from "../schema";
import { FOLLOW_UPS, LINES, OPEN_QUESTIONS } from "./lines";
import { louder } from "./louder";

const TOKEN_URL = "https://token.assemblyai.com/v1/token";
const SOCKET_URL = "wss://streaming.assemblyai.com/v3/ws";
const VOICE_URL = "https://tts.us.assemblyai.com/v1/speech";
const VOICES = { en: ["aai-darla", "English"], es: ["aai-malvina", "Spanish"] } as const;
/** Measured on 31 lines: the English voice peaks at 0.38 of full volume, the Spanish one at 0.59. */
const STEPS: Record<string, number> = { "aai-darla": 5 };
const stepsFor = (voice: string) => STEPS[voice] ?? 3;

/**
 * Words the transcriber should expect. Every right word is listed with its
 * wrong twin, so the hint can't nudge a patient toward the right answer.
 */
export const EXPECT = [
  ...["keep it dry", "get it wet", "pat dry", "rub it", "stitches", "infected", "normal", "pus", "redness"],
  ...["call the clinic", "wait until Tuesday", "call now", "call later", "fever", "swelling"],
  ...["no la mojo", "la mojo", "mantenerla seca", "la lavo", "toques suaves", "la froto", "puntos"],
  ...["infectada", "es normal", "llamo a la clínica", "me espero", "llamo ahora", "llamo después", "fiebre"],
];

const wordsOf = (x: unknown, of: Lang, into: Set<string>) => {
  if (!x || typeof x !== "object") return into;
  for (const [k, y] of Object.entries(x))
    if (k === of && typeof y === "string") into.add(y);
    else wordsOf(y, of, into);
  return into;
};
const WRITTEN = [TOPICS, CARE_TOPICS, GUIDES, SHEET, LINES, FOLLOW_UPS, OPEN_QUESTIONS];
export const APPROVED = { en: wordsOf(WRITTEN, "en", new Set()), es: wordsOf(WRITTEN, "es", new Set()) };
export const isWritten = (text: string, of: Lang) => APPROVED[of].has(text);

/**
 * A real person who lent her voice, in writing or on tape: NURSE_VOICE is
 * "voice id|her first name|the language she speaks". The clone is made by hand
 * in AssemblyAI's console, from her own recording. Without it, or when she
 * takes it back, Alma uses a voice from the library.
 */
export function lentVoice() {
  const [id, name, speaks] = (process.env.NURSE_VOICE ?? "").split("|").map((x) => x.trim());
  return id && name && (speaks === "en" || speaks === "es") ? { id, name, speaks: speaks as Lang } : null;
}
/** Who lent her voice, so the patient always knows whose it is. Never the voice's id. */
export const nurse = query({
  args: {},
  handler: async () => {
    const lent = process.env.ASSEMBLYAI_API_KEY ? lentVoice() : null;
    return lent && { name: lent.name, speaks: lent.speaks };
  },
});
/** When she takes her voice back, what was made with it goes too. */
export const forgetVoice = internalMutation({
  args: {},
  handler: async (ctx) => {
    const kept = [VOICES.en[0] as string, VOICES.es[0], lentVoice()?.id ?? ""].filter(Boolean).sort();
    // Every line starts with its voice, so whatever sits between the voices we keep has to go.
    for (let i = 0; i <= kept.length; i++) {
      const rows = await ctx.db
        .query("voiceLines")
        .withIndex("by_key", (q) => {
          const after = q.gt("key", i ? `${kept[i - 1]}}` : "");
          return i < kept.length ? after.lt("key", `${kept[i]}|`) : after;
        })
        .take(200);
      for (const row of rows) {
        await ctx.storage.delete(row.storageId);
        await ctx.db.delete(row._id);
      }
    }
  },
});

export const ready = query({ args: {}, handler: async () => !!process.env.ASSEMBLYAI_API_KEY });

/** Caps what a public demo can spend. */
export const allow = internalMutation({
  args: { what: v.union(v.literal("ear"), v.literal("voice")), token: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const s = a.token ? await sessionByToken(ctx, a.token) : null;
    if (a.token && !s) fail("SESSION_NOT_FOUND");
    // A phone on a board listens a few times a minute. The practice page, which has no board, shares a small part.
    if (a.what === "ear") {
      if (s) await limitEach(ctx, "ear", s._id, 8);
      else {
        await limitPerMinute(ctx, "practice ear", 8);
        await limitPerDay(ctx, "practice ear", 120);
      }
    }
    await limitPerMinute(ctx, a.what, a.what === "ear" ? 40 : 30);
    await limitPerDay(ctx, a.what, a.what === "ear" ? 600 : 400);
  },
});

/**
 * The service opens only so many sessions a minute: five on a free account.
 * When a whole ward answers at once, starts are handed out here. The phone is
 * already recording by then, so a patient can speak and the words catch up.
 */
const PER_MINUTE = 5;
const WINDOW_MS = 61_000; // a second more than a minute, because two clocks are involved
const LONGEST_WAIT_MS = 40_000;
export const queue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const most = Math.min(500, Number(process.env.ASSEMBLYAI_SESSIONS_PER_MINUTE) || PER_MINUTE);
    const now = Date.now();
    for (const old of await ctx.db
      .query("earStarts")
      .withIndex("by_at", (q) => q.lt("at", now - WINDOW_MS))
      .take(50))
      await ctx.db.delete(old._id);
    const taken = await ctx.db.query("earStarts").withIndex("by_at").order("desc").take(most);
    const at = taken.length < most ? now : Math.max(now, taken[most - 1].at + WINDOW_MS);
    if (at - now > LONGEST_WAIT_MS) return null;
    await ctx.db.insert("earStarts", { at });
    return at - now;
  },
});

/** A pass that opens one short listening session. Null means: use the browser's own ear. */
export const pass = action({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, a): Promise<string | null> => {
    const key = process.env.ASSEMBLYAI_API_KEY;
    if (!key) return null;
    await ctx.runMutation(internal.voice.speech.allow, { what: "ear", token: a.token });
    const wait = await ctx.runMutation(internal.voice.speech.queue, {});
    if (wait === null) return null;
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { authorization: key, "content-type": "application/json" },
      body: JSON.stringify({
        product: "streaming",
        expires_in_seconds: 60,
        max_session_duration_seconds: 75,
        access: {
          tts: { enabled: false },
          llm_gateway: { enabled: false },
          speech_to_speech: { enabled: false },
        },
      }),
    }).catch(() => null);
    if (!res?.ok) {
      console.warn("AssemblyAI pass:", res?.status ?? "no answer");
      return null;
    }
    const { token } = (await res.json()) as { token?: string };
    if (!token) return null;
    // No language is set on purpose: that is what lets it follow a mix of English and Spanish.
    return `${SOCKET_URL}?${new URLSearchParams({
      token,
      speech_model: "assemblyai-stt-3-7-realtime-agent",
      sample_rate: "16000",
      voice_focus: "near-field",
      keyterms_prompt: JSON.stringify(EXPECT),
    })}`;
  },
});

export const spoken = internalQuery({
  args: { key: v.string() },
  handler: async (ctx, a) => {
    const row = await ctx.db
      .query("voiceLines")
      .withIndex("by_key", (q) => q.eq("key", a.key))
      .first();
    return row ? await ctx.storage.getUrl(row.storageId) : null;
  },
});

export const keep = internalMutation({
  args: { key: v.string(), storageId: v.id("_storage"), raised: v.number() },
  handler: async (ctx, a) => {
    const twin = await ctx.db
      .query("voiceLines")
      .withIndex("by_key", (q) => q.eq("key", a.key))
      .first();
    // Two phones asked for the same new line at once. One copy is enough.
    if (twin?.raised === a.raised) {
      await ctx.storage.delete(a.storageId);
      return twin.storageId;
    }
    if (twin) {
      await ctx.storage.delete(twin.storageId);
      await ctx.db.patch(twin._id, a);
    } else await ctx.db.insert("voiceLines", a);
    return a.storageId;
  },
});

/** Where to hear a written line. Null means: use the browser's own voice. */
export const say = action({
  args: { text: v.string(), lang },
  handler: async (ctx, a): Promise<string | null> => {
    const key = process.env.ASSEMBLYAI_API_KEY;
    if (!key || !isWritten(a.text, a.lang)) return null;
    const [alma, language] = VOICES[a.lang];
    const lent = lentVoice()?.id;
    // If her voice doesn't answer (it expires after 60 days), Alma's own does.
    return (
      (lent && (await spokenBy(ctx, key, lent, language, a.text))) ||
      (await spokenBy(ctx, key, alma, language, a.text))
    );
  },
});

async function spokenBy(ctx: ActionCtx, key: string, voice_id: string, language: string, text: string) {
  const have = await ctx.runQuery(internal.voice.speech.spoken, { key: `${voice_id}|${language}|${text}` });
  if (have) return have;
  await ctx.runMutation(internal.voice.speech.allow, { what: "voice" });
  const storageId = await record(ctx, key, voice_id, language, text);
  return storageId && (await ctx.storage.getUrl(storageId));
}

async function record(ctx: ActionCtx, key: string, voice_id: string, language: string, text: string) {
  const res = await fetch(VOICE_URL, {
    method: "POST",
    headers: { authorization: key, "content-type": "application/json" },
    body: JSON.stringify({ text, voice_id, language, encoding: "mp3", stream: false }),
  }).catch(() => null);
  if (!res?.ok || !res.headers.get("content-type")?.startsWith("audio/")) {
    console.warn("AssemblyAI voice:", res?.status ?? "no answer");
    return null;
  }
  return await raise(ctx, `${voice_id}|${language}|${text}`, await res.blob());
}

async function raise(ctx: ActionCtx, key: string, sound: Blob) {
  const raised = stepsFor(key.split("|")[0]);
  const loud = louder(new Uint8Array(await sound.arrayBuffer()), raised);
  const storageId = await ctx.storage.store(new Blob([loud as BlobPart], { type: "audio/mpeg" }));
  return await ctx.runMutation(internal.voice.speech.keep, { key, storageId, raised });
}

/**
 * Alma learns her lines before anyone arrives, so nobody waits for her first word. All of them, in both
 * languages, are about 70,000 letters: one dollar, once. It goes slowly, so patients keep their share
 * of the service, and rests when the service says no.
 */
const AT_ONCE = 4;
const BETWEEN_MS = 30_000;
const REST_MS = 5 * 60_000;
const MOST_RESTS = 6;
export const REHEARSALS_A_DAY = 1500;
export const unsaid = internalQuery({
  args: { from: v.number() },
  handler: async (ctx, a) => {
    const lines = (["en", "es"] as const).flatMap((l) => {
      const [alma, language] = VOICES[l];
      return [...APPROVED[l]].map((text) => ({ voice: lentVoice()?.id ?? alma, language, text }));
    });
    const next: ((typeof lines)[number] & { quiet: Id<"_storage"> | null })[] = [];
    let at = a.from;
    // A hundred looks at a time, so checking a finished list stays cheap.
    for (const end = Math.min(lines.length, at + 100); at < end && next.length < AT_ONCE; at++) {
      const line = lines[at];
      const have = await ctx.db
        .query("voiceLines")
        .withIndex("by_key", (q) => q.eq("key", `${line.voice}|${line.language}|${line.text}`))
        .first();
      if (have?.raised !== stepsFor(line.voice)) next.push({ ...line, quiet: have?.storageId ?? null });
    }
    return { next, at: at < lines.length ? at : null };
  },
});
export const allowRehearsal = internalMutation({
  args: {},
  handler: async (ctx) => await limitPerDay(ctx, "voice rehearsal", REHEARSALS_A_DAY),
});
export const rehearse = internalAction({
  args: { from: v.optional(v.number()), rests: v.optional(v.number()) },
  handler: async (ctx, a): Promise<void> => {
    const key = process.env.ASSEMBLYAI_API_KEY;
    if (!key) return;
    const from = a.from ?? 0;
    const { next, at } = await ctx.runQuery(internal.voice.speech.unsaid, { from });
    let paid = false;
    for (const line of next) {
      // A line from before we raised the volume only needs that.
      const quiet = line.quiet && (await ctx.storage.get(line.quiet));
      if (quiet) {
        await raise(ctx, `${line.voice}|${line.language}|${line.text}`, quiet);
        continue;
      }
      await ctx.runMutation(internal.voice.speech.allowRehearsal, {});
      paid = true;
      if (await record(ctx, key, line.voice, line.language, line.text)) continue;
      const rests = (a.rests ?? 0) + 1;
      if (rests <= MOST_RESTS)
        await ctx.scheduler.runAfter(REST_MS, internal.voice.speech.rehearse, { from, rests });
      return;
    }
    if (at !== null)
      await ctx.scheduler.runAfter(paid ? BETWEEN_MS : 1_000, internal.voice.speech.rehearse, { from: at });
  },
});
