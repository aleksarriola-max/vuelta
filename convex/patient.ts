import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { topicsOf } from "./care/checks";
import { guideOf } from "./care/guides";
import type { Lang, Variant } from "./content";
import { fail, sessionByToken } from "./lib";
import { openQuestion } from "./voice/lines";

/**
 * The newest video a person has approved, whose words match today's script exactly.
 * If the script changed after the video was made, there is no match and the
 * patient reads the current words instead of hearing old ones.
 */
export async function findClip(ctx: QueryCtx, topicId: string, variant: Variant, lang: Lang, script: string) {
  const jobs = await ctx.db
    .query("jobs")
    .withIndex("by_slot", (q) =>
      q.eq("kind", "video").eq("topicId", topicId).eq("variant", variant).eq("lang", lang),
    )
    .order("desc")
    .take(50);
  const usable = jobs.filter(
    (j) => j.state === "ready" && j.approvedAt && !j.retiredAt && j.storageId && j.script === script,
  );
  return usable.find((j) => j.resolution === "720p") ?? usable[0] ?? null;
}

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const s = await sessionByToken(ctx, args.token);
    if (!s) return null;
    const topics = topicsOf(s.plan);
    const guide = guideOf(s.plan);
    const base = {
      kind: s.kind,
      patient: s.patient,
      lang: s.lang,
      statuses: s.statuses,
      topics: topics.map((t) => ({ id: t.id, name: t.name[s.lang] })),
      plan: guide.id,
      flags: s.flags ?? [],
      sourceUrl: guide.source.url,
    };
    if (s.phase === "done") {
      const answers = await ctx.db
        .query("answers")
        .withIndex("by_session", (q) => q.eq("sessionId", s._id))
        .take(topics.length * 2);
      // Their own right answers, for the sheet they take home. The words are deleted after a day.
      const said = topics.map((t) => {
        const a = answers.find((x) => x.topicId === t.id && x.correct && x.said);
        return a ? { text: a.said!, attempt: a.attempt } : null;
      });
      // For their receipt: the server's own times, never the phone's.
      return { ...base, step: null, said, finishedAt: s.finishedAt ?? null, calledAt: s.calledAt ?? null };
    }

    const topic = topics[s.topicIndex];
    // A doctor can choose to begin a part with the second explanation. Then the first one is the other way.
    const swapped = !!(await ctx.db.get(s.boardId))?.first?.includes(topic.id);
    const variant: Variant = (s.attempt === 1) !== swapped ? "main" : "reteach";
    const script = topic.scripts[variant][s.lang];
    const clip = await findClip(ctx, topic.id, variant, s.lang, script);
    const nurse = clip ? (await ctx.db.query("settings").first())?.nurse : undefined;
    const question = topic.questions[s.attempt - 1];
    return {
      ...base,
      step: {
        topicId: topic.id,
        topicIndex: s.topicIndex,
        attempt: s.attempt,
        phase: s.phase,
        script,
        videoUrl: clip?.storageId ? await ctx.storage.getUrl(clip.storageId) : null,
        // Set only when the approved clip really speaks with the nurse's own voice.
        nurseVoice:
          nurse && clip!.cacheKey.includes(nurse.voiceId) ? { name: nurse.name, speaks: nurse.speaks } : null,
        // Which option is right stays on the server until the patient answers.
        prompt: question.prompt[s.lang],
        openPrompt: openQuestion(topic, s.attempt)[s.lang],
        options: question.options.map((o) => o.text[s.lang]),
      },
    };
  },
});

export const opened = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const s = await sessionByToken(ctx, args.token);
    if (s && !s.openedAt) await ctx.db.patch(s._id, { openedAt: Date.now() });
  },
});

export const setPhase = mutation({
  args: {
    token: v.string(),
    topicIndex: v.number(),
    attempt: v.number(),
    phase: v.union(v.literal("watch"), v.literal("ask")),
  },
  handler: async (ctx, args) => {
    const s = await sessionByToken(ctx, args.token);
    if (!s || s.phase === "done" || s.topicIndex !== args.topicIndex || s.attempt !== args.attempt) return;
    await ctx.db.patch(s._id, { phase: args.phase });
  },
});

type Given = { correct: boolean; choice?: number; said?: string; simulated: boolean };

/** Writes down one settled answer and moves the patient on. The only way a topic changes status. */
export async function settleAnswer(ctx: MutationCtx, s: Doc<"sessions">, given: Given) {
  const topics = topicsOf(s.plan);
  const topic = topics[s.topicIndex];
  const why = topic.questions[s.attempt - 1].why[s.lang];
  await ctx.db.insert("answers", {
    sessionId: s._id,
    topicId: topic.id,
    attempt: s.attempt,
    ...given,
    ...(given.said ? { fresh: true as const } : {}),
  });

  const { correct } = given;
  const statuses = [...s.statuses];
  if (!correct && s.attempt === 1) {
    statuses[s.topicIndex] = "reteaching";
    await ctx.db.patch(s._id, { statuses, attempt: 2, phase: "watch" });
    return { correct, why, next: "reteach" as const };
  }
  statuses[s.topicIndex] = correct ? (s.attempt === 1 ? "understood" : "recovered") : "call";
  // On to the next part nobody has settled. After a call, that can be an earlier one.
  const open = statuses.findIndex((x, i) => i !== s.topicIndex && x === "pending");
  const last = open < 0;
  await ctx.db.patch(
    s._id,
    last
      ? { statuses, phase: "done", finishedAt: Date.now() }
      : { statuses, topicIndex: open, attempt: 1, phase: "watch" },
  );
  return { correct, why, next: last ? ("done" as const) : ("topic" as const) };
}

/** An answer picked from the list. */
export async function record(ctx: MutationCtx, s: Doc<"sessions">, choice: number, simulated: boolean) {
  const option = topicsOf(s.plan)[s.topicIndex].questions[s.attempt - 1].options[choice];
  if (!option) return fail("BAD_CHOICE");
  return { ...(await settleAnswer(ctx, s, { correct: option.correct, choice, simulated })), choice };
}

export const answer = mutation({
  args: { token: v.string(), topicIndex: v.number(), attempt: v.number(), choice: v.number() },
  handler: async (ctx, args) => {
    const s = await sessionByToken(ctx, args.token);
    if (!s) return fail("SESSION_NOT_FOUND");
    // A double tap, or a second tab, must not answer the next question.
    if (s.phase === "done" || s.topicIndex !== args.topicIndex || s.attempt !== args.attempt)
      return fail("ALREADY_ANSWERED");
    return await record(ctx, s, args.choice, false);
  },
});

/** Demo only: lets a judge who knows the answers still see the second explanation. */
export const simulateMiss = mutation({
  args: { token: v.string(), topicIndex: v.number(), attempt: v.number() },
  handler: async (ctx, args) => {
    const s = await sessionByToken(ctx, args.token);
    if (!s || s.kind !== "demo") return fail("SESSION_NOT_FOUND");
    if (s.phase === "done" || s.topicIndex !== args.topicIndex || s.attempt !== args.attempt)
      return fail("ALREADY_ANSWERED");
    const wrong = topicsOf(s.plan)[s.topicIndex].questions[s.attempt - 1].options.findIndex(
      (o) => !o.correct,
    );
    return await record(ctx, s, wrong, true);
  },
});
