import batchWorker from "@convex-dev/batch-worker/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import schema from "../convex/schema";
import { modules } from "../tests/modules";

type Files = Record<string, () => Promise<any>>;
/**
 * Every file, loaded now. convex-test takes the timers away while a mutation runs, and Vite needs them
 * to load a file: a piece that loaded in the middle of an answer stopped this server.
 */
async function loaded(files: Files): Promise<Files> {
  const ready = await Promise.all(
    Object.entries(files)
      .filter(([file]) => !/config|test/.test(file))
      .map(async ([file, load]) => [file, await load()] as const),
  );
  return Object.fromEntries(ready.map(([file, it]) => [file, async () => it]));
}

export async function create() {
  const t = convexTest(schema, await loaded(modules));
  t.registerComponent("rateLimiter", rateLimiter.schema, await loaded(rateLimiter.modules));
  t.registerComponent("rateLimiter/batchWorker", batchWorker.schema, await loaded(batchWorker.modules));
  return { t, ref: (name: string) => makeFunctionReference<any>(name) as any };
}
