/**
 * The words as they're being said, for the nurse's board. Kept in a table of
 * their own so a new word never makes the board read everything again. Nothing
 * here is judged: that waits until the patient says "yes, that's it".
 */
import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { boardByToken, limitPerMinute, sessionByToken } from "../lib";

const MAX_CHARS = 400;
const MAX_PATIENTS = 12;

const row = (ctx: MutationCtx, sessionId: Id<"sessions">) =>
  ctx.db
    .query("speaking")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .unique();

export async function quiet(ctx: MutationCtx, sessionId: Id<"sessions">) {
  const old = await row(ctx, sessionId);
  if (old) await ctx.db.delete(old._id);
}

export async function say(ctx: MutationCtx, s: Doc<"sessions">, text: string, checking: boolean) {
  const old = await row(ctx, s._id);
  const now = { sessionId: s._id, boardId: s.boardId, text, checking };
  if (old) await ctx.db.replace(old._id, now);
  else await ctx.db.insert("speaking", now);
}

export const speaking = mutation({
  args: { token: v.string(), text: v.string(), checking: v.boolean() },
  handler: async (ctx, a) => {
    const s = await sessionByToken(ctx, a.token);
    // People in the informal test are never recorded, not even for a second.
    if (!s || s.kind !== "demo" || !s.boardId) return;
    const text = a.text.trim().slice(0, MAX_CHARS);
    if (!text || s.phase === "done") return await quiet(ctx, s._id);
    await limitPerMinute(ctx, "speaking", 900);
    await say(ctx, s, text, a.checking);
  },
});

export const onBoard = query({
  args: { boardToken: v.string() },
  handler: async (ctx, a) => {
    const board = await boardByToken(ctx, a.boardToken);
    if (!board || board.kind !== "demo") return [];
    const rows = await ctx.db
      .query("speaking")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(MAX_PATIENTS);
    return await Promise.all(
      rows.map(async (r) => ({
        patient: (await ctx.db.get(r.sessionId))?.token ?? "",
        text: r.text,
        checking: r.checking,
      })),
    );
  },
});
