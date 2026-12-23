import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { topicById, topicsOf } from "./care/checks";
import { guideOf, PLAN_IDS, type Flag } from "./care/guides";
import { PATIENTS } from "./content";
import { forNurse, homesOn } from "./home";
import { record } from "./patient";
import { CARE_SAMPLES } from "../src/careSamples";
import { boardByToken, fail, limitPerMinute, newToken, requireAdmin, sessionByToken } from "./lib";
import { flag, lang } from "./schema";
import { openQuestion } from "./voice/lines";
import { say } from "./voice/live";
import { hear } from "./voice/talk";

const MAX_PATIENTS = PATIENTS.length;

async function addSession(
  ctx: MutationCtx,
  board: Doc<"boards">,
  language: "en" | "es",
  index: number,
  { auto = false, plan, flags }: { auto?: boolean; plan?: string; flags?: Flag[] } = {},
) {
  if (plan && !PLAN_IDS.includes(plan)) return fail("UNKNOWN_PLAN");
  const token = newToken();
  await ctx.db.insert("sessions", {
    boardId: board._id,
    token,
    kind: board.kind,
    patient: PATIENTS[index % PATIENTS.length],
    lang: language,
    topicIndex: 0,
    phase: "watch",
    attempt: 1,
    statuses: topicsOf(plan).map(() => "pending" as const),
    ...(plan ? { plan } : {}),
    ...(flags?.length ? { flags: [...new Set(flags)] } : {}),
    ...(auto ? { auto } : {}),
  });
  return token;
}

/** The "Try the demo" button: a private board with one patient on it. */
export const startDemo = mutation({
  args: {
    lang,
    plan: v.optional(v.string()),
    flags: v.optional(v.array(flag)),
    /** The board they had. What the doctor chose there goes on. */
    after: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "startDemo", 120);
    const boardToken = newToken();
    const before = args.after ? await boardByToken(ctx, args.after) : null;
    const id = await ctx.db.insert("boards", { token: boardToken, kind: "demo", first: before?.first });
    const board = (await ctx.db.get(id))!;
    return { boardToken, patientToken: await addSession(ctx, board, args.lang, 0, args) };
  },
});

export const addPatient = mutation({
  args: { boardToken: v.string(), lang, plan: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "addPatient", 240);
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return fail("BOARD_NOT_FOUND");
    const existing = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(MAX_PATIENTS);
    if (existing.length >= MAX_PATIENTS) return fail("BOARD_FULL");
    return { patientToken: await addSession(ctx, board, args.lang, existing.length, { plan: args.plan }) };
  },
});

/** How each pretend patient answers, in order. 1 is right. */
const EVENING = [
  [1, 1, 1],
  [0, 1, 1, 1],
  [1, 0, 0, 1],
  [1, 1, 0, 1],
  [0, 1, 0, 1, 1],
  [1, 1, 1],
  [0, 0, 1, 1],
];

/** Fills the board with pretend patients that answer by themselves, on Convex's scheduler. */
export const busyEvening = mutation({
  args: { boardToken: v.string(), lang },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "busyEvening", 30);
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return fail("BOARD_NOT_FOUND");
    const here = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(MAX_PATIENTS);
    for (let i = here.length; i < MAX_PATIENTS; i++) {
      const token = await addSession(
        ctx,
        board,
        i % 3 === 2 ? (args.lang === "en" ? "es" : "en") : args.lang,
        i,
        // Each one goes home for a different reason.
        { auto: true, plan: PLAN_IDS[i % PLAN_IDS.length] },
      );
      const s = (await ctx.db
        .query("sessions")
        .withIndex("by_token", (q) => q.eq("token", token))
        .unique())!;
      await ctx.scheduler.runAfter(600 + i * 700, internal.boards.autoStep, {
        id: s._id,
        plan: EVENING[(i - 1 + EVENING.length) % EVENING.length],
      });
    }
  },
});

/** What a pretend patient says: a sentence a person could say, right or wrong as planned. */
const lineFor = (s: Doc<"sessions">, right: boolean) => {
  const topic = topicsOf(s.plan)[s.topicIndex];
  const said = CARE_SAMPLES[topic.id]?.[s.attempt - 1]?.[s.lang];
  return said && (right ? said.own : said.wrong);
};
const WORDS_AT_ONCE = 2;

/**
 * One small move by a pretend patient: open, watch, say two more words, or
 * finish. The nurse sees the words arrive, and the same code that judges a
 * real answer judges theirs.
 */
export const autoStep = internalMutation({
  args: { id: v.id("sessions"), plan: v.array(v.number()), said: v.optional(v.number()) },
  handler: async (ctx, { id, plan, said }) => {
    const s = await ctx.db.get(id);
    if (!s || s.phase === "done" || !plan.length) return;
    const again = (ms: number, next: { plan: number[]; said?: number }) =>
      ctx.scheduler.runAfter(ms, internal.boards.autoStep, { id, ...next });
    const pause = 1300 + ((s._creationTime * 7 + plan.length * 931) % 1700);
    if (!s.openedAt) {
      await ctx.db.patch(id, { openedAt: Date.now() });
      return void (await again(pause, { plan }));
    }
    if (s.phase === "watch") {
      await ctx.db.patch(id, { phase: "ask" });
      return void (await again(pause, { plan }));
    }
    const line = lineFor(s, plan[0] === 1);
    if (!line) {
      const options = topicsOf(s.plan)[s.topicIndex].questions[s.attempt - 1].options;
      await record(
        ctx,
        s,
        options.findIndex((o) => o.correct === (plan[0] === 1)),
        true,
      );
      return void (await again(pause, { plan: plan.slice(1) }));
    }
    const words = line.split(" ");
    const spoken = (said ?? 0) + WORDS_AT_ONCE;
    if ((said ?? 0) < words.length) {
      await say(ctx, s, words.slice(0, spoken).join(" "), spoken >= words.length);
      return void (await again(spoken >= words.length ? 900 : 420, { plan, said: spoken }));
    }
    await hear(ctx, s, line, true);
    await again(pause, { plan: plan.slice(1) });
  },
});

export const get = query({
  args: { boardToken: v.string() },
  handler: async (ctx, args) => {
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return null;
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(MAX_PATIENTS);
    const homes = await homesOn(ctx, board._id);
    const answersBy = await Promise.all(
      sessions.map((s) =>
        ctx.db
          .query("answers")
          .withIndex("by_session", (q) => q.eq("sessionId", s._id))
          .take(12),
      ),
    );
    const notes = await Promise.all(
      sessions.map((s) =>
        ctx.db
          .query("nurseNotes")
          .withIndex("by_session", (q) => q.eq("sessionId", s._id))
          .take(10),
      ),
    );
    const missed = (answers: Doc<"answers">[]) => {
      return answers
        .filter((a) => !a.correct)
        .flatMap((a) => {
          const question = topicById(a.topicId)?.questions[a.attempt - 1];
          return question
            ? [
                {
                  topicId: a.topicId,
                  attempt: a.attempt,
                  prompt: a.said ? openQuestion(topicById(a.topicId)!, a.attempt) : question.prompt,
                  said: a.said
                    ? { en: a.said, es: a.said }
                    : a.choice === undefined
                      ? {
                          en: "In their own words (no longer kept)",
                          es: "Con sus palabras (ya no se guarda)",
                        }
                      : question.options[a.choice].text,
                  ownWords: !!a.said,
                  point: question.why,
                },
              ]
            : [];
        });
    };
    const feed = answersBy
      .flatMap((answers, i) =>
        answers.map((a) => ({
          id: a._id,
          name: sessions[i].patient,
          topicId: a.topicId,
          topic: topicById(a.topicId)!.name,
          result: a.correct
            ? a.attempt === 1
              ? ("understood" as const)
              : ("recovered" as const)
            : a.attempt === 1
              ? ("reteaching" as const)
              : ("call" as const),
          at: a._creationTime,
        })),
      )
      .sort((a, b) => b.at - a.at)
      .slice(0, 6);
    return {
      feed,
      patients: sessions.map((s, i) => ({
        topics: topicsOf(s.plan).map((t) => ({ id: t.id, name: t.name })),
        plan: { id: guideOf(s.plan).id, name: guideOf(s.plan).name },
        flags: s.flags ?? [],
        missed: missed(answersBy[i]),
        // What they said when they got it right, so the nurse can hear it too. Gone after a day.
        told: answersBy[i].flatMap((a) =>
          a.correct && a.said ? [{ topicId: a.topicId, attempt: a.attempt, said: a.said }] : [],
        ),
        auto: !!s.auto,
        alert: s.alert ?? null,
        asks: notes[i].map((n) => ({ id: n._id, text: n.text })),
        token: s.token,
        name: s.patient,
        lang: s.lang,
        statuses: s.statuses,
        topicIndex: s.topicIndex,
        phase: s.phase,
        opened: s.openedAt !== undefined,
        calledAt: s.calledAt ?? null,
        home: forNurse(homes.find((h) => h.sessionId === s._id)),
      })),
    };
  },
});

/** The nurse has talked with someone. Either it's clear now, or Alma goes over that part with them again. */
export const settle = mutation({
  args: {
    boardToken: v.string(),
    patientToken: v.string(),
    as: v.union(v.literal("clear"), v.literal("again")),
  },
  handler: async (ctx, args) => {
    const board = await boardByToken(ctx, args.boardToken);
    const s = await sessionByToken(ctx, args.patientToken);
    if (!board || !s || s.boardId !== board._id) return fail("PATIENT_NOT_FOUND");
    if (!s.statuses.includes("call")) return fail("NO_CALL_NEEDED");
    if (args.as === "clear") {
      await ctx.db.patch(s._id, {
        statuses: s.statuses.map((x) => (x === "call" ? "helped" : x)),
        calledAt: Date.now(),
      });
      return;
    }
    const statuses = s.statuses.map((x) => (x === "call" ? ("pending" as const) : x));
    const done = s.phase === "done";
    await ctx.db.patch(s._id, {
      statuses,
      calledAt: Date.now(),
      // Someone still answering finishes their part first. The reopened one comes after it.
      ...(done
        ? {
            phase: "watch" as const,
            attempt: 1,
            topicIndex: statuses.indexOf("pending"),
            finishedAt: undefined,
          }
        : {}),
    });
    if (s.auto && done)
      await ctx.scheduler.runAfter(1500, internal.boards.autoStep, { id: s._id, plan: [1, 1, 1] });
  },
});

/** The whole shift on one page: who understood what, in whose words, and what is still open. */
export const shift = query({
  args: { boardToken: v.string() },
  handler: async (ctx, args) => {
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return null;
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(MAX_PATIENTS);
    const homes = await homesOn(ctx, board._id);
    return {
      startedAt: board._creationTime,
      patients: await Promise.all(
        sessions.map(async (s) => {
          const answers = await ctx.db
            .query("answers")
            .withIndex("by_session", (q) => q.eq("sessionId", s._id))
            .take(20);
          const notes = await ctx.db
            .query("nurseNotes")
            .withIndex("by_session", (q) => q.eq("sessionId", s._id))
            .take(20);
          return {
            name: s.patient,
            lang: s.lang,
            pretend: !!s.auto,
            plan: guideOf(s.plan).name,
            flags: s.flags ?? [],
            alert: s.alert ?? null,
            calledAt: s.calledAt ?? null,
            finishedAt: s.finishedAt ?? null,
            asks: notes.map((n) => n.text),
            home: forNurse(homes.find((h) => h.sessionId === s._id)),
            topics: topicsOf(s.plan).map((t, i) => ({
              id: t.id,
              name: t.name,
              status: s.statuses[i],
              answers: answers
                .filter((a) => a.topicId === t.id)
                .map((a) => ({
                  at: a._creationTime,
                  attempt: a.attempt,
                  asked: openQuestion(t, a.attempt),
                  // Words are deleted after a day. The result stays.
                  said: a.said ?? null,
                  picked: a.choice === undefined ? null : t.questions[a.attempt - 1].options[a.choice].text,
                  correct: a.correct,
                })),
            })),
          };
        }),
      ),
    };
  },
});

const WIPE_AT_ONCE = 300;
/** Everything one patient said. True when there may be more. */
async function wipe(ctx: MutationCtx, id: Id<"sessions">) {
  let more = false;
  for (const table of ["answers", "turns", "speaking", "nurseNotes", "homes"] as const) {
    const rows = await ctx.db
      .query(table)
      .withIndex("by_session", (q) => q.eq("sessionId", id))
      .take(WIPE_AT_ONCE);
    for (const row of rows) await ctx.db.delete(row._id);
    more ||= rows.length === WIPE_AT_ONCE;
  }
  return more;
}
export const wipeRest = internalMutation({
  args: { id: v.id("sessions") },
  handler: async (ctx, { id }) => {
    if (await wipe(ctx, id)) await ctx.scheduler.runAfter(0, internal.boards.wipeRest, { id });
  },
});

/** Deletes a board now, with every answer, question and word on it. Nobody has to wait for the day to pass. */
export const erase = mutation({
  args: { boardToken: v.string() },
  handler: async (ctx, args) => {
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return fail("BOARD_NOT_FOUND");
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(MAX_PATIENTS);
    for (const s of sessions) {
      await ctx.db.delete(s._id);
      if (await wipe(ctx, s._id)) await ctx.scheduler.runAfter(0, internal.boards.wipeRest, { id: s._id });
    }
    await ctx.db.delete(board._id);
  },
});

/** A link to share with real people for the informal test. Each opening is a new session. */
export const createTest = mutation({
  args: { adminKey: v.string() },
  handler: async (ctx, args) => {
    requireAdmin(args.adminKey);
    const token = newToken();
    await ctx.db.insert("boards", { token, kind: "test" });
    return token;
  },
});

export const joinTest = mutation({
  args: { boardToken: v.string(), lang },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "joinTest", 30);
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "test") return fail("BOARD_NOT_FOUND");
    return { patientToken: await addSession(ctx, board, args.lang, 0) };
  },
});
