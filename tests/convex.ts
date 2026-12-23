import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest as plain } from "convex-test";

/** A pretend Convex with the pieces the app installs (convex/convex.config.ts). */
export const convexTest = ((...args: Parameters<typeof plain>) => {
  const t = plain(...args);
  rateLimiter.register(t as never);
  return t;
}) as typeof plain;
