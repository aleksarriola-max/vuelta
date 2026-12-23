import { expect, test } from "vitest";
import { limitCrowd } from "../convex/lib";
import schema from "../convex/schema";
import { convexTest } from "./convex";
import { modules } from "./modules";

test("the count for a whole hospital is split up, and it still stops", async () => {
  const t = convexTest(schema, modules);
  let through = 0;
  const all = async () => {
    for (let i = 0; i < 900; i++) {
      await t.run((ctx) => limitCrowd(ctx, "question"));
      through++;
    }
  };
  await expect(all()).rejects.toThrow("TOO_BUSY");
  // Never more than the limit, except when a new minute starts halfway. Never far below it.
  expect(through).toBeGreaterThan(700);
}, 60_000);
