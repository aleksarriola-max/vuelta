/** Thin client for the Hedra v3 API: https://www.hedra.com/docs */
const BASE = "https://api.hedra.com/v3";

export const AVATAR_MODEL = "hedra-avatar";
export const VOICE_MODEL = "elevenlabs-v3";
export const PORTRAIT_MODEL = "gpt-image-2";

/** Published price, used only for the rough total before any audio exists. */
export const VIDEO_MICROS_PER_SECOND = { "540p": 25_000, "720p": 50_000 } as const;

export type HedraError = { code: string; message: string; retryable: boolean };
export type HedraReply<T> = { ok: true; data: T } | { ok: false; status: number; error: HedraError };

export type SubmitReply = { job_id: string; status: string; estimated_completion_at?: string | null };
export type StatusReply = { status: string; estimated_completion_at?: string | null };
export type JobReply = {
  status: string;
  cost?: number | null;
  error?: { code: string; message: string } | null;
  outputs?: { status?: string; url?: string | null; content_type?: string | null; duration_ms?: number | null; error?: { code: string } | null }[];
};

function authHeader() {
  const key = process.env.HEDRA_API_KEY;
  if (!key) throw new Error("HEDRA_API_KEY is not set in this Convex deployment");
  return `Key ${key}`;
}

/** Throws only when no answer came back at all; HTTP errors are returned. */
export async function hedra<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: string | FormData; idempotencyKey?: string } = {},
): Promise<HedraReply<T>> {
  const headers: Record<string, string> = { Authorization: authHeader() };
  if (typeof init.body === "string") headers["Content-Type"] = "application/json";
  if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${BASE}${path}`, { method: init.method ?? "GET", headers, body: init.body });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON: handled below as an unknown error.
  }
  if (res.ok && data) return { ok: true, data: data as T };
  const e = data?.error ?? data ?? {};
  return {
    ok: false,
    status: res.status,
    error: {
      code: typeof e.code === "string" ? e.code : `HTTP_${res.status}`,
      message: typeof e.message === "string" ? e.message.slice(0, 300) : "Hedra did not explain the error",
      retryable: e.retryable === true,
    },
  };
}

/** Uploading is free. The returned address is a short-lived handle for one request. */
export async function uploadFile(blob: Blob, name: string): Promise<string> {
  const form = new FormData();
  form.append("file", blob, name);
  const reply = await hedra<{ url: string }>("/files", { method: "POST", body: form });
  if (!reply.ok) throw new Error(`Upload refused: ${reply.error.code} ${reply.error.message}`);
  return reply.data.url;
}

export const toMicros = (dollars: number) => Math.ceil(dollars * 1_000_000 - 1e-6);
