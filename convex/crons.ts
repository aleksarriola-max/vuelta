import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("sweep unfinished generations", { minutes: 5 }, internal.jobs.sweep, {});
crons.interval("forget what patients said", { hours: 1 }, internal.voice.talk.forget, {});
crons.interval("let go of a voice she took back", { hours: 1 }, internal.voice.speech.forgetVoice, {});
crons.interval("Alma learns her lines", { hours: 24 }, internal.voice.speech.rehearse, {});
export default crons;
