import { query } from "./_generated/server";
import { TOPICS } from "./content";

/** Real people only: demo visitors and simulated answers are never counted. */
export const publicTest = query({
  args: {},
  handler: async (ctx) => {
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_kind_finished", (q) => q.eq("kind", "test").gt("finishedAt", 0))
      .take(500);
    let first = 0;
    let after = 0;
    for (const s of sessions) {
      first += s.statuses.filter((x) => x === "understood").length;
      after += s.statuses.filter((x) => x === "understood" || x === "recovered").length;
    }
    return { people: sessions.length, topics: sessions.length * TOPICS.length, first, after };
  },
});

/** A real generation, without ids or links, so a visitor can see how it went. */
export const publicJob = query({
  args: {},
  handler: async (ctx) => {
    const jobs = await ctx.db
      .query("jobs")
      .withIndex("by_state", (q) => q.eq("state", "ready"))
      .order("desc")
      .take(100);
    const job = jobs.find((j) => j.kind === "video" && !j.retiredAt && j.submittedAt && j.readyAt);
    if (!job) return null;
    return {
      label: job.label,
      model: job.model,
      resolution: job.resolution ?? null,
      durationMs: job.durationMs ?? null,
      estimateMicros: job.estimateMicros,
      costMicros: job.costSource === "hedra" ? (job.costMicros ?? null) : null,
      submittedAt: job.submittedAt!,
      webhookAt: job.webhookAt ?? null,
      readyAt: job.readyAt!,
    };
  },
});
