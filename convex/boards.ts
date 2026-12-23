import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { topicById, topicsOf } from "./care/checks";
import { guideOf, PLAN_IDS, type Flag } from "./care/guides";
import { PATIENTS } from "./content";
import { record } from "./patient";
import { boardByToken, fail, limitPerMinute, newToken, requireAdmin } from "./lib";
import { flag, lang } from "./schema";
import { openQuestion } from "./voice/lines";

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
  args: { lang, plan: v.optional(v.string()), flags: v.optional(v.array(flag)) },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "startDemo", 120);
    const boardToken = newToken();
    const id = await ctx.db.insert("boards", { token: boardToken, kind: "demo" });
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

/** One small move by a pretend patient: open, get to the question, or answer it. */
export const autoStep = internalMutation({
  args: { id: v.id("sessions"), plan: v.array(v.number()) },
  handler: async (ctx, { id, plan }) => {
    const s = await ctx.db.get(id);
    if (!s || s.phase === "done" || !plan.length) return;
    let rest = plan;
    if (!s.openedAt) await ctx.db.patch(id, { openedAt: Date.now() });
    else if (s.phase === "watch") await ctx.db.patch(id, { phase: "ask" });
    else {
      const options = topicsOf(s.plan)[s.topicIndex].questions[s.attempt - 1].options;
      await record(
        ctx,
        s,
        options.findIndex((o) => o.correct === (plan[0] === 1)),
        true,
      );
      rest = plan.slice(1);
    }
    await ctx.scheduler.runAfter(
      1400 + ((s._creationTime * 7 + rest.length * 931) % 1900),
      internal.boards.autoStep,
      { id, plan: rest },
    );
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
    const answersBy = await Promise.all(
      sessions.map((s) =>
        ctx.db
          .query("answers")
          .withIndex("by_session", (q) => q.eq("sessionId", s._id))
          .take(6),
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
      })),
    };
  },
});

export const markCalled = mutation({
  args: { boardToken: v.string(), patientToken: v.string() },
  handler: async (ctx, args) => {
    const board = await boardByToken(ctx, args.boardToken);
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.patientToken))
      .unique();
    if (!board || !session || session.boardId !== board._id) return fail("PATIENT_NOT_FOUND");
    if (!session.statuses.includes("call")) return fail("NO_CALL_NEEDED");
    if (!session.calledAt) await ctx.db.patch(session._id, { calledAt: Date.now() });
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
