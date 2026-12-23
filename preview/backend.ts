import { convexTest } from "../tests/convex";
import { makeFunctionReference } from "convex/server";
import schema from "../convex/schema";
import { modules } from "../tests/modules";

export const create = () => ({
  t: convexTest(schema, modules),
  ref: (name: string) => makeFunctionReference<any>(name) as any,
});
