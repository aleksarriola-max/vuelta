/** --list prints what scripts/embedding.py needs. Without it, prints the comparison. */
import { createServer } from "vite";
const vite = await createServer({ configFile: false, server: { middlewareMode: true }, logLevel: "error" });
const { ANSWERS, versus } = await vite.ssrLoadModule("/eval/versus.ts");
const { TOPICS } = await vite.ssrLoadModule("/convex/content.ts");
const { CASES } = await vite.ssrLoadModule("/eval/cases.ts");
await vite.close();
if (process.argv.includes("--list")) {
  const spanish = (s) =>
    /[áéíóúñ¿]|\b(la|el|me|no|que|si|hoy|llamo|creo|con|de|ya|es|tengo|seguro|ok gracias)\b/i.test(s) &&
    !/\b(the|it|I|is|my|to)\b/.test(s);
  console.log(
    JSON.stringify({
      answers: ANSWERS.map((a) => {
        const q = TOPICS.find((t) => t.id === a.topicId).questions[a.attempt - 1];
        const lang = spanish(a.said) ? "es" : "en";
        return {
          id: a.id,
          said: a.said,
          options: q.options.map((o) => ({ text: o.text[lang] })),
          correct: q.options.findIndex((o) => o.correct),
        };
      }),
      drafts: CASES.map((c) => ({
        id: c.id,
        script: c.script,
        approved: TOPICS.find((t) => t.id === c.topicId).scripts.main[c.lang],
      })),
    }),
  );
} else
  for (const m of ["keywords", "embedding", "vuelta"]) {
    const { rows, ...t } = versus(m);
    console.log(m, JSON.stringify(t));
    if (process.argv.includes("-v"))
      for (const r of rows.filter((x) => x.passed !== (x.mark === "good")))
        console.log("  ", r.id, r.mark, r.outcome ?? "", r.said);
  }
