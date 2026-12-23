/**
 * Runs the real screens and the real Convex functions with an in-memory
 * database, without an account, keys or network. Hedra is played by a fake
 * that returns preview/sample.mp4. For local checks only.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

process.env.ADMIN_KEY = "preview-admin-key";
process.env.HEDRA_API_KEY = "preview:preview";
process.env.HEDRA_GENERATION = "on";
process.env.CONVEX_SITE_URL = "http://localhost";
if (process.env.PREVIEW_VOICE) process.env.ASSEMBLYAI_API_KEY = "preview";
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const sample = existsSync(here("sample.mp4")) ? readFileSync(here("sample.mp4")) : Buffer.from("no sample");

/** A robot voice, if espeak-ng is installed, so lips and captions can be checked without a key. */
const robot = ({ text, language }) => {
  const said = spawnSync("espeak-ng", ["-v", language === "Spanish" ? "es-419" : "en-us", "--stdout", text]);
  return said.stdout?.length ? said.stdout : Buffer.alloc(4000);
};

const realFetch = globalThis.fetch;
const started = new Map();
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url));
  if (u.hostname === "preview.files")
    return new Response(sample, { headers: { "Content-Type": "video/mp4" } });
  if (u.hostname === "token.assemblyai.com")
    return new Response(JSON.stringify({ token: "preview" }), { status: 200 });
  if (u.hostname === "tts.us.assemblyai.com")
    return new Response(robot(JSON.parse(init.body)), { headers: { "content-type": "audio/wav" } });
  if (u.hostname === "wsearch.nlm.nih.gov")
    return new Response(
      /dengue/i.test(u.searchParams.get("term") ?? "")
        ? readFileSync(here("library.xml"))
        : "<nlmSearchResult/>",
    );
  if (u.hostname !== "api.hedra.com") return realFetch(url, init);
  const json = (x) => new Response(JSON.stringify(x), { status: 200 });
  const path = u.pathname.replace("/v3", "");
  if (path === "/balance") return json({ balance: 10, currency: "USD" });
  if (path === "/files") return json({ url: "https://preview.files/in" });
  if (path.endsWith("/voices"))
    return json({
      data: [
        { id: "voice_a", name: "Sample A", labels: { language: "en" } },
        { id: "voice_b", name: "Sample B", labels: { language: "es" } },
      ],
      next_cursor: null,
    });
  if (path.endsWith("/estimate"))
    return json({ cost: path.includes("avatar") ? 0.25 : 0.02, currency: "USD" });
  if (path.startsWith("/models/")) {
    const id = `job_${started.size}`;
    started.set(id, path);
    return json({
      job_id: id,
      status: "IN_QUEUE",
      estimated_completion_at: new Date(Date.now() + 15000).toISOString(),
    });
  }
  if (path.endsWith("/status")) return json({ status: "COMPLETED" });
  if (started.get(path.slice(6))?.endsWith("elevenlabs-voice-clone"))
    return json({
      status: "COMPLETED",
      cost: 0,
      outputs: [{ status: "COMPLETED", voice_id: "voice_nurse", url: null }],
    });
  return json({
    status: "COMPLETED",
    cost: 0.02,
    outputs: [
      { status: "COMPLETED", url: "https://preview.files/out", content_type: "video/mp4", duration_ms: 4000 },
    ],
  });
};

let backend;
const vite = await createServer({
  configFile: false,
  root: here(".."),
  define: { "import.meta.env.VITE_CONVEX_URL": JSON.stringify("preview") },
  resolve: { alias: { "convex/react": here("convex-react.ts") } },
  ssr: { noExternal: ["convex-test"] },
  server: { port: Number(process.env.PORT ?? 5199) },
  plugins: [
    react(),
    {
      name: "preview-backend",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const file = req.url?.match(/^\/__storage\/(.+)$/);
          if (file) {
            const t = (await backend).t;
            const stored = await t.run(async (ctx) => {
              // convex-test addresses files by hash, not by id.
              const all = await ctx.db.system.query("_storage").collect();
              const row = all.find((f) => f.sha256 === decodeURIComponent(file[1]));
              return row ? await (await ctx.storage.get(row._id)).arrayBuffer() : null;
            });
            if (!stored) {
              res.writeHead(404);
              return res.end();
            }
            const bytes = Buffer.from(stored);
            const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
            if (!range) {
              res.writeHead(200, {
                "Content-Type": "video/mp4",
                "Content-Length": bytes.length,
                "Accept-Ranges": "bytes",
              });
              return res.end(bytes);
            }
            const from = Number(range[1]);
            const to = range[2] ? Number(range[2]) : bytes.length - 1;
            res.writeHead(206, {
              "Content-Type": "video/mp4",
              "Content-Range": `bytes ${from}-${to}/${bytes.length}`,
              "Content-Length": to - from + 1,
              "Accept-Ranges": "bytes",
            });
            return res.end(bytes.subarray(from, to + 1));
          }
          if (req.url === "/__upload") {
            const chunks = [];
            for await (const c of req) chunks.push(c);
            const blob = new Blob(chunks, { type: req.headers["content-type"] });
            const { t } = await backend;
            return res.end(JSON.stringify({ storageId: await t.run((ctx) => ctx.storage.store(blob)) }));
          }
          if (req.url !== "/__preview") return next();
          let body = "";
          for await (const chunk of req) body += chunk;
          const { kind, name, args } = JSON.parse(body);
          try {
            const { t, ref } = await backend;
            if (name.endsWith("sampleUploadUrl")) return res.end(JSON.stringify({ value: "/__upload" }));
            const value = await t[kind](ref(name), args);
            const text = JSON.stringify({ value: value ?? null }).replace(
              /https:\/\/[^"]*?\/api\/storage\/([^"?]+)[^"]*/g,
              (_, hash) => `/__storage/${encodeURIComponent(hash)}`,
            );
            res.end(text);
          } catch (e) {
            let data = e.data;
            if (typeof data === "string") {
              try {
                data = JSON.parse(data);
              } catch {
                /* keep the text */
              }
            }
            res.end(JSON.stringify({ error: { message: e.message, data } }));
          }
        });
      },
    },
  ],
});
backend = vite.ssrLoadModule("/preview/backend.ts").then((m) => m.create());
await backend;
await vite.listen();
console.log(`Preview: http://localhost:${vite.config.server.port}  (admin key: preview-admin-key)`);
