import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import type { MutationCtx, QueryCtx } from "./_generated/server";

export const fail = (code: string): never => {
  throw new ConvexError({ code });
};

/** 128 random bits. A link is the only thing that opens a board or a session. */
export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function requireAdmin(key: string) {
  const expected = process.env.ADMIN_KEY ?? "";
  if (expected.length < 16) fail("ADMIN_KEY_NOT_SET");
  let diff = key.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (key.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  if (diff !== 0) fail("WRONG_ADMIN_KEY");
}

export const limitPerMinute = (ctx: MutationCtx, name: string, max: number) =>
  limitPer(ctx, name, max, 60_000);
export const limitPerDay = (ctx: MutationCtx, name: string, max: number) =>
  limitPer(ctx, `${name} today`, max, 24 * 60 * 60_000);

async function limitPer(ctx: MutationCtx, name: string, max: number, windowMs: number) {
  const minute = Math.floor(Date.now() / windowMs);
  const row = await ctx.db
    .query("rateWindows")
    .withIndex("by_name", (q) => q.eq("name", name))
    .unique();
  if (!row) return void (await ctx.db.insert("rateWindows", { name, minute, count: 1 }));
  if (row.minute !== minute) return void (await ctx.db.patch(row._id, { minute, count: 1 }));
  if (row.count >= max) fail("TOO_BUSY");
  await ctx.db.patch(row._id, { count: row.count + 1 });
}

/**
 * What a whole hospital does at the same second. With one shared count, every
 * phone waited for the one before it: with 256 at once, the last nurse saw her
 * answer more than 30 seconds late. Split into many small counts, phones hardly
 * ever meet. How many: measured in load/README.md.
 */
const crowd = new RateLimiter(components.rateLimiter, {
  reply: { kind: "fixed window", rate: 1600, period: MINUTE, shards: 160 },
  question: { kind: "fixed window", rate: 800, period: MINUTE, shards: 80 },
});
export async function limitCrowd(ctx: MutationCtx, name: "reply" | "question") {
  if (!(await crowd.limit(ctx, name)).ok) fail("TOO_BUSY");
}

/**
 * One phone or one board can't use up everybody's minute. Its own count comes
 * first, so when it is over, the shared one isn't touched. The rows are cleaned
 * up by the hourly job.
 */
export const limitEach = (ctx: MutationCtx, name: string, id: string, max: number) =>
  limitPer(ctx, `${name}:${id}`, max, 60_000);

export const boardByToken = async (ctx: QueryCtx, token: string) =>
  await ctx.db
    .query("boards")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();

export const sessionByToken = async (ctx: QueryCtx, token: string) =>
  await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
