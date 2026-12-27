import { createHash } from "node:crypto";
import react from "@vitejs/plugin-react";
import { createServer, defineConfig, loadEnv, type Plugin } from "vite";

/** Where the page may talk to. Everything else is refused by the browser, even if a bad script got in. */
function rules(convex: string | undefined, ...scripts: string[]) {
  const cloud = convex ? new URL(convex) : null;
  const server = cloud ? [cloud.origin, cloud.origin.replace(/^http/, "ws")] : [];
  const known = scripts.map((s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`).join(" ");
  return [
    "default-src 'self'",
    `script-src 'self' ${known}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    ["img-src 'self' data: blob:", ...server].join(" "),
    ["media-src 'self' data: blob:", ...server].join(" "),
    ["connect-src 'self' wss://streaming.assemblyai.com", ...server].join(" "),
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

/** The home page in each language, as plain HTML. */
async function written() {
  const at = (file: string) => new URL(file, import.meta.url).pathname;
  const server = await createServer({
    configFile: false,
    root: at("."),
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { "convex/react": at("src/first/noServer.ts") } },
    plugins: [react()],
  });
  try {
    const { first } = await server.ssrLoadModule("/src/first/render.tsx");
    // Named, not asked for: on any other page these pictures would only be in the way.
    const later = (html: string) =>
      html
        .replace(/ src="/g, ' data-src="')
        .replace(/ srcSet="/g, ' data-srcset="')
        .replace(/<link rel="preload"[^>]*>/g, "");
    const en: string = first("en");
    return {
      en: later(en),
      es: later(first("es")),
      big: /<link rel="preload" as="image" href="([^"]+)"/.exec(en)?.[1],
    };
  } finally {
    await server.close();
  }
}

/**
 * Keeps the written page only on the home page, and only in the reader's
 * language. Says the same as browserLang() in src/i18n.ts.
 */
const CHOOSE = `(function(){var f=document.getElementById("first"),h=location.hash.replace(/^#\\/?/,"");if(h){f.remove();return}var l=/^es/i.test(navigator.language)?"es":"en";[].slice.call(f.children).forEach(function(c){if(c.lang!==l)c.remove()});[].slice.call(f.querySelectorAll("img")).forEach(function(i){var s=i.getAttribute("data-srcset");if(s)i.srcset=s;i.src=i.getAttribute("data-src")});[].slice.call(f.querySelectorAll("form")).forEach(function(x){x.inert=true});f.addEventListener("click",function(e){var b=e.target.closest("button");if(b)window.earlyPress=[].indexOf.call(f.querySelectorAll("button"),b)});document.documentElement.lang=l})()`;

/**
 * The first screen depends on what comes after the #, which the server never
 * sees. This tiny script asks for all of that page's code at
 * once, before the app has even started.
 */
export function headStart(convex?: string): Plugin {
  return {
    name: "vuelta-head-start",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      async handler(html, { bundle }) {
        const files = Object.values(bundle ?? {});
        const chunks = files.filter((f) => f.type === "chunk");
        const entry = chunks.find((f) => f.isEntry)?.fileName;
        /** A page's code and everything it needs, so the phone doesn't find them one by one. */
        const code = (name: string) => {
          const all = new Set<string>();
          const add = (file?: string) => {
            if (!file || file === entry || all.has(file)) return;
            all.add(file);
            chunks.find((f) => f.fileName === file)?.imports.forEach(add);
          };
          add(chunks.find((f) => f.isDynamicEntry && f.name === name)?.fileName);
          return [...all];
        };
        const pages = { "": code("Home"), demo: code("Demo"), judge: code("Demo"), p: code("Patient") };
        const page = await written();
        // The home page is already written, so its big picture goes first. Any other page gets code only:
        // asking for pictures there too made the words arrive 1.7 seconds later on a slow phone.
        const inline = `(function(){var p=location.hash.replace(/^#\\/?/,"").split("/")[0];function ask(o){document.head.appendChild(Object.assign(document.createElement("link"),o))}if(!p)ask({rel:"preload",as:"image",href:${JSON.stringify(page.big)},fetchPriority:"high"});(${JSON.stringify(pages)}[p]||[]).forEach(function(f){ask({rel:"modulepreload",href:"/"+f})})})()`;
        const fonts = files
          .map((f) => f.fileName)
          .filter((f) => /inter-latin-opsz-normal-[^/]*\.woff2$/.test(f));
        const preload = fonts
          .map((f) => `<link rel="preload" as="font" type="font/woff2" href="/${f}" crossorigin>`)
          .join("");
        // Right after the charset, which has to be in the first bytes. Nothing runs before the rules.
        return html
          .replace(
            '<meta charset="utf-8" />',
            (charset) =>
              `${charset}<meta http-equiv="Content-Security-Policy" content="${rules(convex, inline, CHOOSE)}" /><script>${inline}</script>${preload}`,
          )
          .replace(
            "<!--first-->",
            () => `<div id="first">${page.en}${page.es}</div><script>${CHOOSE}</script>`,
          );
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), headStart(process.env.VITE_CONVEX_URL ?? loadEnv(mode, process.cwd()).VITE_CONVEX_URL)],
}));
