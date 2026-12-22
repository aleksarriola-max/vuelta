/** The language model seat in the crew. It can only return words; code reads them. */
import type { Lang } from "../content";
import { hedra } from "../hedra";
import type { Finding, Sentence } from "./guards";
import { SHEET, TOPIC_LINES } from "./sheet";

export const TEXT_MODEL = "glm-5.3-flash";
export const MAX_TOKENS = 1200;

const LANGUAGE = { en: "English", es: "Spanish, using tú" } as const;
const sheetFor = (topicId: string, lang: Lang) =>
  SHEET.filter((l) => TOPIC_LINES[topicId].includes(l.n))
    .map((l) => `L${l.n}: ${l.text[lang]}`)
    .join("\n");

/** Most this request could cost, from Hedra's own price list. */
export async function worstCase(prompt: string) {
  const reply = await hedra<any>(`/models/${TEXT_MODEL}`);
  if (!reply.ok) throw new Error(`${reply.error.code}: ${reply.error.message}`);
  const price = reply.data.chat?.pricing ?? reply.data.pricing;
  const input = Number(price?.usd_per_1m_input_tokens),
    output = Number(price?.usd_per_1m_output_tokens);
  if (!Number.isFinite(input) || !Number.isFinite(output))
    throw new Error("Hedra didn't list a token price for this model");
  // Counts every character as a token, several times more than English or Spanish really use.
  return Math.ceil(prompt.length * input + MAX_TOKENS * output);
}

export function writerPrompt(
  topicId: string,
  lang: Lang,
  second: boolean,
  last?: { draft: string; findings: Finding[] },
) {
  return [
    `Write what a calm nurse says on camera about caring for stitches, in ${LANGUAGE[lang]}.`,
    "Use only the approved lines below. Add no advice, number, medicine or reassurance of your own.",
    "Between 18 and 30 words. Short sentences a tired person can follow once.",
    second
      ? "This is the second explanation, for someone who missed the question. Say it a different way from the sheet's wording."
      : "This is the first explanation.",
    `Approved lines:\n${sheetFor(topicId, lang)}`,
    last
      ? `Your last draft was stopped:\n${last.draft}\n${last.findings.map((f) => `- ${f.guard}: "${f.quote}". ${f.why}`).join("\n")}`
      : "",
    'Answer with JSON only: {"sentences":[{"text":"...","cites":[1]}]}. "cites" are the line numbers each sentence relies on.',
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const skepticPrompt = (topicId: string, lang: Lang, draft: string) =>
  [
    "You check a script before a patient hears it. Look for anything that changes the meaning of the approved lines, softens an urgent instruction, or could be misheard.",
    `Approved lines:\n${sheetFor(topicId, lang)}`,
    `Script:\n${draft}`,
    'Answer with JSON only: {"objection":null} if it is faithful, or {"objection":"one short sentence"}.',
  ].join("\n\n");

export async function ask(prompt: string): Promise<{ data: any; jobId: string | null }> {
  const reply = await hedra<any>("/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      model: TEXT_MODEL,
      max_tokens: MAX_TOKENS,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!reply.ok) throw new Error(`${reply.error.code}: ${reply.error.message}`);
  const text = String(reply.data.choices?.[0]?.message?.content ?? "");
  const json = text.match(/\{[\s\S]*\}/)?.[0];
  let data: any = null;
  try {
    data = json ? JSON.parse(json) : null;
  } catch {
    /* the caller treats null as no answer */
  }
  return { data, jobId: typeof reply.data.id === "string" ? reply.data.id : null };
}

export function readSentences(data: any): Sentence[] | null {
  if (!Array.isArray(data?.sentences) || !data.sentences.length || data.sentences.length > 8) return null;
  const out: Sentence[] = [];
  for (const s of data.sentences) {
    if (typeof s?.text !== "string" || !s.text.trim() || s.text.length > 300) return null;
    out.push({
      text: s.text.trim(),
      cites: Array.isArray(s.cites)
        ? s.cites.filter((n: unknown): n is number => Number.isInteger(n)).slice(0, 9)
        : [],
    });
  }
  return out;
}
