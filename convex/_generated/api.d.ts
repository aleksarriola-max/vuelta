/* eslint-disable */
import type * as admin from "../admin.js";
import type * as boards from "../boards.js";
import type * as care_library from "../care/library.js";
import type * as care_round from "../care/round.js";
import type * as crew_run from "../crew/run.js";
import type * as home from "../home.js";
import type * as jobs from "../jobs.js";
import type * as patient from "../patient.js";
import type * as pipeline from "../pipeline.js";
import type * as results from "../results.js";
import type * as voice_speech from "../voice/speech.js";
import type * as voice_talk from "../voice/talk.js";
import type * as voice_live from "../voice/live.js";
import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";
declare const fullApi: ApiFromModules<{ admin: typeof admin; boards: typeof boards; "care/library": typeof care_library; "care/round": typeof care_round; "crew/run": typeof crew_run; "voice/speech": typeof voice_speech; "voice/live": typeof voice_live; "voice/talk": typeof voice_talk; home: typeof home; jobs: typeof jobs; patient: typeof patient; pipeline: typeof pipeline; results: typeof results }>;
export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
export declare const components: any;
