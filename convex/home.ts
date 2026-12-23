import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { topicsOf } from "./care/checks";
import { guideOf } from "./care/guides";
import { PATIENTS } from "./content";
import { boardByToken, fail, limitEach, limitPerMinute, newToken, sessionByToken } from "./lib";
import { checked, feel } from "./schema";

/**
 * The thread after the hospital door. It goes home with the patient, reaches
 * the family if the patient wants, and comes back to the nurse. Only results
 * travel, and only with the patient's yes.
 */

const DAY = 24 * 60 * 60_000;
export const KEEP_HOME_MS = 30 * DAY;
const MAX_FELT = 60;

const homeOf = (ctx: QueryCtx, id: Id<"sessions">) =>
  ctx.db
    .query("homes")
    .withIndex("by_session", (q) => q.eq("sessionId", id))
    .unique();
export const homesOn = (ctx: QueryCtx, id: Id<"boards">) =>
  ctx.db
    .query("homes")
    .withIndex("by_board", (q) => q.eq("boardId", id))
    .take(PATIENTS.length);
const dayOf = (h: Doc<"homes">) => Math.floor((Date.now() - h.leftAt) / DAY) + h.skipped;

type News = Doc<"homes">["open"][number];
/** Something the nurse has to know about, until she has talked with them. */
const add = (h: Doc<"homes">, n: News) => ({ open: [...h.open.filter((x) => x !== n), n] });
const drop = (h: Doc<"homes">, n: News) => ({ open: h.open.filter((x) => x !== n) });

/** What a nurse sees of someone at home. Nothing at all without their permission. */
export const forNurse = (h: Doc<"homes"> | undefined) =>
  !h
    ? null
    : {
        shares: h.shares,
        leftAt: h.leftAt,
        skipped: h.skipped,
        family: h.shares && !!h.family,
        feels: h.shares ? (h.felt.at(-1)?.how ?? null) : null,
        check: h.shares ? (h.check?.result ?? null) : null,
        news: h.shares ? h.open : [],
        talkedAt: h.shares ? (h.talkedAt ?? null) : null,
      };

async function mine(ctx: MutationCtx, token: string) {
  const s = await sessionByToken(ctx, token);
  if (!s || s.kind !== "demo") return fail("SESSION_NOT_FOUND");
  await limitEach(ctx, "home", s._id, 40);
  const h = await homeOf(ctx, s._id);
  return h ?? fail("NOT_HOME_YET");
}

async function leave(ctx: MutationCtx, s: Doc<"sessions">, shares: boolean) {
  return await ctx.db.insert("homes", {
    sessionId: s._id,
    boardId: s.boardId,
    leftAt: Date.now(),
    skipped: 0,
    shares,
    felt: [],
    open: [],
  });
}

/** The patient goes home, and says if the nurse can see how it goes. */
export const start = mutation({
  args: { token: v.string(), shares: v.boolean() },
  handler: async (ctx, a) => {
    await limitPerMinute(ctx, "goHome", 240);
    const s = await sessionByToken(ctx, a.token);
    if (!s || s.kind !== "demo") return fail("SESSION_NOT_FOUND");
    if (s.phase !== "done") return fail("NOT_FINISHED");
    if (!(await homeOf(ctx, s._id))) await leave(ctx, s, a.shares);
  },
});

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const s = await sessionByToken(ctx, token);
    const h = s && (await homeOf(ctx, s._id));
    if (!s || !h) return null;
    return {
      plan: guideOf(s.plan).id,
      flags: s.flags ?? [],
      leftAt: h.leftAt,
      skipped: h.skipped,
      shares: h.shares,
      family: h.family ?? null,
      felt: h.felt,
      check: h.check ?? null,
      open: h.open,
      talkedAt: h.talkedAt ?? null,
    };
  },
});

/** How they feel today. One answer a day; the last one counts. Without permission nothing is kept here. */
export const tell = mutation({
  args: { token: v.string(), how: feel },
  handler: async (ctx, a) => {
    const h = await mine(ctx, a.token);
    if (!h.shares) return fail("NOT_SHARED");
    const day = dayOf(h);
    await ctx.db.patch(h._id, {
      felt: [...h.felt.filter((f) => f.day !== day), { day, how: a.how }].slice(-MAX_FELT),
      ...(a.how === "worse" ? add(h, "worse") : drop(h, "worse")),
    });
  },
});

/** Alma asked again when to call. The answer was judged on their phone; only the result arrives. */
export const check = mutation({
  args: { token: v.string(), result: checked },
  handler: async (ctx, a) => {
    const h = await mine(ctx, a.token);
    if (!h.shares) return fail("NOT_SHARED");
    await ctx.db.patch(h._id, {
      check: { day: dayOf(h), result: a.result },
      ...(a.result === "call" ? add(h, "forgot") : drop(h, "forgot")),
    });
  },
});

/** They can change their mind. Stopping deletes what the nurse could see, and closes the family's link. */
export const share = mutation({
  args: { token: v.string(), on: v.boolean() },
  handler: async (ctx, a) => {
    const h = await mine(ctx, a.token);
    await ctx.db.patch(
      h._id,
      a.on
        ? { shares: true }
        : {
            shares: false,
            felt: [],
            check: undefined,
            open: [],
            talkedAt: undefined,
            family: undefined,
          },
    );
  },
});

/** A link for someone at home. A new one each time, so an old link never opens again. */
export const invite = mutation({
  args: { token: v.string(), on: v.boolean() },
  handler: async (ctx, a) => {
    const h = await mine(ctx, a.token);
    const family = a.on ? newToken() : undefined;
    await ctx.db.patch(h._id, { family, ...(a.on ? {} : drop(h, "worried")) });
    return family ?? null;
  },
});

const homeByFamily = async (ctx: QueryCtx, family: string) =>
  await ctx.db
    .query("homes")
    .withIndex("by_family", (q) => q.eq("family", family))
    .unique();

/** What someone at home sees: the care, the day, and which parts were hard. No answers, no words. */
export const forFamily = query({
  args: { family: v.string() },
  handler: async (ctx, { family }) => {
    const h = await homeByFamily(ctx, family);
    const s = h && (await ctx.db.get(h.sessionId));
    if (!h || !s) return null;
    return {
      patient: s.patient,
      lang: s.lang,
      plan: guideOf(s.plan).id,
      flags: s.flags ?? [],
      leftAt: h.leftAt,
      skipped: h.skipped,
      hard: topicsOf(s.plan).flatMap((t, i) => (s.statuses[i] === "understood" ? [] : [t.name])),
      feels: h.felt.at(-1)?.how ?? null,
      reachesNurse: h.shares,
      worried: h.open.includes("worried"),
      talkedAt: h.talkedAt ?? null,
    };
  },
});

/** "I'm worried about them." It reaches the nurse only if the patient shares with her. */
export const worry = mutation({
  args: { family: v.string() },
  handler: async (ctx, { family }) => {
    const h = await homeByFamily(ctx, family);
    if (!h) return fail("LINK_CLOSED");
    await limitEach(ctx, "worry", h._id, 6);
    if (!h.shares) return { reached: false };
    await ctx.db.patch(h._id, add(h, "worried"));
    return { reached: true };
  },
});

/** The nurse talked with them. */
export const talked = mutation({
  args: { boardToken: v.string(), patientToken: v.string() },
  handler: async (ctx, a) => {
    const board = await boardByToken(ctx, a.boardToken);
    const s = await sessionByToken(ctx, a.patientToken);
    if (!board || !s || s.boardId !== board._id) return fail("PATIENT_NOT_FOUND");
    const h = await homeOf(ctx, s._id);
    if (!h || !h.open.length) return fail("NO_CALL_NEEDED");
    // What they told us stays as they told it. Only the pending part is settled.
    await ctx.db.patch(h._id, { open: [], talkedAt: Date.now() });
  },
});

/** What happens to each pretend patient at home. */
const AT_HOME: {
  how: "better" | "same" | "worse";
  result?: "understood" | "recovered" | "call";
  worried?: true;
}[] = [
  { how: "better", result: "understood" },
  { how: "same", result: "call" },
  { how: "better", result: "recovered" },
  { how: "worse" },
  { how: "better", result: "understood" },
  { how: "same", result: "understood", worried: true },
  { how: "better", result: "recovered" },
];

/** Demo only: two days pass for everyone who finished. Pretend patients then write from home. */
export const twoDaysLater = mutation({
  args: { boardToken: v.string() },
  handler: async (ctx, a) => {
    const board = await boardByToken(ctx, a.boardToken);
    if (!board || board.kind !== "demo") return fail("BOARD_NOT_FOUND");
    await limitEach(ctx, "days", board._id, 10);
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(PATIENTS.length);
    let n = 0;
    let moved = 0;
    for (const s of sessions) {
      if (s.phase !== "done") continue;
      let h = await homeOf(ctx, s._id);
      // A pretend patient says yes to sharing. A real one has to say it on their own phone.
      if (!h && s.auto) h = await ctx.db.get(await leave(ctx, s, true));
      if (!h) continue;
      await ctx.db.patch(h._id, { skipped: h.skipped + 2 });
      moved++;
      if (s.auto && !h.felt.length) {
        const story = AT_HOME[(sessions.indexOf(s) + AT_HOME.length - 1) % AT_HOME.length];
        await ctx.scheduler.runAfter(1200 + n++ * 1300, internal.home.pretend, { id: h._id, ...story });
      }
    }
    return moved;
  },
});

export const pretend = internalMutation({
  args: { id: v.id("homes"), how: feel, result: v.optional(checked), worried: v.optional(v.literal(true)) },
  handler: async (ctx, a) => {
    const h = await ctx.db.get(a.id);
    if (!h?.shares) return;
    const day = dayOf(h);
    await ctx.db.patch(h._id, {
      felt: [{ day, how: a.how }],
      ...(a.result ? { check: { day, result: a.result } } : {}),
      ...(a.worried ? { family: newToken() } : {}),
      open: [
        ...(a.how === "worse" ? (["worse"] as const) : []),
        ...(a.worried ? (["worried"] as const) : []),
        ...(a.result === "call" ? (["forgot"] as const) : []),
      ],
    });
  },
});

/**
 * For the doctor: which parts don't land. No names and no words. Each part
 * says how many knew it with the first explanation, how many needed the
 * second, how many needed a person, and how many had lost it days later.
 */
export const lessons = query({
  args: { boardToken: v.string() },
  handler: async (ctx, a) => {
    const board = await boardByToken(ctx, a.boardToken);
    if (!board || board.kind !== "demo") return null;
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_board", (q) => q.eq("boardId", board._id))
      .take(PATIENTS.length);
    const homes = new Map((await homesOn(ctx, board._id)).map((h) => [h.sessionId, h]));
    const first = new Set(board.first ?? []);
    type Row = {
      topicId: string;
      name: { en: string; es: string };
      plan: { en: string; es: string };
      ways: [{ en: string; es: string }, { en: string; es: string }];
      people: number;
      one: number;
      two: number;
      person: number;
      faded: number;
      secondFirst: boolean;
    };
    const rows = new Map<string, Row>();
    for (const s of sessions) {
      const topics = topicsOf(s.plan);
      topics.forEach((t, i) => {
        const status = s.statuses[i];
        if (status === "pending" || status === "reteaching") return;
        const row = rows.get(t.id) ?? {
          topicId: t.id,
          name: t.name,
          plan: guideOf(s.plan).name,
          ways: [t.scripts.main, t.scripts.reteach],
          people: 0,
          one: 0,
          two: 0,
          person: 0,
          faded: 0,
          secondFirst: first.has(t.id),
        };
        row.people++;
        if (status === "understood") row.one++;
        else if (status === "recovered") row.two++;
        else row.person++;
        const h = homes.get(s._id);
        // Days later only the last part, about when to call, is asked again.
        if (i === topics.length - 1 && h?.shares && h.check && h.check.result !== "understood") row.faded++;
        rows.set(t.id, row);
      });
    }
    const all = [...rows.values()];
    const sum = (k: "people" | "one" | "two" | "person" | "faded") => all.reduce((n, r) => n + r[k], 0);
    return {
      patients: sessions.length,
      total: {
        people: sum("people"),
        one: sum("one"),
        two: sum("two"),
        person: sum("person"),
        faded: sum("faded"),
      },
      // Hardest first. Parts everyone knew the first time aren't news.
      parts: all
        .filter((r) => r.two + r.person + r.faded > 0 || r.secondFirst)
        .sort((x, y) => y.person * 3 + y.faded * 2 + y.two - (x.person * 3 + x.faded * 2 + x.two)),
    };
  },
});

/** The doctor picks which of the two approved explanations goes first. New patients start with it. */
export const beginWith = mutation({
  args: { boardToken: v.string(), topicId: v.string(), second: v.boolean() },
  handler: async (ctx, a) => {
    const board = await boardByToken(ctx, a.boardToken);
    if (!board || board.kind !== "demo") return fail("BOARD_NOT_FOUND");
    await limitEach(ctx, "beginWith", board._id, 30);
    const rest = (board.first ?? []).filter((x) => x !== a.topicId);
    if (a.second && rest.length >= 40) return fail("BOARD_FULL");
    const known = (
      await ctx.db
        .query("sessions")
        .withIndex("by_board", (q) => q.eq("boardId", board._id))
        .take(PATIENTS.length)
    ).some((s) => topicsOf(s.plan).some((t) => t.id === a.topicId));
    if (!known) return fail("UNKNOWN_PART");
    await ctx.db.patch(board._id, { first: a.second ? [...rest, a.topicId] : rest });
  },
});
