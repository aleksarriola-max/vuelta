/** What the first screen needs to ask about any plan: Alma's words and questions, never the answers. */
import { query } from "../_generated/server";
import { lang } from "../schema";
import { openQuestion } from "../voice/lines";
import { topicsOf } from "./checks";
import { PLAN_IDS } from "./guides";

export const all = query({
  args: { lang },
  handler: async (_ctx, { lang: l }) =>
    PLAN_IDS.map((plan) => {
      const topic = topicsOf(plan)[0];
      return {
        plan,
        topicId: topic.id,
        ask: [openQuestion(topic, 1)[l], openQuestion(topic, 2)[l]],
        main: topic.scripts.main,
        reteach: topic.scripts.reteach,
      };
    }),
});
