import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, mutation, query } from "./_generated/server";
import { TOPICS, type Lang, type Variant } from "./content";
import { hedra, VIDEO_MICROS_PER_SECOND, VOICE_MODEL, toMicros } from "./hedra";
import { LIMIT_MICROS } from "./jobs";
import { fail, requireAdmin } from "./lib";
import type { StartResult } from "./pipeline";
import { lang, resolution, variant } from "./schema";

const adminKey = v.string();
const LANGS: Lang[] = ["en", "es"];
const VARIANTS: Variant[] = ["main", "reteach"];

export const overview = query({
  args: { adminKey },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    const [budget, settings, jobs] = await Promise.all([
      ctx.db.query("budget").first(),
      ctx.db.query("settings").first(),
      ctx.db.query("jobs").order("desc").take(200),
    ]);
    const slots = [];
    for (const topic of TOPICS)
      for (const variant of VARIANTS)
        for (const lang of LANGS) {
          const script = topic.scripts[variant][lang];
          const mine = jobs.filter((j) => j.topicId === topic.id && j.variant === variant && j.lang === lang && j.script === script);
          const video = (r: string) => mine.find((j) => j.kind === "video" && j.resolution === r)?.state ?? null;
          slots.push({ topicId: topic.id, topic: topic.name.en, variant, lang, script, audio: mine.find((j) => j.kind === "audio")?.state ?? null, video540: video("540p"), video720: video("720p") });
        }
    return {
      generationOn: process.env.HEDRA_GENERATION === "on",
      limitMicros: LIMIT_MICROS,
      spentMicros: budget?.spentMicros ?? 0,
      reservedMicros: budget?.reservedMicros ?? 0,
      voiceEn: settings?.voiceEn ?? "",
      voiceEs: settings?.voiceEs ?? "",
      portraitUrl: settings?.portraitId ? await ctx.storage.getUrl(settings.portraitId) : null,
      slots,
      jobs: jobs.slice(0, 40).map((j) => ({
        id: j._id, label: j.label, kind: j.kind, resolution: j.resolution ?? null, state: j.state, estimateMicros: j.estimateMicros,
        costMicros: j.costMicros ?? null, costSource: j.costSource ?? null, etaAt: j.etaAt ?? null, submittedAt: j.submittedAt ?? null,
        webhookAt: j.webhookAt ?? null, readyAt: j.readyAt ?? null, durationMs: j.durationMs ?? null, error: j.error ?? null,
      })),
    };
  },
});

export const setVoices = mutation({
  args: { adminKey, voiceEn: v.string(), voiceEs: v.string() },
  handler: async (ctx, { adminKey, ...voices }) => {
    requireAdmin(adminKey);
    const row = await ctx.db.query("settings").first();
    if (row) await ctx.db.patch(row._id, voices);
    else await ctx.db.insert("settings", voices);
  },
});

/** Only for a result nobody could confirm, after looking at Hedra's own console. */
export const discard = mutation({
  args: { adminKey, id: v.id("jobs"), wasCharged: v.boolean() },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    const job = await ctx.db.get(args.id);
    if (job?.state !== "uncertain") return fail("NOT_UNCERTAIN");
    const budget = (await ctx.db.query("budget").first())!;
    const costMicros = args.wasCharged ? job.estimateMicros : 0;
    await ctx.db.patch(budget._id, { reservedMicros: Math.max(0, budget.reservedMicros - job.estimateMicros), spentMicros: budget.spentMicros + costMicros });
    await ctx.db.patch(job._id, { state: "failed", costMicros, costSource: "estimate", requestBody: undefined, error: "Discarded by hand" });
  },
});

export const resend = action({
  args: { adminKey, id: v.id("jobs") },
  handler: async (ctx, args): Promise<void> => {
    requireAdmin(args.adminKey);
    await ctx.runAction(internal.pipeline.resend, { id: args.id });
  },
});

export const makePortrait = action({
  args: { adminKey },
  handler: async (ctx, args): Promise<StartResult> => {
    requireAdmin(args.adminKey);
    return await ctx.runAction(internal.pipeline.startPortrait, {});
  },
});

export const makeClip = action({
  args: { adminKey, topicId: v.string(), variant, lang, resolution },
  handler: async (ctx, { adminKey, ...slot }): Promise<StartResult> => {
    requireAdmin(adminKey);
    return await ctx.runAction(internal.pipeline.startClip, slot);
  },
});

/** Free: wallet balance, voices and prices. Creates no job. */
export const inspect = action({
  args: { adminKey },
  handler: async (_ctx, args) => {
    requireAdmin(args.adminKey);
    const [balance, voices] = await Promise.all([
      hedra<Record<string, unknown>>("/balance"),
      hedra<{ data: { id: string; name?: string | null; labels?: Record<string, string>; preview_url?: string | null }[] }>(`/models/${VOICE_MODEL}/voices`),
    ]);
    if (!voices.ok) return fail(`${voices.error.code}: ${voices.error.message}`);
    const list = voices.data.data.map((x) => ({ id: x.id, name: x.name ?? x.id, labels: Object.values(x.labels ?? {}).join(", "), previewUrl: x.preview_url ?? null }));

    // Real price for every voice line; published per-second rate for the videos.
    let voiceMicros = 0;
    let seconds = 0;
    let voiceError: string | null = list.length ? null : "No voices listed";
    for (const topic of TOPICS)
      for (const variant of VARIANTS)
        for (const lang of LANGS) {
          const text = topic.scripts[variant][lang];
          seconds += text.split(/\s+/).length / 2.5;
          if (voiceError) continue;
          const quote = await hedra<{ cost: number }>(`/models/${VOICE_MODEL}/estimate`, { method: "POST", body: JSON.stringify({ input: { text, voice_id: list[0].id, language: lang } }) });
          if (quote.ok) voiceMicros += toMicros(quote.data.cost);
          else voiceError = `${quote.error.code}: ${quote.error.message}`;
        }
    return {
      balance: balance.ok ? JSON.stringify(balance.data) : `${balance.error.code}: ${balance.error.message}`,
      voices: list,
      voiceMicros: voiceError ? null : voiceMicros,
      voiceError,
      seconds: Math.round(seconds),
      video540Micros: Math.round(seconds * VIDEO_MICROS_PER_SECOND["540p"]),
      video720Micros: Math.round(seconds * VIDEO_MICROS_PER_SECOND["720p"]),
    };
  },
});
