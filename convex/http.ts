import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { hedra } from "./hedra";
import { verifyWebhook } from "./webhook";

const http = httpRouter();

http.route({
  path: "/hedra-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const raw = new Uint8Array(await request.arrayBuffer());
    let publicKey =
      process.env.HEDRA_WEBHOOK_PUBLIC_KEY ??
      (await ctx.runQuery(internal.jobs.settings, {}))?.webhookPublicKey;
    if (!publicKey) {
      const reply = await hedra<{ public_key: string }>("/webhooks/public-key");
      if (!reply.ok) return new Response("Key unavailable", { status: 503 });
      publicKey = reply.data.public_key;
      await ctx.runMutation(internal.jobs.savePublicKey, { publicKey });
    }
    if (!(await verifyWebhook(request.headers, raw, publicKey, Date.now())))
      return new Response("Bad signature", { status: 401 });

    const body = JSON.parse(new TextDecoder().decode(raw)) as { job_id?: string };
    if (!body.job_id) return new Response("Nothing to do", { status: 200 });
    // The message only wakes us up. The result itself is read from Hedra's API.
    const outcome = await ctx.runMutation(internal.jobs.webhookArrived, {
      webhookId: request.headers.get("X-Hedra-Webhook-Id")!,
      hedraJobId: body.job_id,
      redelivery: request.headers.get("X-Hedra-Webhook-Redelivery") === "true",
    });
    return new Response(outcome, { status: outcome === "unknown_job" ? 503 : 200 });
  }),
});

export default http;
