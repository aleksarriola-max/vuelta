import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "../_generated/server";
import { KEEP_HOME_MS } from "../home";
import { topicsOf } from "../care/checks";
import { guideOf, linesFor } from "../care/guides";
import type { Lang } from "../content";
import { aboutMedicine } from "../crew/guards";
import { SHEET } from "../crew/sheet";
import { fail, limitCrowd, limitEach, sessionByToken } from "../lib";
import { settleAnswer } from "../patient";
import { answerFromSheet } from "./ask";
import { echoes } from "./echo";
import { FOLLOW_UPS, LINES, type LineId } from "./lines";
import { quiet } from "./live";
import { insists, promise } from "./promise";
import { understand } from "./understand";

const MAX_CHARS = 400;
/** What Alma asks when someone recites the clip. Lines that were already written. */
const IN_YOUR_WORDS: Record<string, string> = { signs: "one warning sign" };
const KEEP_MS = 24 * 60 * 60_000;
const step = { token: v.string(), topicIndex: v.number(), attempt: v.number() };

async function current(ctx: MutationCtx, a: { token: string; topicIndex: number; attempt: number }) {
  const s = await sessionByToken(ctx, a.token);
  if (!s) return fail("SESSION_NOT_FOUND");
  if (s.phase === "done" || s.topicIndex !== a.topicIndex || s.attempt !== a.attempt)
    return fail("ALREADY_ANSWERED");
  return s;
}

/**
 * The patient confirmed these words. Decide what they mean, and what to say
 * next. A failure to hear costs the patient nothing.
 */
export const reply = mutation({
  args: { ...step, text: v.string(), spoken: v.boolean() },
  handler: async (ctx, a) => {
    const s = await current(ctx, a);
    await limitEach(ctx, "reply", s._id, 20);
    await limitCrowd(ctx, "reply");
    return await hear(ctx, s, a.text, a.spoken);
  },
});

/** One answer, judged. Real patients and the pretend ones on a busy board both come through here. */
export async function hear(ctx: MutationCtx, s: Doc<"sessions">, raw: string, spoken: boolean) {
  const text = raw.trim().slice(0, MAX_CHARS);
  const topic = topicsOf(s.plan)[s.topicIndex];
  const lang: Lang = s.lang;
  const turns = (
    await ctx.db
      .query("turns")
      .withIndex("by_session", (q) => q.eq("sessionId", s._id))
      .order("desc")
      .take(30)
  )
    .filter((t) => t.topicId === topic.id && t.attempt === s.attempt)
    .reverse();
  const say = (id: LineId) => LINES[id][lang];

  // The first half of an answer still counts when the second half arrives.
  const before = turns
    // "And what exactly would you do?" starts over: the next answer has to be right by itself.
    .filter((t) => t.outcome === "partial" && !t.missing.includes("exactly"))
    // They were asked about the "maybe" or the "after dinner". The new answer replaces that part.
    .map((t) => promise(topic.id, s.attempt, t.said).firm);
  // "Yes, for sure" answers Alma's question. It says nothing new by itself.
  const last = turns.at(-1);
  const sure = last?.outcome === "partial" && last.missing.includes("for sure") && insists(text);
  const alone = sure
    ? {
        ...understand(topic.id, s.attempt, text),
        outcome: "understood" as const,
        ideas: last.ideas,
        missing: [],
      }
    : understand(topic.id, s.attempt, text);
  const whole =
    before.length && !["urgent", "distress", "unsure", "misunderstood"].includes(alone.outcome)
      ? understand(topic.id, s.attempt, [...before, text].join(". "))
      : alone;
  const heard = alone.outcome === "unclear" ? "unclear" : whole.outcome;
  // The clip's own words back to us: ask for theirs. It isn't a miss.
  const right = heard === "understood" || whole.missing[0] === "exactly";
  const outcome = right && echoes(text, s.plan ? topic.scripts : undefined) ? "echo" : heard;

  await quiet(ctx, s._id);
  await ctx.db.insert("turns", {
    sessionId: s._id,
    topicId: topic.id,
    attempt: s.attempt,
    // People in the informal test are never recorded, not even as text.
    said: s.kind === "demo" ? text : "",
    spoken,
    outcome,
    ideas: whole.ideas,
    missing: whole.missing,
  });

  // What the decision was made from: this turn, or this turn together with the halves before it.
  // If Alma asked "what exactly?", the nurse also reads what made her ask.
  const asked = turns.filter((t) => t.missing.includes("exactly")).map((t) => t.said);
  const words = [...asked, ...(whole === alone ? [] : before), text].filter(Boolean).join(". ");
  const base = { outcome, words, heard: whole.clean, ideas: whole.ideas, repaired: whole.changed };
  const settle = async (correct: boolean, lead?: LineId) => {
    const result = await settleAnswer(ctx, s, {
      correct,
      said: s.kind === "demo" ? words : undefined,
      simulated: !!s.auto,
    });
    return { ...base, say: lead ? say(lead) : null, settled: result, choices: false };
  };

  if (outcome === "distress" || outcome === "urgent") {
    await ctx.db.patch(s._id, { alert: outcome });
    return { ...base, say: say(outcome), settled: null, choices: false };
  }
  if (outcome === "understood") return await settle(true);
  if (outcome === "misunderstood") return await settle(false);
  if (outcome === "unsure") return await settle(false, "unsure");
  if (outcome === "echo") {
    const again = turns.some((t) => t.outcome === "echo");
    return {
      ...base,
      say: again ? say("otherWay") : FOLLOW_UPS[IN_YOUR_WORDS[topic.id] ?? "gently"][lang],
      settled: null,
      choices: again,
    };
  }
  if (outcome === "partial") {
    const asked = turns.filter((t) => t.outcome === "partial").length;
    if (asked >= 2) return await settle(false, "unsure");
    return { ...base, say: FOLLOW_UPS[whole.missing[0]][lang], settled: null, choices: false };
  }
  const lost = turns.filter((t) => t.outcome === "unclear").length;
  return {
    ...base,
    say: say(lost === 0 ? "again" : lost === 1 ? "slower" : "otherWay"),
    settled: null,
    choices: lost >= 2,
  };
}

/** "Can I put cream on it?" Answered from the sheet, or passed to the nurse. */
export const question = mutation({
  args: { token: v.string(), text: v.string() },
  handler: async (ctx, a) => {
    const s = await sessionByToken(ctx, a.token);
    if (!s) return fail("SESSION_NOT_FOUND");
    await limitEach(ctx, "question", s._id, 12);
    await limitCrowd(ctx, "question");
    const text = a.text.trim().slice(0, MAX_CHARS);
    if (!text) return fail("EMPTY");
    const first = understand("call", 1, text).outcome;
    if (first === "distress" || first === "urgent") {
      await ctx.db.patch(s._id, { alert: first });
      return { say: LINES[first][s.lang], lines: [], forNurse: false, look: false };
    }
    const medicine = aboutMedicine(text, !s.plan);
    const sheet = s.plan ? [] : answerFromSheet(text).lines;
    const lines = sheet.length
      ? SHEET.filter((l) => sheet.includes(l.n)).map((l) => l.text[s.lang])
      : medicine
        ? []
        : linesFor(guideOf(s.plan), text).map((l) => l.text[s.lang]);
    const forNurse = lines.length === 0;
    if (forNurse && s.kind === "demo") {
      const open = await ctx.db
        .query("nurseNotes")
        .withIndex("by_session", (q) => q.eq("sessionId", s._id))
        .take(10);
      if (open.length < 10) await ctx.db.insert("nurseNotes", { sessionId: s._id, text });
    }
    return {
      say: forNurse ? LINES.notOnSheet[s.lang] : LINES.onSheet[s.lang],
      lines,
      forNurse,
      // Medicines always wait for a person. Anything else may also be looked up in the public library.
      look: forNurse && !medicine,
    };
  },
});

/** Patients' words are kept for one day, then deleted. Only the result stays. */
export const forget = internalMutation({
  args: {},
  handler: async (ctx) => {
    const before = Date.now() - KEEP_MS;
    const AT_ONCE = 500;
    let full = false;
    for (const table of ["turns", "speaking", "library", "nurseNotes"] as const) {
      const old = await ctx.db
        .query(table)
        .withIndex("by_creation_time", (q) => q.lt("_creationTime", before))
        .take(AT_ONCE);
      for (const x of old) await ctx.db.delete(x._id);
      full ||= old.length === AT_ONCE;
    }
    const said = await ctx.db
      .query("answers")
      .withIndex("by_fresh", (q) => q.eq("fresh", true).lt("_creationTime", before))
      .take(AT_ONCE);
    for (const a of said) await ctx.db.patch(a._id, { said: undefined, fresh: undefined });
    full ||= said.length === AT_ONCE;
    // Answers from before `fresh` existed. There are few, and no new ones.
    for (const a of await ctx.db
      .query("answers")
      .withIndex("by_said", (q) => q.gt("said", "").lt("said", "\uffff"))
      .take(AT_ONCE))
      if (!a.fresh && a._creationTime < before) await ctx.db.patch(a._id, { said: undefined });
    // What came from home is kept for 30 days.
    const gone = await ctx.db
      .query("homes")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - KEEP_HOME_MS))
      .take(AT_ONCE);
    for (const h of gone) await ctx.db.delete(h._id);
    full ||= gone.length === AT_ONCE;
    // One phone's or one board's own counts, once their minute is long gone.
    const minute = Math.floor(before / 60_000);
    for (const w of await ctx.db
      .query("rateWindows")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", before))
      .take(AT_ONCE))
      if (w.name.includes(":") && w.minute < minute) await ctx.db.delete(w._id);
    // A busy day doesn't get to keep anyone's words longer: go on until nothing is left.
    if (full) await ctx.scheduler.runAfter(0, internal.voice.talk.forget, {});
  },
});
