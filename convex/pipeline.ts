import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, type ActionCtx } from "./_generated/server";
import { checkDraft } from "./crew/guards";
import { scriptFor, TOPICS, type Lang, type Variant } from "./content";
import {
  AVATAR_MODEL,
  CLONE_MODEL,
  hedra,
  PORTRAIT_MODEL,
  toMicros,
  uploadFile,
  VOICE_MODEL,
  type JobReply,
  type StatusReply,
  type SubmitReply,
} from "./hedra";
// Types only, erased from the build: the compiler checks our requests against Hedra's SDK.
import type { Hedra } from "@hedra/sdk";
import { lang, nurse, resolution, variant } from "./schema";
import { showcaseOf } from "./showcaseScripts";

export type StartResult =
  | { outcome: "created" | "exists"; id: Id<"jobs"> }
  | { outcome: "over_limit" }
  | { outcome: "refused"; error: string };
type Resolution = "540p" | "720p";
type Slot = { topicId: string; variant: Variant; lang: Lang };

// An invented person. Never swap this for a photo of someone real.
const PORTRAIT_PROMPT =
  "Photorealistic head-and-shoulders portrait of a fictional nurse in her forties, warm and calm, facing the camera, mouth closed, plain teal scrubs with no logo or text, soft even light, plain pale green background, centered, nothing in front of the face.";
const AVATAR_PROMPT =
  "The nurse in the picture calmly explains home care to a patient, looking at the camera with a warm expression, natural small head movements, steady framing. She keeps exactly the look and materials of the picture.";

const refused = (error: string): StartResult => ({ outcome: "refused", error });
const eta = (iso?: string | null) => (iso && Number.isFinite(Date.parse(iso)) ? Date.parse(iso) : undefined);
const webhookUrl = () => process.env.HEDRA_WEBHOOK_URL ?? `${process.env.CONVEX_SITE_URL}/api/hedra-webhook`;

function blockedReason() {
  // Development and production have separate databases, so a second deployment
  // would have a second budget. Only the one with this switch may spend.
  if (process.env.HEDRA_GENERATION !== "on") return "Generation is off in this deployment";
  if (!process.env.HEDRA_API_KEY) return "HEDRA_API_KEY is not set";
  return null;
}

type JobFields = {
  kind: "portrait" | "audio" | "video" | "voice";
  cacheKey: string;
  model: string;
  label: string;
  topicId?: string;
  variant?: Variant;
  lang?: Lang;
  resolution?: Resolution;
  script?: string;
  chainVideo?: Resolution;
  nurse?: { name: string; speaks: Lang };
  sampleId?: Id<"_storage">;
};

/** Price it, set the money aside, then submit. */
async function run(ctx: ActionCtx, fields: JobFields, input: Record<string, unknown>): Promise<StartResult> {
  const quote = await hedra<{ cost: number; currency: string }>(`/models/${fields.model}/estimate`, {
    method: "POST",
    body: JSON.stringify({ input }),
  });
  if (!quote.ok) return refused(`Estimate: ${quote.error.code} ${quote.error.message}`);
  if (quote.data.currency !== "USD" || typeof quote.data.cost !== "number")
    return refused("The estimate was not a price in dollars");

  const requestBody = JSON.stringify({ input, webhook: webhookUrl() });
  const saved = await ctx.runMutation(internal.jobs.reserve, {
    ...fields,
    estimateMicros: toMicros(quote.data.cost),
    requestBody,
  });
  if (saved.outcome === "created") await submit(ctx, saved.id, fields.model, requestBody);
  return saved;
}

/** The job's own id is the idempotency key, so resending can never buy it twice. */
async function submit(ctx: ActionCtx, id: Id<"jobs">, model: string, body: string) {
  let reply;
  try {
    reply = await hedra<SubmitReply>(`/models/${model}`, { method: "POST", body, idempotencyKey: id });
  } catch (e) {
    await ctx.runMutation(internal.jobs.uncertain, {
      id,
      error: `No answer from Hedra: ${e instanceof Error ? e.message : "network error"}`,
    });
    return;
  }
  if (reply.ok && reply.data.job_id) {
    await ctx.runMutation(internal.jobs.submitted, {
      id,
      hedraJobId: reply.data.job_id,
      etaAt: eta(reply.data.estimated_completion_at),
    });
  } else if (reply.ok || reply.status >= 500 || reply.status === 409) {
    await ctx.runMutation(internal.jobs.uncertain, {
      id,
      error: reply.ok ? "Hedra answered without a job id" : `${reply.error.code}: ${reply.error.message}`,
    });
  } else {
    await ctx.runMutation(internal.jobs.finish, {
      id,
      costMicros: 0,
      error: `${reply.error.code}: ${reply.error.message}`,
    });
  }
}

export const resend = internalAction({
  args: { id: v.id("jobs") },
  handler: async (ctx, a) => {
    if (blockedReason()) return;
    const job = await ctx.runQuery(internal.jobs.get, a);
    if (job?.state === "uncertain" && job.requestBody) await submit(ctx, job._id, job.model, job.requestBody);
  },
});

export const startPortrait = internalAction({
  args: {},
  handler: async (ctx): Promise<StartResult> => {
    const blocked = blockedReason();
    if (blocked) return refused(blocked);
    const input = {
      prompt: PORTRAIT_PROMPT,
      aspect_ratio: "1:1",
      resolution: "1K",
      quality: "medium",
      output_format: "png",
    } satisfies Hedra.InputGptImage2;
    const cacheKey = JSON.stringify(["portrait", PORTRAIT_MODEL, input]);
    const live = await ctx.runQuery(internal.jobs.findLive, { cacheKey });
    if (live) return { outcome: "exists", id: live._id };
    return await run(
      ctx,
      { kind: "portrait", cacheKey, model: PORTRAIT_MODEL, label: "Presenter portrait" },
      input,
    );
  },
});

/**
 * Clones the voice of a nurse who agreed to it, from one recording. Alma can
 * then explain in a language that nurse doesn't speak, and still sound like her.
 * The recording is deleted as soon as the job ends, or if it never starts.
 */
export const startNurseVoice = internalAction({
  args: { sampleId: v.id("_storage"), nurse },
  handler: async (ctx, a): Promise<StartResult> => {
    const stop = async (error: string) => {
      await ctx.storage.delete(a.sampleId);
      return refused(error);
    };
    const blocked = blockedReason();
    if (blocked) return await stop(blocked);
    const sample = await ctx.storage.get(a.sampleId);
    if (!sample) return refused("The recording is missing");
    if (!sample.type.startsWith("audio/")) return await stop("That file isn't a recording");
    if (sample.size > 20_000_000) return await stop("Keep the recording under 20 MB");
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await sample.arrayBuffer()));
    const cacheKey = JSON.stringify(["voice", CLONE_MODEL, [...digest].join(".")]);
    const live = await ctx.runQuery(internal.jobs.findLive, { cacheKey });
    if (live) {
      await ctx.storage.delete(a.sampleId);
      return { outcome: "exists", id: live._id };
    }
    let url;
    try {
      const kind = sample.type.slice(6).split(";")[0].replace("x-", "");
      const ending = ({ mpeg: "mp3", mp4: "m4a" } as Record<string, string>)[kind] ?? kind;
      url = await uploadFile(sample, `nurse-voice.${ending}`);
    } catch (e) {
      return await stop(e instanceof Error ? e.message : "Upload failed");
    }
    const result = await run(
      ctx,
      {
        kind: "voice",
        cacheKey,
        model: CLONE_MODEL,
        label: `The voice of ${a.nurse.name}`,
        nurse: a.nurse,
        sampleId: a.sampleId,
      },
      {
        name: `Vuelta, ${a.nurse.name}`,
        audio: { source: "url", url },
      } satisfies Hedra.InputElevenlabsVoiceClone,
    );
    if (result.outcome !== "created") await ctx.storage.delete(a.sampleId);
    return result;
  },
});

const label = (s: Slot) =>
  showcaseOf(s.topicId)
    ? `Showcase: ${showcaseOf(s.topicId)!.title}`
    : `${TOPICS.find((t) => t.id === s.topicId)?.name.en}, ${s.variant === "main" ? "first clip" : "second clip"}, ${s.lang === "en" ? "English" : "Spanish"}`;

/** Showcase clips exist once, in English. */
const wordsFor = (s: Slot) =>
  showcaseOf(s.topicId)
    ? s.variant === "main" && s.lang === "en"
      ? showcaseOf(s.topicId)!.script
      : undefined
    : scriptFor(s.topicId, s.variant, s.lang);

/** Everything that changes the sound is in the key. */
function audioInput(script: string, voiceId: string, language: Lang) {
  const input = {
    text: script,
    voice_id: voiceId,
    language,
    stability: 0.6,
    speed: 0.95,
  } satisfies Hedra.InputElevenlabsV3;
  return { input, cacheKey: JSON.stringify(["audio", VOICE_MODEL, input]) };
}

/** Makes the voice if needed, then the video. Safe to call again at any point. */
export const startClip = internalAction({
  args: { topicId: v.string(), variant, lang, resolution },
  handler: async (ctx, a): Promise<StartResult> => {
    const blocked = blockedReason();
    if (blocked) return refused(blocked);
    const script = wordsFor(a);
    if (!script) return refused("Unknown topic");
    // The same guardrails the crew uses, checked again right before money is spent.
    // Showcase words are fixed by the owner and tell no patient what to do.
    const verdict = showcaseOf(a.topicId)
      ? { ok: true as const, findings: [] }
      : checkDraft({ topicId: a.topicId, variant: a.variant, lang: a.lang, script });
    if (!verdict.ok) return refused(`Guardrails stopped this script: ${verdict.findings[0].guard}`);
    const settings = await ctx.runQuery(internal.jobs.settings, {});
    const voiceId = a.lang === "en" ? settings?.voiceEn : settings?.voiceEs;
    if (!voiceId) return refused("Choose a voice for this language first");
    if (!settings?.portraitId) return refused("Add the presenter portrait first");

    const { input, cacheKey } = audioInput(script, voiceId, a.lang);
    const live = await ctx.runQuery(internal.jobs.findLive, { cacheKey });
    if (live) {
      const state = await ctx.runMutation(internal.jobs.chain, { id: live._id, resolution: a.resolution });
      if (state === "ready") return await ctx.runAction(internal.pipeline.startVideo, a);
      return { outcome: "exists", id: live._id };
    }
    return await run(
      ctx,
      {
        kind: "audio",
        cacheKey,
        model: VOICE_MODEL,
        label: `Voice: ${label(a)}`,
        topicId: a.topicId,
        variant: a.variant,
        lang: a.lang,
        script,
        chainVideo: a.resolution,
      },
      input,
    );
  },
});

export const startVideo = internalAction({
  args: { topicId: v.string(), variant, lang, resolution },
  handler: async (ctx, a): Promise<StartResult> => {
    const blocked = blockedReason();
    if (blocked) return refused(blocked);
    const script = wordsFor(a);
    const settings = await ctx.runQuery(internal.jobs.settings, {});
    const voiceId = a.lang === "en" ? settings?.voiceEn : settings?.voiceEs;
    if (!script || !voiceId || !settings?.portraitId) return refused("Script, voice or portrait is missing");
    const audioKey = audioInput(script, voiceId, a.lang).cacheKey;
    const audio = await ctx.runQuery(internal.jobs.findLive, { cacheKey: audioKey });
    if (audio?.state !== "ready" || !audio.storageId) return refused("The voice is not ready");

    const look = { prompt: AVATAR_PROMPT, aspect_ratio: "1:1" as const, resolution: a.resolution };
    const cacheKey = JSON.stringify(["video", AVATAR_MODEL, look, settings.portraitId, audioKey]);
    const live = await ctx.runQuery(internal.jobs.findLive, { cacheKey });
    if (live) return { outcome: "exists", id: live._id };

    const [portraitBlob, audioBlob] = await Promise.all([
      ctx.storage.get(settings.portraitId),
      ctx.storage.get(audio.storageId),
    ]);
    if (!portraitBlob || !audioBlob) return refused("A stored file is missing");
    let portraitUrl, audioUrl;
    try {
      [portraitUrl, audioUrl] = await Promise.all([
        uploadFile(portraitBlob, "portrait.png"),
        uploadFile(audioBlob, "voice.mp3"),
      ]);
    } catch (e) {
      return refused(e instanceof Error ? e.message : "Upload failed");
    }
    return await run(
      ctx,
      {
        kind: "video",
        cacheKey,
        model: AVATAR_MODEL,
        label: label(a),
        topicId: a.topicId,
        variant: a.variant,
        lang: a.lang,
        resolution: a.resolution,
        script,
      },
      {
        ...look,
        start_image: { source: "url", url: portraitUrl },
        audio: { source: "url", url: audioUrl },
      } satisfies Hedra.InputHedraAvatar,
    );
  },
});

/** Asks how a job is going and, when it is done, copies the file into Convex. Never submits. */
export const check = internalAction({
  args: { id: v.id("jobs"), follow: v.boolean() },
  handler: async (ctx, a): Promise<void> => {
    const job = await ctx.runQuery(internal.jobs.get, { id: a.id });
    if (job?.state !== "running" || !job.hedraJobId) return;
    const later = async (etaAt?: number) =>
      void (await ctx.runMutation(internal.jobs.progress, { id: a.id, etaAt, follow: a.follow }));
    try {
      const status = await hedra<StatusReply>(`/jobs/${encodeURIComponent(job.hedraJobId)}/status`);
      if (!status.ok) return await later();
      if (status.data.status !== "COMPLETED" && status.data.status !== "FAILED")
        return await later(eta(status.data.estimated_completion_at));

      const result = await hedra<JobReply>(`/jobs/${encodeURIComponent(job.hedraJobId)}`);
      if (!result.ok) return await later();
      const costMicros = typeof result.data.cost === "number" ? toMicros(result.data.cost) : undefined;
      const output = result.data.outputs?.[0];
      if (
        result.data.status === "FAILED" ||
        !output ||
        output.status === "FAILED" ||
        output.status === "EXPIRED"
      ) {
        const why = result.data.error ?? output?.error;
        await ctx.runMutation(internal.jobs.finish, {
          id: a.id,
          costMicros,
          error: why ? why.code : `Output ${output?.status ?? "missing"}`,
        });
        return;
      }
      if (output.voice_id) {
        await ctx.runMutation(internal.jobs.finish, { id: a.id, voiceId: output.voice_id, costMicros });
        return;
      }
      if (!output.url) return await later();
      // The download host must not receive our API key.
      const file = await fetch(output.url);
      if (!file.ok) return await later();
      const blob = await file.blob();
      if (blob.size === 0) return await later();
      const storageId = await ctx.storage.store(
        output.content_type ? new Blob([blob], { type: output.content_type }) : blob,
      );
      const settled = await ctx.runMutation(internal.jobs.finish, {
        id: a.id,
        storageId,
        durationMs: output.duration_ms ?? undefined,
        costMicros,
      });
      if (!settled) await ctx.storage.delete(storageId);
    } catch {
      await later(); // network trouble: ask again, never resubmit
    }
  },
});
