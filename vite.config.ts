import { createHash } from "node:crypto";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Where the page may talk to. Everything else is refused by the browser, even if a bad script got in. */
function rules(convex: string | undefined, inline: string) {
  const cloud = convex ? new URL(convex) : null;
  const server = cloud ? [cloud.origin, cloud.origin.replace(/^http/, "ws")] : [];
  const hash = createHash("sha256").update(inline).digest("base64");
  return [
    "default-src 'self'",
    `script-src 'self' 'sha256-${hash}'`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    ["img-src 'self' data: blob:", ...server].join(" "),
    ["media-src 'self' blob:", ...server].join(" "),
    ["connect-src 'self' wss://streaming.assemblyai.com", ...server].join(" "),
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

/**
 * The first screen depends on what comes after the #, which the server never
 * sees. This tiny script asks for that page's code, and the home page's
 * street, before the app has even started.
 */
export function headStart(convex?: string): Plugin {
  return {
    name: "vuelta-head-start",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, { bundle }) {
        const files = Object.values(bundle ?? {});
        const chunk = (name: string) =>
          files.find((f) => f.type === "chunk" && f.isDynamicEntry && f.name === name)?.fileName;
        const pages = { "": chunk("Home"), demo: chunk("Demo"), judge: chunk("Demo"), p: chunk("Patient") };
        const inline = `(function(){var p=location.hash.replace(/^#\\/?/,"").split("/")[0],f=${JSON.stringify(pages)}[p],d=document,l;if(f){l=d.createElement("link");l.rel="modulepreload";l.href="/"+f;d.head.appendChild(l)}if(!p){l=d.createElement("link");l.rel="preload";l.as="image";l.type="image/avif";l.fetchPriority="high";l.href="/felt/street-off.avif?v=5";d.head.appendChild(l)}})()`;
        const fonts = files
          .map((f) => f.fileName)
          .filter((f) => /(bricolage-grotesque-latin-wght|next-latin-400)-normal-[^/]*\.woff2$/.test(f));
        const preload = fonts
          .map((f) => `<link rel="preload" as="font" type="font/woff2" href="/${f}" crossorigin>`)
          .join("");
        // Right after the charset, which has to be in the first bytes. Nothing runs before the rules.
        return html.replace(
          '<meta charset="utf-8" />',
          (charset) =>
            `${charset}<meta http-equiv="Content-Security-Policy" content="${rules(convex, inline)}" /><script>${inline}</script>${preload}`,
        );
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), headStart(process.env.VITE_CONVEX_URL ?? loadEnv(mode, process.cwd()).VITE_CONVEX_URL)],
}));
