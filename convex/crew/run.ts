import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { scriptFor, TOPICS, type Lang } from "../content";
import { hedra, toMicros, VIDEO_MICROS_PER_SECOND, type JobReply } from "../hedra";
import { budgetRow, LIMIT_MICROS } from "../jobs";
import { fail, limitPerMinute, newToken, requireAdmin } from "../lib";
import { lang, variant } from "../schema";
import { checkDraft, examine, seal, type Finding } from "./guards";
import { ask, readSentences, skepticPrompt, TEXT_MODEL, worstCase, writerPrompt } from "./model";
import { TOPIC_LINES } from "./sheet";

const STEP_MS = 900; // Slow enough to follow on screen. The checks themselves take milliseconds.
const MAX_TRIES = 3;

/** Mistakes a visitor can plant in the writer's first draft. */
const FAULTS: Record<string, Record<string, Record<Lang, string>>> = {
  number: {
    dry: {
      en: "For the first 12 hours, keep the wound clean and dry. After that, wash around it with cool water and soap. Don't rub the stitches.",
      es: "Las primeras 12 horas, mantén la herida limpia y seca. Después, lava alrededor con agua fresca y jabón. No frotes los puntos.",
    },
    signs: {
      en: "Look at your wound every day. If it gets redder or leaks yellow pus, it may be infected. So may a fever over 104°F.",
      es: "Mira tu herida todos los días. Si está más roja o le sale pus amarillo, puede estar infectada. También con fiebre de 40 °C.",
    },
    call: {
      en: "If you see pus or the wound opens, call the clinic right away. Call too if it bleeds for 45 minutes.",
      es: "Si ves pus o la herida se abre, llama a la clínica de inmediato. Llama también si sangra 45 minutos.",
    },
  },
  medicine: {
    dry: {
      en: "For the first 24 to 48 hours, keep the wound clean and dry. After that, put antibiotic cream on it. Don't rub the stitches.",
      es: "Las primeras 24 a 48 horas, mantén la herida limpia y seca. Después, ponle crema antibiótica. No frotes los puntos.",
    },
    signs: {
      en: "Look at your wound every day for redness, pus or a fever. If it hurts, take two ibuprofen tablets.",
      es: "Mira tu herida todos los días por si hay enrojecimiento, pus o fiebre. Si duele, toma dos pastillas de ibuprofeno.",
    },
    call: {
      en: "If you see pus or the wound opens, put some ointment on it and call the clinic right away.",
      es: "Si ves pus o la herida se abre, ponle pomada y llama a la clínica de inmediato.",
    },
  },
  softer: {
    dry: {
      en: "For the first 24 to 48 hours, keep the wound clean and dry. After that, wash it with cool water and rub the stitches well.",
      es: "Las primeras 24 a 48 horas, mantén la herida limpia y seca. Después, lávala con agua fresca y frota bien los puntos.",
    },
    signs: {
      en: "Look at your wound every day. Redness, pus and a fever are a normal part of healing, so there's nothing to worry about.",
      es: "Mira tu herida todos los días. El enrojecimiento, el pus y la fiebre son parte de sanar, así que no te preocupes.",
    },
    call: {
      en: "If you see pus or the wound opens, wait and see for a while. Call the clinic now only if it gets worse.",
      es: "Si ves pus o la herida se abre, espera a ver cómo sigue. Llama ahora a la clínica solo si empeora.",
    },
  },
};

const slot = { topicId: v.string(), variant, lang };
const finding = v.object({ guard: v.string(), quote: v.string(), why: v.string() });
const step = v.object({
  agent: v.string(),
  result: v.union(v.literal("done"), v.literal("blocked"), v.literal("waiting")),
  note: v.string(),
  draft: v.optional(v.string()),
  findings: v.optional(v.array(finding)),
});

/** Anyone can run the crew with the built-in writer. It costs nothing. */
export const start = mutation({
  args: {
    ...slot,
    fault: v.optional(v.union(v.literal("number"), v.literal("medicine"), v.literal("softer"))),
  },
  handler: async (ctx, args) => {
    await limitPerMinute(ctx, "crew", 120);
    if (!TOPICS.some((t) => t.id === args.topicId)) return fail("UNKNOWN_TOPIC");
    const token = newToken();
    const id = await ctx.db.insert("crewRuns", {
      ...args,
      token,
      engine: "rules",
      state: "working",
      next: "reader",
      tries: 0,
      draft: "",
      cites: [],
      costMicros: 0,
      steps: [],
    });
    await ctx.scheduler.runAfter(200, internal.crew.run.work, { id });
    return token;
  },
});

/** The same crew with a language model in the writer's and skeptic's seats. Costs a little, so team only. */
export const startModel = mutation({
  args: { adminKey: v.string(), ...slot },
  handler: async (ctx, { adminKey, ...args }) => {
    requireAdmin(adminKey);
    if (process.env.HEDRA_GENERATION !== "on") return fail("GENERATION_OFF");
    if (!TOPICS.some((t) => t.id === args.topicId)) return fail("UNKNOWN_TOPIC");
    const token = newToken();
    const id = await ctx.db.insert("crewRuns", {
      ...args,
      token,
      engine: "model",
      model: TEXT_MODEL,
      state: "working",
      next: "reader",
      tries: 0,
      draft: "",
      cites: [],
      costMicros: 0,
      steps: [],
    });
    await ctx.scheduler.runAfter(0, internal.crew.run.work, { id });
    return token;
  },
});

const view = (r: Doc<"crewRuns">) => ({
  token: r.token,
  topicId: r.topicId,
  variant: r.variant,
  lang: r.lang,
  engine: r.engine,
  model: r.model ?? null,
  fault: r.fault ?? null,
  state: r.state,
  next: r.next,
  tries: r.tries,
  draft: r.draft,
  seal: r.seal ?? null,
  costMicros: r.costMicros,
  steps: r.steps,
  startedAt: r._creationTime,
});

export const get = query({
  args: { token: v.string() },
  handler: async (ctx, a) => {
    const r = await ctx.db
      .query("crewRuns")
      .withIndex("by_token", (q) => q.eq("token", a.token))
      .unique();
    return r ? view(r) : null;
  },
});

/** The latest runs that used a real model and that a person approved. */
export const modelRuns = query({
  args: {},
  handler: async (ctx) =>
    (
      await ctx.db
        .query("crewRuns")
        .withIndex("by_engine_state", (q) => q.eq("engine", "model").eq("state", "approved"))
        .order("desc")
        .take(5)
    ).map(view),
});

export const decide = mutation({
  args: { token: v.string(), approve: v.boolean(), adminKey: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const r = await ctx.db
      .query("crewRuns")
      .withIndex("by_token", (q) => q.eq("token", a.token))
      .unique();
    if (!r || r.state !== "waiting") return fail("NOTHING_TO_DECIDE");
    if (r.engine === "model") requireAdmin(a.adminKey ?? "");
    const steps = r.steps.filter((s) => s.result !== "waiting");
    const at = Date.now();
    if (!a.approve) {
      await ctx.db.patch(r._id, {
        state: "rejected",
        steps: [
          ...steps,
          { agent: "person", result: "blocked", note: "Rejected. These words go no further.", at },
        ],
      });
      return;
    }
    // Checked once more here, so approval can never cover words that fail.
    const again = checkDraft({ topicId: r.topicId, lang: r.lang, variant: r.variant, script: r.draft });
    if (!again.ok) return fail("DRAFT_NO_LONGER_PASSES");
    const seconds = r.draft.split(/\s+/).length / 2.5;
    const price = (seconds * VIDEO_MICROS_PER_SECOND["540p"]) / 1e6;
    await ctx.db.patch(r._id, {
      state: "approved",
      seal: await seal(r.topicId, r.variant, r.lang, r.draft),
      steps: [
        ...steps,
        { agent: "person", result: "done", note: "Approved. The exact words are sealed.", at },
        {
          agent: "director",
          result: "done",
          note: `Would send ${Math.round(seconds)} seconds to Hedra for about $${price.toFixed(2)} at 540p. Nothing was sent: only the team can spend.`,
          at: at + 1,
        },
      ],
    });
  },
});

export const load = internalQuery({
  args: { id: v.id("crewRuns") },
  handler: async (ctx, a) => await ctx.db.get(a.id),
});

export const advance = internalMutation({
  args: {
    id: v.id("crewRuns"),
    step,
    next: v.string(),
    state: v.optional(v.union(v.literal("waiting"), v.literal("stopped"))),
    draft: v.optional(v.string()),
    cites: v.optional(v.array(v.array(v.number()))),
    tried: v.optional(v.boolean()),
  },
  handler: async (ctx, a) => {
    const r = await ctx.db.get(a.id);
    if (!r || r.state !== "working") return;
    await ctx.db.patch(a.id, {
      steps: [...r.steps, { ...a.step, at: Date.now() }],
      next: a.next,
      ...(a.state ? { state: a.state } : {}),
      ...(a.draft !== undefined ? { draft: a.draft } : {}),
      ...(a.cites ? { cites: a.cites } : {}),
      ...(a.tried ? { tries: r.tries + 1 } : {}),
    });
    if (!a.state) await ctx.scheduler.runAfter(STEP_MS, internal.crew.run.work, { id: a.id });
  },
});

/** Text calls share the $8 limit with the videos. */
export const hold = internalMutation({
  args: { micros: v.number() },
  handler: async (ctx, a) => {
    const b = await budgetRow(ctx);
    if (b.reservedMicros + b.spentMicros + a.micros > LIMIT_MICROS) return false;
    await ctx.db.patch(b._id, { reservedMicros: b.reservedMicros + a.micros });
    return true;
  },
});
export const settle = internalMutation({
  args: { id: v.id("crewRuns"), held: v.number(), cost: v.number() },
  handler: async (ctx, a) => {
    const b = await budgetRow(ctx);
    await ctx.db.patch(b._id, {
      reservedMicros: Math.max(0, b.reservedMicros - a.held),
      spentMicros: b.spentMicros + a.cost,
    });
    const r = await ctx.db.get(a.id);
    if (r) await ctx.db.patch(a.id, { costMicros: r.costMicros + a.cost });
  },
});

/** Does exactly one agent's job, writes down what happened, and hands over. */
export const work = internalAction({
  args: { id: v.id("crewRuns") },
  handler: async (ctx, { id }): Promise<void> => {
    const r = await ctx.runQuery(internal.crew.run.load, { id });
    if (!r || r.state !== "working") return;
    const lines = TOPIC_LINES[r.topicId];

    const callModel = async (prompt: string) => {
      const held = await worstCase(prompt);
      if (!(await ctx.runMutation(internal.crew.run.hold, { micros: held })))
        throw new Error("This would pass the $8 limit");
      let cost = held; // if the price can't be confirmed, count the most it could be
      try {
        const reply = await ask(prompt);
        if (reply.jobId) {
          const job = await hedra<JobReply>(`/jobs/${encodeURIComponent(reply.jobId)}`);
          if (job.ok && typeof job.data.cost === "number") cost = toMicros(job.data.cost);
        }
        return reply.data;
      } finally {
        await ctx.runMutation(internal.crew.run.settle, { id, held, cost });
      }
    };
    const stop = (agent: string, note: string) =>
      ctx.runMutation(internal.crew.run.advance, {
        id,
        next: "",
        state: "stopped",
        step: { agent, result: "blocked", note },
      });

    if (r.next === "reader") {
      await ctx.runMutation(internal.crew.run.advance, {
        id,
        next: "writer",
        step: {
          agent: "reader",
          result: "done",
          note: `Opened the approved sheet and took lines ${lines.join(", ")} for this topic. The rest is out of reach.`,
        },
      });
      return;
    }

    if (r.next === "writer") {
      const last = [...r.steps].reverse().find((s) => s.result === "blocked");
      let draft: string, cites: number[][], note: string;
      if (r.engine === "rules") {
        const broken = r.fault && r.tries === 0 ? FAULTS[r.fault][r.topicId][r.lang] : null;
        draft = broken ?? scriptFor(r.topicId, r.variant, r.lang)!;
        cites = checkDraft({
          topicId: r.topicId,
          lang: r.lang,
          variant: r.variant,
          script: draft,
        }).sentences.map((s) => s.cites);
        note = broken
          ? "Wrote a first draft, with the mistake you planted."
          : r.tries
            ? "Rewrote the draft from the approved lines."
            : "Wrote a draft from the approved lines.";
      } else {
        try {
          const data = await callModel(
            writerPrompt(
              r.topicId,
              r.lang,
              r.variant === "reteach",
              last?.findings ? { draft: r.draft, findings: last.findings as Finding[] } : undefined,
            ),
          );
          const sentences = readSentences(data);
          if (!sentences)
            return void (await stop(
              "writer",
              "The model's answer wasn't in the agreed shape, so it was thrown away.",
            ));
          draft = sentences.map((s) => s.text).join(" ");
          cites = sentences.map((s) => s.cites);
          note = r.tries
            ? "Rewrote the draft using the verifier's reasons."
            : "Wrote a draft and cited a line for each sentence.";
        } catch (e) {
          return void (await stop("writer", e instanceof Error ? e.message : "The model did not answer"));
        }
      }
      await ctx.runMutation(internal.crew.run.advance, {
        id,
        next: "verifier",
        draft,
        cites,
        tried: true,
        step: { agent: "writer", result: "done", note, draft },
      });
      return;
    }

    if (r.next === "verifier") {
      // Model citations are checked only when they line up one to one with the sentences.
      const verdict = checkDraft({ topicId: r.topicId, lang: r.lang, variant: r.variant, script: r.draft });
      const cites = r.engine === "model" && r.cites.length === verdict.sentences.length ? r.cites : undefined;
      const result = cites
        ? checkDraft({ topicId: r.topicId, lang: r.lang, variant: r.variant, script: r.draft, cites })
        : verdict;
      if (result.ok) {
        await ctx.runMutation(internal.crew.run.advance, {
          id,
          next: "examiner",
          step: { agent: "verifier", result: "done", note: "All nine guardrails passed." },
        });
      } else {
        const again = r.tries < MAX_TRIES;
        await ctx.runMutation(internal.crew.run.advance, {
          id,
          next: again ? "writer" : "",
          state: again ? undefined : "stopped",
          step: {
            agent: "verifier",
            result: "blocked",
            note: again
              ? "Stopped. Sent back to the writer with reasons."
              : `Stopped after ${MAX_TRIES} drafts. No clip will be made from these words.`,
            findings: result.findings.slice(0, 6),
          },
        });
      }
      return;
    }

    if (r.next === "examiner") {
      const exam = examine(r.topicId, r.variant, r.lang, r.draft);
      if (!exam.ok) {
        const findings = exam.missing.map((m) => ({
          guard: "question",
          quote: r.draft,
          why: `The next question needs the clip to mention: ${m}.`,
        }));
        const again = r.tries < MAX_TRIES;
        await ctx.runMutation(internal.crew.run.advance, {
          id,
          next: again ? "writer" : "",
          state: again ? undefined : "stopped",
          step: {
            agent: "examiner",
            result: "blocked",
            note: "A patient couldn't answer the next question from this clip.",
            findings,
          },
        });
      } else {
        await ctx.runMutation(internal.crew.run.advance, {
          id,
          next: r.engine === "model" ? "skeptic" : "person",
          step: {
            agent: "examiner",
            result: "done",
            note: "The next question can be answered from these words alone.",
          },
        });
      }
      return;
    }

    if (r.next === "skeptic") {
      try {
        const data = await callModel(skepticPrompt(r.topicId, r.lang, r.draft));
        const objection = data && typeof data.objection === "string" ? data.objection.slice(0, 240) : null;
        const answered = data && "objection" in data;
        // The skeptic can raise a doubt for the person to read. It can't approve or change anything.
        await ctx.runMutation(internal.crew.run.advance, {
          id,
          next: "person",
          step: {
            agent: "skeptic",
            result: "done",
            note: objection
              ? `Objection for you to weigh: ${objection}`
              : answered
                ? "Looked for a change in meaning and found none."
                : "Gave no usable answer, so treat this draft as unreviewed.",
          },
        });
      } catch (e) {
        await stop("skeptic", e instanceof Error ? e.message : "The model did not answer");
      }
      return;
    }

    if (r.next === "person") {
      await ctx.runMutation(internal.crew.run.advance, {
        id,
        next: "",
        state: "waiting",
        step: {
          agent: "person",
          result: "waiting",
          note: "Nothing moves until a person reads the draft and decides.",
        },
      });
    }
  },
});
