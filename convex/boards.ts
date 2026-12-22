import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { PATIENTS, TOPICS } from "./content";
import { boardByToken, fail, limitPerMinute, newToken, requireAdmin } from "./lib";
import { lang } from "./schema";

const MAX_PATIENTS = PATIENTS.length;

async function addSession(ctx: MutationCtx, board: Doc<"boards">, language: "en" | "es", index: number) {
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
    statuses: TOPICS.map(() => "pending" as const),
  });
  return token;
}

/** The "Try the demo" button: a private board with one patient on it. */
export const startDemo = mutation({
  args: { lang },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "startDemo", 120);
    const boardToken = newToken();
    const id = await ctx.db.insert("boards", { token: boardToken, kind: "demo" });
    const board = (await ctx.db.get(id))!;
    return { boardToken, patientToken: await addSession(ctx, board, args.lang, 0) };
  },
});

export const addPatient = mutation({
  args: { boardToken: v.string(), lang },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "addPatient", 240);
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return fail("BOARD_NOT_FOUND");
    const existing = await ctx.db.query("sessions").withIndex("by_board", (q) => q.eq("boardId", board._id)).take(MAX_PATIENTS);
    if (existing.length >= MAX_PATIENTS) return fail("BOARD_FULL");
    return { patientToken: await addSession(ctx, board, args.lang, existing.length) };
  },
});

export const get = query({
  args: { boardToken: v.string() },
  handler: async (ctx, args) => {
    const board = await boardByToken(ctx, args.boardToken);
    if (!board || board.kind !== "demo") return null;
    const sessions = await ctx.db.query("sessions").withIndex("by_board", (q) => q.eq("boardId", board._id)).take(MAX_PATIENTS);
    const missed = async (s: Doc<"sessions">) => {
      const answers = await ctx.db.query("answers").withIndex("by_session", (q) => q.eq("sessionId", s._id)).take(TOPICS.length * 2);
      return answers.filter((a) => !a.correct).flatMap((a) => {
        const question = TOPICS.find((t) => t.id === a.topicId)?.questions[a.attempt - 1];
        return question ? [{ topicId: a.topicId, attempt: a.attempt, prompt: question.prompt, said: question.options[a.choice].text, point: question.why }] : [];
      });
    };
    const missedBySession = await Promise.all(sessions.map(missed));
    return {
      topics: TOPICS.map((t) => ({ id: t.id, name: t.name })),
      patients: sessions.map((s, i) => ({
        missed: missedBySession[i],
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
    const session = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", args.patientToken)).unique();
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
