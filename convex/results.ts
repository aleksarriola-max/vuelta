import { query } from "./_generated/server";
import { TOPICS } from "./content";
import { SHOWCASE } from "./showcaseScripts";

/** The showcase clips a person watched and approved. Nothing else leaves here. */
export const showcase = query({
  args: {},
  handler: async (ctx) => {
    const shown = [];
    for (const s of SHOWCASE) {
      const jobs = await ctx.db
        .query("jobs")
        .withIndex("by_slot", (q) =>
          q.eq("kind", "video").eq("topicId", s.id).eq("variant", "main").eq("lang", "en"),
        )
        .order("desc")
        .take(20);
      const job = jobs.find(
        (j) => j.state === "ready" && j.approvedAt && !j.retiredAt && j.storageId && j.script === s.script,
      );
      const url = job && (await ctx.storage.getUrl(job.storageId!));
      if (url) shown.push({ id: s.id, title: s.title, script: s.script, url });
    }
    return shown;
  },
});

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

/** Every finished or failed video, summed up. Nothing here is typed in by hand. */
export const hedraBench = query({
  args: {},
  handler: async (ctx) => {
    const of = async (state: "ready" | "failed") =>
      (
        await ctx.db
          .query("jobs")
          .withIndex("by_state", (q) => q.eq("state", state))
          .take(500)
      ).filter((j) => j.kind === "video" && j.submittedAt);
    const [ready, failed] = [await of("ready"), await of("failed")];
    const at = (list: number[], share: number) =>
      list.length ? [...list].sort((a, b) => a - b)[Math.ceil(list.length * share) - 1] : null;
    const waits = ready.filter((j) => j.readyAt).map((j) => j.readyAt! - j.submittedAt!);
    const billed = ready.filter((j) => j.costSource === "hedra" && j.costMicros && j.durationMs);
    const seconds = billed.reduce((n, j) => n + j.durationMs! / 1000, 0);
    const spent = billed.reduce((n, j) => n + j.costMicros!, 0);
    return {
      made: ready.length,
      failed: failed.length,
      medianMs: at(waits, 0.5),
      p90Ms: at(waits, 0.9),
      microsPerSecond: seconds ? Math.round(spent / seconds) : null,

      billed: billed.length,
    };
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
