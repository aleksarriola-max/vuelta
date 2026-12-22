import { ed25519 } from "@noble/curves/ed25519.js";

const MAX_AGE_SECONDS = 300;
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
const toHex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Checks Hedra's ed25519 signature over five newline-separated fields:
 * timestamp, webhook id, event, redelivery flag and SHA-256 of the raw body.
 */
export async function verifyWebhook(
  headers: Headers,
  rawBody: Uint8Array<ArrayBuffer>,
  publicKeyBase64: string,
  nowMs: number,
) {
  const timestamp = headers.get("X-Hedra-Webhook-Timestamp") ?? "";
  const id = headers.get("X-Hedra-Webhook-Id") ?? "";
  const event = headers.get("X-Hedra-Webhook-Event") ?? "";
  const redelivery = headers.get("X-Hedra-Webhook-Redelivery");
  const signature = headers.get("X-Hedra-Webhook-Signature") ?? "";
  if (!id || !/^\d+$/.test(timestamp) || !/^[0-9a-f]{128}$/i.test(signature)) return false;
  if (Math.abs(nowMs / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false;

  const bodyHash = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", rawBody)));
  const publicKey = Uint8Array.from(atob(publicKeyBase64), (c) => c.charCodeAt(0));
  // The docs do not say how a missing flag is signed, so try both readings.
  const flags = redelivery === null ? ["false", ""] : [redelivery];
  return flags.some((flag) => {
    const message = new TextEncoder().encode([timestamp, id, event, flag, bodyHash].join("\n"));
    try {
      return ed25519.verify(fromHex(signature), message, publicKey);
    } catch {
      return false;
    }
  });
}
