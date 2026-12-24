/**
 * Keeps the first screen light for a slow phone. Run after a build.
 * If this fails, something heavy moved to the front: split it, or load it later.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";

const assets = readdirSync("dist/assets");
const zipped = (f) => gzipSync(readFileSync(`dist/assets/${f}`)).length / 1024;
const art = (f) => statSync(`dist/felt/${f}`).size / 1024;
const start = assets.filter((f) => /^index-.*\.(js|css)$/.test(f));
const checks = [
  ["code every page needs", start.reduce((n, f) => n + zipped(f), 0), 150],
  [
    "art before anything moves, on a phone",
    ["tonight-home.avif", "nurse-still.avif"].reduce((n, f) => n + art(f), 0),
    240,
  ],
  [
    "moving art on a phone",
    ["nurse-small.avif", "tonight-home.mp4", "tonight-wet.mp4", "tonight-dry.mp4"].reduce(
      (n, f) => n + art(f),
      0,
    ),
    1000,
  ],
];
let heavy = false;
for (const [what, kb, most] of checks) {
  console.log(`${kb > most ? "TOO HEAVY" : "ok"}  ${what}: ${Math.round(kb)} KB of ${most}`);
  heavy ||= kb > most;
}
const page = readFileSync("dist/index.html", "utf8");
if (!/Content-Security-Policy/.test(page.slice(0, 1024)) || !/connect-src[^;]*https:/.test(page)) {
  console.log("MISSING  the page's security rules, or the server's address in them");
  heavy = true;
}
process.exit(heavy ? 1 : 0);
