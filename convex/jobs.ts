import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { SHOWCASE, SHOWCASE_LIMIT_MICROS, showcaseOf } from "./showcaseScripts";
import { jobKind, lang, nurse, resolution, variant } from "./schema";

/** We stop here even though the wallet holds $10. */
export const LIMIT_MICROS = 8_000_000;

export const budgetRow = async (ctx: MutationCtx) => {
  const row = await ctx.db.query("budget").first();
  if (row) return row;
  const id = await ctx.db.insert("budget", { reservedMicros: 0, spentMicros: 0 });
  return (await ctx.db.get(id))!;
};

export const settings = internalQuery({
  args: {},
  handler: async (ctx) => await ctx.db.query("settings").first(),
});
export const get = internalQuery({
  args: { id: v.id("jobs") },
  handler: async (ctx, a) => await ctx.db.get(a.id),
});

export const findLive = internalQuery({
  args: { cacheKey: v.string() },
  handler: async (ctx, a) => {
    const rows = await ctx.db
      .query("jobs")
      .withIndex("by_cacheKey", (q) => q.eq("cacheKey", a.cacheKey))
      .order("desc")
      .take(20);
    return rows.find((r) => r.state !== "failed" && !r.retiredAt) ?? null;
  },
});

/** Remember that finished audio should continue into a video. */
export const chain = internalMutation({
  args: { id: v.id("jobs"), resolution },
  handler: async (ctx, a) => {
    const job = await ctx.db.get(a.id);
    if (job?.state === "ready") return "ready" as const;
    await ctx.db.patch(a.id, { chainVideo: a.resolution });
    return "waiting" as const;
  },
});

/**
 * The only door to spending. One transaction checks the cache, checks the
 * limit and sets the money aside, so two clicks at once cannot both pass.
 */
export const reserve = internalMutation({
  args: {
    kind: jobKind,
    cacheKey: v.string(),
    model: v.string(),
    label: v.string(),
    topicId: v.optional(v.string()),
    variant: v.optional(variant),
    lang: v.optional(lang),
    resolution: v.optional(resolution),
    script: v.optional(v.string()),
    chainVideo: v.optional(resolution),
    nurse: v.optional(nurse),
    sampleId: v.optional(v.id("_storage")),
    estimateMicros: v.number(),
    requestBody: v.string(),
  },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("jobs")
      .withIndex("by_cacheKey", (q) => q.eq("cacheKey", args.cacheKey))
      .collect();
    const live = rows.find((r) => r.state !== "failed" && !r.retiredAt);
    if (live) return { outcome: "exists" as const, id: live._id };
    if (!Number.isFinite(args.estimateMicros) || args.estimateMicros < 0) throw new Error("Bad estimate");
    const budget = await budgetRow(ctx);
    if (budget.reservedMicros + budget.spentMicros + args.estimateMicros > LIMIT_MICROS)
      return { outcome: "over_limit" as const };
    if (showcaseOf(args.topicId)) {
      // Retired and remade clips count too: their money is gone.
      let used = args.estimateMicros;
      for (const kind of ["audio", "video"] as const)
        for (const s of SHOWCASE) {
          const made = await ctx.db
            .query("jobs")
            .withIndex("by_slot", (q) => q.eq("kind", kind).eq("topicId", s.id))
            .collect();
          for (const j of made)
            used += j.state === "ready" || j.state === "failed" ? (j.costMicros ?? 0) : j.estimateMicros;
        }
      if (used > SHOWCASE_LIMIT_MICROS) return { outcome: "over_limit" as const };
    }
    await ctx.db.patch(budget._id, { reservedMicros: budget.reservedMicros + args.estimateMicros });
    const id = await ctx.db.insert("jobs", { ...args, state: "submitting", polls: 0 });
    return { outcome: "created" as const, id };
  },
});

export const submitted = internalMutation({
  args: { id: v.id("jobs"), hedraJobId: v.string(), etaAt: v.optional(v.number()) },
  handler: async (ctx, a) => {
    const job = await ctx.db.get(a.id);
    if (!job || job.hedraJobId || (job.state !== "submitting" && job.state !== "uncertain")) return;
    await ctx.db.patch(a.id, {
      state: "running",
      hedraJobId: a.hedraJobId,
      etaAt: a.etaAt,
      submittedAt: Date.now(),
      requestBody: undefined,
      error: undefined,
    });
    await ctx.scheduler.runAfter(15_000, internal.pipeline.check, { id: a.id, follow: true });
  },
});

export const uncertain = internalMutation({
  args: { id: v.id("jobs"), error: v.string() },
  handler: async (ctx, a) => {
    const job = await ctx.db.get(a.id);
    if (job?.state === "submitting") await ctx.db.patch(a.id, { state: "uncertain", error: a.error });
  },
});

export const progress = internalMutation({
  args: { id: v.id("jobs"), etaAt: v.optional(v.number()), follow: v.boolean() },
  handler: async (ctx, a) => {
    const job = await ctx.db.get(a.id);
    if (job?.state !== "running") return;
    const polls = job.polls + 1;
    await ctx.db.patch(a.id, { polls, ...(a.etaAt ? { etaAt: a.etaAt } : {}) });
    // After about two hours the five-minute sweep in crons.ts takes over.
    if (a.follow && polls < 120) {
      await ctx.scheduler.runAfter(Math.min(60_000, 15_000 + polls * 5_000), internal.pipeline.check, {
        id: a.id,
        follow: true,
      });
    }
  },
});

/** Settles the money exactly once, whichever of webhook, poll or sweep gets here first. */
export const finish = internalMutation({
  args: {
    id: v.id("jobs"),
    storageId: v.optional(v.id("_storage")),
    voiceId: v.optional(v.string()),
    durationMs: v.optional(v.number()),
    costMicros: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const job = await ctx.db.get(a.id);
    if (!job || job.state === "ready" || job.state === "failed") return false;
    const ok = a.storageId !== undefined || a.voiceId !== undefined;
    const charged = a.costMicros ?? (ok ? job.estimateMicros : 0);
    const budget = await budgetRow(ctx);
    await ctx.db.patch(budget._id, {
      reservedMicros: Math.max(0, budget.reservedMicros - job.estimateMicros),
      spentMicros: budget.spentMicros + charged,
    });
    await ctx.db.patch(a.id, {
      state: ok ? "ready" : "failed",
      storageId: a.storageId,
      voiceId: a.voiceId,
      sampleId: undefined,
      durationMs: a.durationMs,
      costMicros: charged,
      costSource: a.costMicros === undefined ? "estimate" : "hedra",
      readyAt: ok ? Date.now() : undefined,
      requestBody: undefined,
      error: a.error,
    });
    // The recording has done its work, or never will. Either way we don't keep it.
    if (job.sampleId) await ctx.storage.delete(job.sampleId);
    if (a.voiceId && job.nurse) {
      const mine = {
        voiceEn: a.voiceId,
        voiceEs: a.voiceId,
        nurse: { ...job.nurse, voiceId: a.voiceId, agreedAt: job._creationTime },
      };
      const settings = await ctx.db.query("settings").first();
      if (settings) await ctx.db.patch(settings._id, mine);
      else await ctx.db.insert("settings", mine);
    }
    if (ok && job.kind === "portrait") {
      const settings = await ctx.db.query("settings").first();
      if (settings) await ctx.db.patch(settings._id, { portraitId: a.storageId });
      else await ctx.db.insert("settings", { portraitId: a.storageId });
    }
    if (ok && job.kind === "audio" && job.chainVideo) {
      await ctx.scheduler.runAfter(0, internal.pipeline.startVideo, {
        topicId: job.topicId!,
        variant: job.variant!,
        lang: job.lang!,
        resolution: job.chainVideo,
      });
    }
    return true;
  },
});

export const savePublicKey = internalMutation({
  args: { publicKey: v.string() },
  handler: async (ctx, a) => {
    const row = await ctx.db.query("settings").first();
    if (row) await ctx.db.patch(row._id, { webhookPublicKey: a.publicKey });
    else await ctx.db.insert("settings", { webhookPublicKey: a.publicKey });
  },
});

/** Called only after the signature was checked. */
export const webhookArrived = internalMutation({
  args: { webhookId: v.string(), hedraJobId: v.string(), redelivery: v.boolean() },
  handler: async (ctx, a) => {
    const job = await ctx.db
      .query("jobs")
      .withIndex("by_hedraJobId", (q) => q.eq("hedraJobId", a.hedraJobId))
      .unique();
    if (!job) return "unknown_job" as const; // may have beaten our own save; Hedra will retry
    const seen = await ctx.db
      .query("webhookEvents")
      .withIndex("by_webhookId", (q) => q.eq("webhookId", a.webhookId))
      .unique();
    if (seen && !a.redelivery) return "duplicate" as const;
    if (!seen) await ctx.db.insert("webhookEvents", { webhookId: a.webhookId });
    if (job.state !== "running") return "settled" as const;
    await ctx.db.patch(job._id, { webhookAt: job.webhookAt ?? Date.now() });
    await ctx.scheduler.runAfter(0, internal.pipeline.check, { id: job._id, follow: false });
    return "accepted" as const;
  },
});

/** Safety net: re-check running jobs and surface submits that never answered. */
export const sweep = internalMutation({
  args: {},
  handler: async (ctx) => {
    const running = await ctx.db
      .query("jobs")
      .withIndex("by_state", (q) => q.eq("state", "running"))
      .take(50);
    for (const job of running)
      await ctx.scheduler.runAfter(0, internal.pipeline.check, { id: job._id, follow: false });
    const submitting = await ctx.db
      .query("jobs")
      .withIndex("by_state", (q) => q.eq("state", "submitting"))
      .take(50);
    for (const job of submitting) {
      if (Date.now() - job._creationTime > 5 * 60_000)
        await ctx.db.patch(job._id, { state: "uncertain", error: "No answer to the submit" });
    }
  },
});
