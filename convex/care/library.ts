/**
 * Anything the twelve plans don't cover: a live search of MedlinePlus, the
 * public library of the US National Library of Medicine. About a thousand
 * health topics in English and Spanish. We show its words and its link, cut
 * short and never rewritten, and say that it isn't the nurse's advice.
 *
 * It gets only the key words of a question. Medicines and emergencies are
 * never searched: those need a person.
 */
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { action, internalMutation, internalQuery } from "../_generated/server";
import type { Lang } from "../content";
import { aboutMedicine } from "../crew/guards";
import { limitPerDay, limitPerMinute } from "../lib";
import { lang } from "../schema";
import { understand } from "../voice/understand";
import { wordsIn } from "./guides";

export type Hit = { title: string; url: string; summary: string };
export type Found = {
  state: "found" | "nothing" | "person" | "urgent" | "distress" | "offline";
  hits: Hit[];
};

const SEARCH = "https://wsearch.nlm.nih.gov/ws/query";
const DB: Record<Lang, string> = { en: "healthTopics", es: "healthTopicsSpanish" };
const KEEP_MS = 24 * 60 * 60_000;
const SUMMARY = 420;

const SMALL = new Set(
  `a an the i im ive my me is are was be been do does did can could should would will have has had get got what whats when where why how who which it its this that these those to of in on at for with from and or if about after before not no any some much many long take need want think know tell help please hurt hurts pain feel feeling really very today now just doctor nurse
   el la los las un una unos unas de del al en con por para que es esta estoy tengo tiene me mi mis se si no y o a su sus lo le hay puedo puede debo como cuando donde cuanto cual quien ser estar hacer hago dolor duele siento mucho mucha muy hoy ahora bien mal quiero necesito ayuda doctor doctora enfermera favor sobre despues antes soy fue eso esto dio dieron salio`.split(
    /\s+/,
  ),
);
/** How people say it, and how the library files it. */
const FILED: Record<string, string> = {
  gripa: "gripe",
  calentura: "fiebre",
  panza: "estomago",
  barriga: "estomago",
  tummy: "stomach",
  regla: "menstruacion",
};
export const keywords = (text: string) =>
  [
    ...new Set(
      wordsIn(text)
        .filter((w) => w.length > 2 && !SMALL.has(w))
        .map((w) => FILED[w] ?? w),
    ),
  ].slice(0, 5);

const unescape = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
/** Markup out, words in. Entities can be wrapped twice in this feed. */
const words = (s: string) =>
  unescape(unescape(s))
    .replace(/<\/(p|li|h\d)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Whole sentences up to a length. */
export function short(text: string) {
  let out = "";
  for (const s of text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text]) {
    if (out && out.length + s.length > SUMMARY) break;
    out += s;
  }
  return out.trim().slice(0, SUMMARY * 2);
}

export function parse(xml: string): Hit[] {
  return [...xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)].flatMap(
    ([, url, body]) => {
      const all = [...body.matchAll(/<content name="(\w+)">([\s\S]*?)<\/content>/g)];
      const of = (name: string) => all.filter((c) => c[1] === name).map((c) => c[2]);
      // The search marks the words it matched. A topic counts only if its own name matched.
      const named = [...of("title"), ...of("altTitle")].some((t) => /class=(&quot;|")qt/.test(t));
      const title = words(of("title")[0] ?? "");
      const summary = short(words(of("FullSummary")[0] ?? ""));
      return named && title && summary && /^https:\/\/medlineplus\.gov\//.test(url)
        ? [{ title, url, summary }]
        : [];
    },
  );
}

export const kept = internalQuery({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const row = await ctx.db
      .query("library")
      .withIndex("by_key", (q) => q.eq("key", key))
      .first();
    return row && Date.now() - row._creationTime < KEEP_MS ? row.hits : null;
  },
});
export const allow = internalMutation({
  args: {},
  handler: async (ctx) => {
    // The library asks for no more than 85 searches a minute, and one question can take two.
    await limitPerMinute(ctx, "library", 30);
    await limitPerDay(ctx, "library", 3000);
  },
});
export const keep = internalMutation({
  args: {
    key: v.string(),
    hits: v.array(v.object({ title: v.string(), url: v.string(), summary: v.string() })),
  },
  handler: async (ctx, a) => {
    await ctx.db.insert("library", a);
  },
});

export const search = action({
  args: { text: v.string(), lang },
  handler: async (ctx, a): Promise<Found> => {
    const text = a.text.trim().slice(0, 300);
    const first = understand("call", 1, text).outcome;
    if (first === "urgent" || first === "distress") return { state: first, hits: [] };
    if (aboutMedicine(text, false)) return { state: "person", hits: [] };
    const terms = keywords(text);
    if (!terms.length) return { state: "nothing", hits: [] };
    const key = `${a.lang} ${[...terms].sort().join(" ")}`;
    const before = await ctx.runQuery(internal.care.library.kept, { key });
    if (before) return { state: before.length ? "found" : "nothing", hits: before };
    await ctx.runMutation(internal.care.library.allow, {});
    const ask = async (term: string) => {
      const res = await fetch(
        `${SEARCH}?${new URLSearchParams({ db: DB[a.lang], term, retmax: "6", tool: "vuelta" })}`,
      ).catch(() => null);
      return res?.ok ? parse(await res.text()) : null;
    };
    // All the words first. If that finds nothing, any of them in a topic's name.
    let hits = await ask(terms.join(" "));
    if (hits && !hits.length && terms.length > 1)
      hits = await ask(terms.map((t) => `title:${t} OR alt-title:${t}`).join(" OR "));
    if (!hits) return { state: "offline", hits: [] };
    hits = hits.slice(0, 3);
    await ctx.runMutation(internal.care.library.keep, { key, hits });
    return { state: hits.length ? "found" : "nothing", hits };
  },
});
