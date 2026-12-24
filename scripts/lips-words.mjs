/**
 * Makes src/lips/words.json: how the mouth moves for each English word Alma is written to say.
 * From the CMU Pronouncing Dictionary, as packed by cmu-pronouncing-dictionary (ISC).
 *   npm pack cmu-pronouncing-dictionary && tar xzf *.tgz && node scripts/lips-words.mjs package/index.js
 * Run it again when a line has a new word. tests/lips.test.ts says which ones are missing.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createServer } from "vite";

const { dictionary } = await import(pathToFileURL(resolve(process.argv[2])));
const vite = await createServer({ configFile: false, server: { middlewareMode: true }, logLevel: "error" });
const { APPROVED } = await vite.ssrLoadModule("/convex/voice/speech.ts");
const { wordsIn } = await vite.ssrLoadModule("/src/lips/align.ts");
await vite.close();

const MOUTHS =
  "AE AH|AA|AO|EH UH EY|ER|Y IY IH|W UW|OW|AW|OY|AY|HH|R|L|S Z|SH CH JH ZH|DH|F V|T D N TH|K G NG|P B M";
const id = new Map(MOUTHS.split("|").flatMap((group, i) => group.split(" ").map((p) => [p, i + 1])));
const book = {};
const missing = new Set();
for (const word of [...APPROVED.en].flatMap(wordsIn)) {
  const said = dictionary[word];
  if (!said) missing.add(word);
  else
    book[word] = said
      .split(" ")
      .map((p) => String.fromCharCode(97 + id.get(p.replace(/\d/, ""))))
      .join("");
}
writeFileSync(
  "src/lips/words.json",
  JSON.stringify(Object.fromEntries(Object.entries(book).sort(([a], [b]) => (a < b ? -1 : 1)))),
);
console.log(Object.keys(book).length, "words. Not in the dictionary:", [...missing].join(" ") || "none");
