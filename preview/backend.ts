import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import schema from "../convex/schema";
import { modules } from "../tests/modules";

export const create = () => ({
  t: convexTest(schema, modules),
  ref: (name: string) => makeFunctionReference<any>(name) as any,
});
