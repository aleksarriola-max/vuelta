import { ed25519 } from "@noble/curves/ed25519.js";
import { vi } from "vitest";

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
export const secret = new Uint8Array(32).fill(7);
export const publicKey = btoa(String.fromCharCode(...ed25519.getPublicKey(secret)));

/** Stands in for Hedra's API. Follows the shapes published in @hedra/sdk 10.0.0. */
export function fakeHedra(options: { price?: number } = {}) {
  const state = {
    price: options.price ?? 0.25,
    submits: [] as { model: string; key: string | null; body: any }[],
    byKey: new Map<string, string>(),
    jobStatus: "COMPLETED" as "IN_PROGRESS" | "COMPLETED" | "FAILED",
    cost: 0.2 as number | undefined,
    submitMode: "ok" as "ok" | "drop" | "refuse",
    down: false,
    downloadsWithKey: 0,
  };
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
  vi.stubGlobal("fetch", async (url: string | URL, init: RequestInit = {}) => {
    const u = new URL(String(url));
    if (state.down) throw new Error("connection refused");
    const headers = new Headers(init.headers);
    if (u.hostname === "files.example") {
      if (headers.has("Authorization")) state.downloadsWithKey++;
      return new Response(new Blob(["media bytes"], { type: "video/mp4" }));
    }
    if (u.hostname !== "api.hedra.com") throw new Error(`Unexpected host ${u.hostname}`);
    if (headers.get("Authorization") !== "Key test:secret")
      return json({ code: "UNAUTHORIZED", message: "no" }, 401);
    const path = u.pathname.replace("/v3", "");
    if (path === "/files")
      return json({ url: `https://files.example/in/${Math.random()}`, content_type: "x", expires_at: "x" });
    if (path.endsWith("/estimate")) return json({ model: "m", cost: state.price, currency: "USD" });
    if (path === "/webhooks/public-key") return json({ algorithm: "ed25519", public_key: publicKey });
    const submit = path.match(/^\/models\/([^/]+)$/);
    if (submit) {
      if (state.submitMode === "refuse")
        return json({ code: "INSUFFICIENT_BALANCE", message: "Add funds" }, 402);
      const key = headers.get("Idempotency-Key");
      state.submits.push({ model: submit[1], key, body: JSON.parse(String(init.body)) });
      const id = state.byKey.get(key!) ?? `job_${state.byKey.size + 1}`;
      state.byKey.set(key!, id);
      if (state.submitMode === "drop") throw new Error("connection reset");
      return json(
        { job_id: id, model: submit[1], status: "IN_QUEUE", estimated_completion_at: "2027-01-01T00:00:00Z" },
        202,
      );
    }
    if (path.endsWith("/status")) return json({ status: state.jobStatus });
    if (path.startsWith("/jobs/")) {
      const model = state.submits.find((s) => state.byKey.get(s.key!) === path.slice(6))?.model;
      if (model === "elevenlabs-voice-clone" && state.jobStatus === "COMPLETED")
        return json({
          status: "COMPLETED",
          cost: state.cost,
          outputs: [{ status: "COMPLETED", voice_id: "voice_nurse", url: null }],
        });
      return json({
        status: state.jobStatus,
        cost: state.cost,
        error: state.jobStatus === "FAILED" ? { code: "MODERATION_FAILED", message: "x" } : null,
        outputs:
          state.jobStatus === "COMPLETED"
            ? [
                {
                  status: "COMPLETED",
                  url: "https://files.example/out",
                  content_type: "video/mp4",
                  duration_ms: 8000,
                },
              ]
            : [],
      });
    }
    return json({ code: "NOT_FOUND", message: path }, 404);
  });
  return state;
}

export async function signedWebhook(
  jobId: string,
  over: { at?: number; id?: string; tamper?: boolean; redelivery?: string } = {},
) {
  const body = JSON.stringify({ job_id: jobId, status: "COMPLETED", outputs: [] });
  const h = {
    ts: String(Math.floor((over.at ?? Date.now()) / 1000)),
    id: over.id ?? "wh_1",
    event: "job.completed",
    redelivery: over.redelivery ?? "false",
  };
  const digest = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body))));
  const signature = hex(
    ed25519.sign(new TextEncoder().encode([h.ts, h.id, h.event, h.redelivery, digest].join("\n")), secret),
  );
  return {
    method: "POST",
    body: over.tamper ? body.replace(jobId, "job_999") : body,
    headers: {
      "X-Hedra-Webhook-Timestamp": h.ts,
      "X-Hedra-Webhook-Id": h.id,
      "X-Hedra-Webhook-Event": h.event,
      "X-Hedra-Webhook-Redelivery": h.redelivery,
      "X-Hedra-Webhook-Signature": signature,
    },
  };
}
