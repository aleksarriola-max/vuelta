import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("sweep unfinished generations", { minutes: 5 }, internal.jobs.sweep, {});
crons.interval("forget what patients said", { hours: 1 }, internal.voice.talk.forget, {});
export default crons;
