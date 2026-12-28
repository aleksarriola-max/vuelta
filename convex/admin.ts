import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, mutation, query } from "./_generated/server";
import { TOPICS, type Lang, type Variant } from "./content";
import { hedra, VIDEO_MICROS_PER_SECOND, VOICE_MODEL, toMicros } from "./hedra";
import { LIMIT_MICROS } from "./jobs";
import { fail, requireAdmin } from "./lib";
import { SHOWCASE } from "./showcaseScripts";
import type { StartResult } from "./pipeline";
import { lang, nurse, resolution, variant } from "./schema";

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
    const slot = async (
      topicId: string,
      topic: string,
      variant: Variant,
      lang: Lang,
      script: string,
      showcase: boolean,
    ) => {
      const mine = jobs.filter(
        (j) =>
          j.topicId === topicId &&
          j.variant === variant &&
          j.lang === lang &&
          j.script === script &&
          !j.retiredAt,
      );
      const video = async (r: string) => {
        const j = mine.find((x) => x.kind === "video" && x.resolution === r);
        return j
          ? {
              id: j._id,
              state: j.state,
              approved: !!j.approvedAt,
              url: j.storageId ? await ctx.storage.getUrl(j.storageId) : null,
            }
          : null;
      };
      return {
        topicId,
        topic,
        variant,
        lang,
        script,
        showcase,
        audio: mine.find((j) => j.kind === "audio")?.state ?? null,
        video540: await video("540p"),
        video720: await video("720p"),
      };
    };
    const slots = [];
    for (const s of SHOWCASE)
      slots.push(await slot(s.id, `Showcase: ${s.title}`, "main", "en", s.script, true));
    for (const topic of TOPICS)
      for (const variant of VARIANTS)
        for (const lang of LANGS)
          slots.push(await slot(topic.id, topic.name.en, variant, lang, topic.scripts[variant][lang], false));
    return {
      generationOn: process.env.HEDRA_GENERATION === "on",
      limitMicros: LIMIT_MICROS,
      spentMicros: budget?.spentMicros ?? 0,
      reservedMicros: budget?.reservedMicros ?? 0,
      voiceEn: settings?.voiceEn ?? "",
      voiceEs: settings?.voiceEs ?? "",
      nurse: settings?.nurse ? { name: settings.nurse.name, speaks: settings.nurse.speaks } : null,
      portraitUrl: settings?.portraitId ? await ctx.storage.getUrl(settings.portraitId) : null,
      slots,
      jobs: jobs.slice(0, 40).map((j) => ({
        id: j._id,
        label: j.label,
        kind: j.kind,
        resolution: j.resolution ?? null,
        state: j.state,
        estimateMicros: j.estimateMicros,
        retired: !!j.retiredAt,
        costMicros: j.costMicros ?? null,
        costSource: j.costSource ?? null,
        etaAt: j.etaAt ?? null,
        submittedAt: j.submittedAt ?? null,
        webhookAt: j.webhookAt ?? null,
        readyAt: j.readyAt ?? null,
        durationMs: j.durationMs ?? null,
        error: j.error ?? null,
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

/** Where the studio sends the nurse's recording. */
export const sampleUploadUrl = mutation({
  args: { adminKey },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Only with the nurse's permission, which the studio asks for and this call requires. */
export const cloneNurse = action({
  args: { adminKey, sampleId: v.id("_storage"), nurse, agreed: v.literal(true) },
  handler: async (ctx, args): Promise<StartResult> => {
    requireAdmin(args.adminKey);
    const name = args.nurse.name.trim().slice(0, 40);
    if (!name) return fail("NAME_IS_MISSING");
    return await ctx.runAction(internal.pipeline.startNurseVoice, {
      sampleId: args.sampleId,
      nurse: { ...args.nurse, name },
    });
  },
});

/** She changed her mind: her voice is unset and every clip that used it is withdrawn at once. */
export const forgetNurse = mutation({
  args: { adminKey },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    const settings = await ctx.db.query("settings").first();
    const voiceId = settings?.nurse?.voiceId;
    if (!settings || !voiceId) return;
    await ctx.db.patch(settings._id, { nurse: undefined, voiceEn: undefined, voiceEs: undefined });
    const ready = await ctx.db
      .query("jobs")
      .withIndex("by_state", (q) => q.eq("state", "ready"))
      .collect();
    for (const j of ready)
      if (!j.retiredAt && (j.voiceId === voiceId || j.cacheKey.includes(voiceId)))
        await ctx.db.patch(j._id, { retiredAt: Date.now(), approvedAt: undefined });
  },
});

/** Someone on the team watched this clip from start to end. */
export const approve = mutation({
  args: { adminKey, id: v.id("jobs"), approved: v.boolean() },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    const job = await ctx.db.get(args.id);
    if (job?.kind !== "video" || job.state !== "ready" || job.retiredAt) return fail("NOT_A_FINISHED_VIDEO");
    await ctx.db.patch(job._id, { approvedAt: args.approved ? Date.now() : undefined });
  },
});

/**
 * Sets finished work aside so it can be made again. Making it again costs
 * money and goes through the same limit; this step alone buys nothing.
 */
export const retire = mutation({
  args: {
    adminKey,
    what: v.union(v.literal("portrait"), v.literal("video"), v.literal("voice")),
    id: v.optional(v.id("jobs")),
  },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    const now = Date.now();
    if (args.what === "portrait") {
      const ready = await ctx.db
        .query("jobs")
        .withIndex("by_slot", (q) => q.eq("kind", "portrait"))
        .collect();
      for (const j of ready)
        if (j.state === "ready" && !j.retiredAt) await ctx.db.patch(j._id, { retiredAt: now });
      return;
    }
    const job = args.id ? await ctx.db.get(args.id) : null;
    if (job?.kind !== "video" || job.state !== "ready") return fail("NOT_A_FINISHED_VIDEO");
    if (args.what === "video") return void (await ctx.db.patch(job._id, { retiredAt: now }));
    // A new voice makes every video that used the old one wrong.
    for (const kind of ["audio", "video"] as const) {
      const rows = await ctx.db
        .query("jobs")
        .withIndex("by_slot", (q) =>
          q.eq("kind", kind).eq("topicId", job.topicId).eq("variant", job.variant).eq("lang", job.lang),
        )
        .collect();
      if (rows.some((j) => j.state !== "ready" && j.state !== "failed")) return fail("WAIT_FOR_RUNNING_JOBS");
      for (const j of rows)
        if (j.state === "ready" && !j.retiredAt) await ctx.db.patch(j._id, { retiredAt: now });
    }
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
    await ctx.db.patch(budget._id, {
      reservedMicros: Math.max(0, budget.reservedMicros - job.estimateMicros),
      spentMicros: budget.spentMicros + costMicros,
    });
    await ctx.db.patch(job._id, {
      state: "failed",
      costMicros,
      costSource: "estimate",
      requestBody: undefined,
      error: "Discarded by hand",
    });
  },
});

export const resend = action({
  args: { adminKey, id: v.id("jobs") },
  handler: async (ctx, args): Promise<void> => {
    requireAdmin(args.adminKey);
    await ctx.runAction(internal.pipeline.resend, { id: args.id });
  },
});

/** Alma, our own character. Her picture ships with the site, so using her costs nothing. */
export const useAlma = action({
  args: { adminKey },
  handler: async (ctx, args): Promise<void> => {
    requireAdmin(args.adminKey);
    const picture = await fetch(`${process.env.CONVEX_SITE_URL}/felt/alma.png`);
    if (!picture.ok || !picture.headers.get("content-type")?.startsWith("image/"))
      return fail("ALMAS_PICTURE_IS_MISSING");
    const portraitId = await ctx.storage.store(await picture.blob());
    await ctx.runMutation(internal.admin.setPortrait, { portraitId });
  },
});

export const setPortrait = internalMutation({
  args: { portraitId: v.id("_storage") },
  handler: async (ctx, args) => {
    const row = await ctx.db.query("settings").first();
    if (row) await ctx.db.patch(row._id, args);
    else await ctx.db.insert("settings", args);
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
      hedra<{
        data: {
          id: string;
          name?: string | null;
          labels?: Record<string, string>;
          preview_url?: string | null;
        }[];
      }>(`/models/${VOICE_MODEL}/voices`),
    ]);
    if (!voices.ok) return fail(`${voices.error.code}: ${voices.error.message}`);
    const list = voices.data.data.map((x) => ({
      id: x.id,
      name: x.name ?? x.id,
      labels: Object.values(x.labels ?? {}).join(", "),
      previewUrl: x.preview_url ?? null,
    }));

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
          const quote = await hedra<{ cost: number }>(`/models/${VOICE_MODEL}/estimate`, {
            method: "POST",
            body: JSON.stringify({ input: { text, voice_id: list[0].id, language: lang } }),
          });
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
