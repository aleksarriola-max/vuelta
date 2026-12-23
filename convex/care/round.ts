/** What the first screen needs to ask about any plan: Alma's words and questions, never the answers. */
import { v } from "convex/values";
import { query } from "../_generated/server";
import type { Lang, Topic } from "../content";
import { lang } from "../schema";
import { openQuestion } from "../voice/lines";
import { topicsOf } from "./checks";
import { PLAN_IDS } from "./guides";

const ask = (plan: string, l: Lang, topic: Topic) => ({
  plan,
  topicId: topic.id,
  ask: [openQuestion(topic, 1)[l], openQuestion(topic, 2)[l]],
  main: topic.scripts.main,
  reteach: topic.scripts.reteach,
});

export const all = query({
  args: { lang },
  handler: async (_ctx, { lang: l }) => PLAN_IDS.map((plan) => ask(plan, l, topicsOf(plan)[0])),
});

/** The last part of a plan, always about when to call. Asked again days after going home. */
export const last = query({
  args: { lang, plan: v.string() },
  handler: async (_ctx, { lang: l, plan }) => {
    const id = PLAN_IDS.find((p) => p === plan);
    return id ? ask(id, l, topicsOf(id).at(-1)!) : null;
  },
});
