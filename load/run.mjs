/**
 * How many patients can answer at the same second before a nurse waits, and
 * what a dropped connection costs. Runs against a real Convex engine on this
 * machine, never against the public demo. See load/README.md.
 *
 *   node load/run.mjs <convex url> [label]
 */
import { ConvexClient, ConvexHttpClient } from "convex/browser";
import { anyApi as api } from "convex/server";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";

const [url, label = "run"] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? "")) throw new Error("Only a local engine, please.");
const SIZES = (process.env.SIZES ?? "8,32,64,128,256").split(",").map(Number);
const PER_BOARD = 8;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (e) => {
  const words = e?.data?.code ?? e?.message ?? JSON.stringify(e);
  const short = typeof words === "string" ? words : JSON.stringify(words);
  return /OptimisticConcurrency|changed while/i.test(short) ? "CONFLICT" : short.slice(0, 200);
};
const at = (list, p) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? Math.round(s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]) : null;
};

const http = new ConvexHttpClient(url);
/** Making patients has its own limit per minute. That isn't what we are measuring, so wait for it. */
async function patiently(fn, args) {
  for (;;) {
    try {
      return await http.mutation(fn, args);
    } catch (e) {
      if (!["TOO_BUSY", "CONFLICT"].includes(code(e))) throw e;
      await sleep(2000);
    }
  }
}
async function ward(n) {
  const phones = [];
  const boards = [];
  while (phones.length < n) {
    const { boardToken, patientToken } = await patiently(api.boards.startDemo, { lang: "en" });
    boards.push(boardToken);
    phones.push({ token: patientToken, board: boardToken });
    for (let i = 1; i < PER_BOARD && phones.length < n; i++) {
      const p = await patiently(api.boards.addPatient, { boardToken, lang: "en" });
      phones.push({ token: p.patientToken, board: boardToken });
    }
  }
  return { phones, boards };
}

/** Everyone answers at once. When does each nurse see each answer? */
async function atOnce(n) {
  const { phones, boards } = await ward(n);
  const seen = new Map();
  const nurses = boards.map((boardToken) => {
    const c = new ConvexClient(url);
    // Seen means it is on her board: that patient's first part is no longer waiting.
    c.onUpdate(api.boards.get, { boardToken }, (b) => {
      for (const p of b?.patients ?? [])
        if (p.statuses[0] !== "pending" && !seen.has(p.token)) seen.set(p.token, performance.now());
    });
    return c;
  });
  const clients = phones.map(() => new ConvexClient(url));
  await Promise.all(phones.map((p, i) => clients[i].query(api.patient.get, { token: p.token })));
  await sleep(500);
  const start = performance.now();
  const errors = {};
  const saved = [];
  await Promise.all(
    phones.map(async (p, i) => {
      try {
        await clients[i].mutation(api.voice.talk.reply, {
          token: p.token,
          topicIndex: 0,
          attempt: 1,
          text: "I'll take a shower like always",
          spoken: false,
        });
        saved.push(performance.now() - start);
      } catch (e) {
        errors[code(e)] = (errors[code(e)] ?? 0) + 1;
      }
    }),
  );
  for (let i = 0; i < 20 && seen.size < saved.length; i++) await sleep(500);
  const nurse = [...seen.values()].map((t) => t - start);
  await Promise.all([...clients, ...nurses].map((c) => c.close()));
  return {
    phones: n,
    boards: boards.length,
    saved: saved.length,
    seen: nurse.length,
    nurseMiddleMs: at(nurse, 0.5),
    nurse95Ms: at(nurse, 0.95),
    nurseLastMs: at(nurse, 1),
    errors,
    // When each answer reached its nurse, for the replay on the site.
    nurseMs: nurse.map(Math.round).sort((a, b) => a - b),
  };
}

/** The least any answer can take here: the same phones at once, with the smallest change we have. */
async function floor(n) {
  const { phones } = await ward(n);
  const clients = phones.map(() => new ConvexClient(url));
  await Promise.all(phones.map((p, i) => clients[i].query(api.patient.get, { token: p.token })));
  await sleep(500);
  const start = performance.now();
  const took = await Promise.all(
    phones.map(async (p, i) => {
      await clients[i].mutation(api.patient.opened, { token: p.token });
      return performance.now() - start;
    }),
  );
  await Promise.all(clients.map((c) => c.close()));
  return { phones: n, middleMs: at(took, 0.5), lastMs: at(took, 1) };
}

/** A socket whose line can be cut. While it is cut, it can't open again. */
function line() {
  const state = { cut: false, open: new Set() };
  class Socket extends WebSocket {
    constructor(u, p) {
      super(state.cut ? "ws://127.0.0.1:9" : u, p);
      state.open.add(this);
      this.addEventListener("close", () => state.open.delete(this));
    }
  }
  return {
    Socket,
    async drop(ms) {
      state.cut = true;
      for (const s of state.open) s.close();
      await sleep(ms);
      state.cut = false;
    },
  };
}
/** Some lines go before the server hears anything, some just before its answer arrives. */
const DROP_WITHIN_MS = 400;
const NOTE = "Can I get on a plane tomorrow?";
const board = (boardToken) => http.query(api.boards.get, { boardToken });

/** The Wi-Fi goes just as they send a question for the nurse. Does she get it once, twice or never? */
async function hallway(n, how) {
  const { phones, boards } = await ward(n);
  const errors = {};
  let dropped = 0;
  await Promise.all(
    phones.map(async (p, i) => {
      const args = { token: p.token, text: NOTE };
      const wait = (i / n) * DROP_WITHIN_MS;
      try {
        if (how === "convex") {
          const l = line();
          const c = new ConvexClient(url, { webSocketConstructor: l.Socket });
          await c.query(api.patient.get, { token: p.token });
          let back = false;
          const sent = c.mutation(api.voice.talk.question, args).then(() => (back = true));
          await sleep(wait);
          if (!back) dropped++;
          await l.drop(1000);
          await Promise.race([
            sent,
            sleep(30_000).then(() => Promise.reject(new Error("NO ANSWER IN 30 S"))),
          ]);
          await c.close();
        } else {
          // The ordinary way: send it, and if nothing comes back, send it again.
          const body = JSON.stringify({ path: "voice/talk:question", args, format: "json" });
          const post = (signal) =>
            fetch(`${url}/api/mutation`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body,
              signal,
            })
              .then((r) => r.json())
              .then((r) =>
                r.status === "success"
                  ? r
                  : Promise.reject({
                      data: r.errorData ?? { code: r.errorMessage ?? `${r.code}: ${r.message}` },
                    }),
              );
          const stop = new AbortController();
          setTimeout(() => stop.abort(), wait);
          try {
            await post(stop.signal);
          } catch (e) {
            if (!stop.signal.aborted) throw e;
            dropped++;
            await sleep(1000);
            await post();
          }
        }
      } catch (e) {
        errors[code(e)] = (errors[code(e)] ?? 0) + 1;
      }
    }),
  );
  await sleep(1000);
  const per = [];
  for (const b of boards) for (const s of (await board(b)).patients) per.push(s.asks.length);
  return {
    how,
    phones: n,
    droppedBeforeTheAnswer: dropped,
    once: per.filter((x) => x === 1).length,
    twiceOrMore: per.filter((x) => x > 1).length,
    never: per.filter((x) => x === 0).length,
    errors,
  };
}

const out = {
  label,
  day: new Date().toISOString().slice(0, 10),
  machine: `${os.cpus().length} × ${os.cpus()[0].model}`,
  floor: [],
  atOnce: [],
  hallway: [],
};
for (const n of SIZES) {
  out.floor.push(await floor(n));
  console.log(JSON.stringify(out.floor.at(-1)));
  const r = await atOnce(n);
  out.atOnce.push(r);
  console.log(JSON.stringify({ ...r, nurseMs: undefined }));
}
for (const how of process.env.PHONES === "0" ? [] : ["convex", "http"]) {
  for (let round = 1; round <= 3; round++) {
    await sleep(61_000); // a fresh minute, so our own limit on questions doesn't count against either way
    const r = await hallway(Number(process.env.PHONES ?? 120), how);
    out.hallway.push({ ...r, round });
    console.log(JSON.stringify(r));
  }
}
mkdirSync("load/results", { recursive: true });
writeFileSync(`load/results/${label}.json`, JSON.stringify(out, null, 2) + "\n");
process.exit(0);
// one shared count, to compare
