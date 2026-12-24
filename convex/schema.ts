import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const lang = v.union(v.literal("en"), v.literal("es"));
export const variant = v.union(v.literal("main"), v.literal("reteach"));
export const flag = v.union(v.literal("diabetes"), v.literal("thinner"), v.literal("alone"));
export const resolution = v.union(v.literal("540p"), v.literal("720p"));
export const jobKind = v.union(
  v.literal("portrait"),
  v.literal("audio"),
  v.literal("video"),
  v.literal("voice"),
);
export const nurse = v.object({ name: v.string(), speaks: lang });
export const topicStatus = v.union(
  v.literal("pending"),
  v.literal("understood"), // right on the first question
  v.literal("reteaching"), // missed the first question, watching the second clip
  v.literal("recovered"), // right after the second clip
  v.literal("call"), // missed twice: a person should call
  v.literal("helped"), // the nurse talked with them and it is clear now
);
export const feel = v.union(v.literal("better"), v.literal("same"), v.literal("worse"));
/** Days later: still knows when to call, knew it after hearing it again, or needs a person. */
export const checked = v.union(v.literal("understood"), v.literal("recovered"), v.literal("call"));
export const news = v.union(v.literal("worse"), v.literal("worried"), v.literal("forgot"));
export const jobState = v.union(
  v.literal("submitting"),
  v.literal("uncertain"), // we never heard back from the submit; money stays reserved
  v.literal("running"),
  v.literal("ready"),
  v.literal("failed"),
);

export default defineSchema({
  // A nurse's board. Every demo visitor gets their own.
  boards: defineTable({
    token: v.string(),
    kind: v.union(v.literal("demo"), v.literal("test")),
    first: v.optional(v.array(v.string())), // parts where a doctor chose to begin with the second explanation
  }).index("by_token", ["token"]),

  // One (fictional) patient on a board.
  sessions: defineTable({
    boardId: v.id("boards"),
    token: v.string(),
    kind: v.union(v.literal("demo"), v.literal("test")),
    patient: v.string(),
    lang,
    plan: v.optional(v.string()), // why they came, from care/guides.ts. Without one, stitches.
    flags: v.optional(v.array(flag)), // what else is true about them
    topicIndex: v.number(),
    phase: v.union(v.literal("watch"), v.literal("ask"), v.literal("done")),
    attempt: v.number(),
    statuses: v.array(topicStatus),
    openedAt: v.optional(v.number()),
    finishedAt: v.optional(v.number()),
    calledAt: v.optional(v.number()),
    alert: v.optional(v.union(v.literal("urgent"), v.literal("distress"))), // said something a person must see now
    auto: v.optional(v.boolean()), // a pretend patient that answers by itself
  })
    .index("by_token", ["token"])
    .index("by_board", ["boardId"])
    .index("by_kind_finished", ["kind", "finishedAt"]),

  answers: defineTable({
    sessionId: v.id("sessions"),
    topicId: v.string(),
    attempt: v.number(),
    choice: v.optional(v.number()), // picked from the list
    said: v.optional(v.string()), // or said in their own words; deleted after a day
    fresh: v.optional(v.literal(true)), // still holds words. Goes away with them
    correct: v.boolean(),
    simulated: v.boolean(), // pressed "show me a wrong answer"
  })
    .index("by_session", ["sessionId"])
    .index("by_said", ["said"])
    .index("by_fresh", ["fresh"]),

  // One patient after going home. Results only: how they feel, and if they still know when to call.
  // Never their words. Deleted after 30 days, or as soon as the patient stops sharing.
  homes: defineTable({
    sessionId: v.id("sessions"),
    boardId: v.id("boards"),
    leftAt: v.number(),
    skipped: v.number(), // days the demo jumped ahead
    shares: v.boolean(), // the patient said the nurse can see this
    family: v.optional(v.string()), // the link the patient gave to someone at home
    felt: v.array(v.object({ day: v.number(), how: feel })),
    check: v.optional(v.object({ day: v.number(), result: checked })),
    open: v.array(news), // what the nurse still has to talk with them about
    talkedAt: v.optional(v.number()), // the last time she did
  })
    .index("by_session", ["sessionId"])
    .index("by_board", ["boardId"])
    .index("by_family", ["family"]),

  // One thing the patient said, and what we took it to mean. Deleted after a day.
  turns: defineTable({
    sessionId: v.id("sessions"),
    topicId: v.string(),
    attempt: v.number(),
    said: v.string(),
    spoken: v.boolean(),
    outcome: v.string(),
    ideas: v.array(v.string()),
    missing: v.array(v.string()),
  }).index("by_session", ["sessionId"]),

  // What a patient is saying right now. Gone as soon as they confirm it.
  speaking: defineTable({
    sessionId: v.id("sessions"),
    boardId: v.id("boards"),
    text: v.string(),
    checking: v.boolean(),
  })
    .index("by_session", ["sessionId"])
    .index("by_board", ["boardId"]),

  // Questions the approved sheet doesn't answer. A person has to.
  nurseNotes: defineTable({ sessionId: v.id("sessions"), text: v.string() }).index("by_session", [
    "sessionId",
  ]),

  // One Hedra generation. A "ready" row is also the cached file.
  jobs: defineTable({
    kind: jobKind,
    cacheKey: v.string(),
    model: v.string(),
    label: v.string(),
    topicId: v.optional(v.string()),
    variant: v.optional(variant),
    lang: v.optional(lang),
    resolution: v.optional(resolution),
    script: v.optional(v.string()),
    chainVideo: v.optional(resolution), // when this audio is ready, make the video
    state: jobState,
    estimateMicros: v.number(),
    costMicros: v.optional(v.number()),
    costSource: v.optional(v.union(v.literal("hedra"), v.literal("estimate"))),
    requestBody: v.optional(v.string()), // kept only until Hedra confirms the job, for a safe resend
    hedraJobId: v.optional(v.string()),
    etaAt: v.optional(v.number()),
    submittedAt: v.optional(v.number()),
    webhookAt: v.optional(v.number()),
    readyAt: v.optional(v.number()),
    polls: v.number(),
    error: v.optional(v.string()),
    voiceId: v.optional(v.string()), // what a voice job makes instead of a file
    nurse: v.optional(nurse),
    sampleId: v.optional(v.id("_storage")), // the nurse's recording, deleted when the job ends
    storageId: v.optional(v.id("_storage")),
    durationMs: v.optional(v.number()),
    approvedAt: v.optional(v.number()), // a person watched it; only then can patients see it
    retiredAt: v.optional(v.number()), // replaced on purpose, so the cache ignores it
  })
    .index("by_cacheKey", ["cacheKey"])
    .index("by_state", ["state"])
    .index("by_hedraJobId", ["hedraJobId"])
    .index("by_slot", ["kind", "topicId", "variant", "lang"]),

  // One pass of the crew over one clip's words.
  crewRuns: defineTable({
    token: v.string(),
    topicId: v.string(),
    variant,
    lang,
    engine: v.union(v.literal("rules"), v.literal("model")),
    model: v.optional(v.string()),
    fault: v.optional(v.string()), // the mistake a visitor asked the writer to make
    state: v.union(
      v.literal("working"),
      v.literal("waiting"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("stopped"),
    ),
    next: v.string(),
    tries: v.number(),
    draft: v.string(),
    cites: v.array(v.array(v.number())),
    seal: v.optional(v.string()),
    costMicros: v.number(),
    steps: v.array(
      v.object({
        agent: v.string(),
        result: v.union(v.literal("done"), v.literal("blocked"), v.literal("waiting")),
        note: v.string(),
        draft: v.optional(v.string()),
        findings: v.optional(v.array(v.object({ guard: v.string(), quote: v.string(), why: v.string() }))),
        at: v.number(),
      }),
    ),
  })
    .index("by_token", ["token"])
    .index("by_engine_state", ["engine", "state"]),

  // Single row. Money is stored in millionths of a dollar.
  budget: defineTable({ reservedMicros: v.number(), spentMicros: v.number() }),

  // Single row.
  settings: defineTable({
    voiceEn: v.optional(v.string()),
    voiceEs: v.optional(v.string()),
    portraitId: v.optional(v.id("_storage")),
    webhookPublicKey: v.optional(v.string()),
    // A real nurse who agreed to lend her voice. Alma speaks with it, in languages the nurse doesn't.
    nurse: v.optional(v.object({ ...nurse.fields, voiceId: v.string(), agreedAt: v.number() })),
  }),

  // Alma's written lines, spoken once and kept.
  voiceLines: defineTable({
    key: v.string(),
    storageId: v.id("_storage"),
    // How many steps of 1.5 dB we raised it (voice/louder.ts). Missing in the first ones we made.
    raised: v.optional(v.number()),
  }).index("by_key", ["key"]),

  // What the public medical library answered. Holds the words someone searched for, so it lasts one day.
  library: defineTable({
    key: v.string(),
    hits: v.array(v.object({ title: v.string(), url: v.string(), summary: v.string() })),
  }).index("by_key", ["key"]),

  // When each listening session may start. One minute of history.
  earStarts: defineTable({ at: v.number() }).index("by_at", ["at"]),

  webhookEvents: defineTable({ webhookId: v.string() }).index("by_webhookId", ["webhookId"]),

  // Fixed one-minute windows, so the public buttons cannot flood the database.
  rateWindows: defineTable({ name: v.string(), minute: v.number(), count: v.number() }).index("by_name", [
    "name",
  ]),
});
