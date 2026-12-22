# Hackathon log

- **Project:** Vuelta
- **Event:** Build Break
- **What it does:** Explains stitches care in short clips, checks understanding with questions, explains again what was missed, and shows it live to the nurse.
- **Live app:** not deployed
- **Repo:** none
- **Frontend:** Convex static hosting
- **Convex deployment:** not deployed
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, hedra
- **Convex features:** schema, indexes, queries, mutations, actions, HTTP actions, crons, scheduled functions, file storage, realtime queries
- **Auth:** none
- **AI models:** hedra-avatar, elevenlabs-v3, gpt-image-2 (all through Hedra)
- **Started:** 2026-12-22T06:07:29Z
- **Last updated:** 2026-12-22T06:20:15Z

## Partner evidence

- **Convex:** schema, realtime board, spend limit, file storage, signed webhook endpoint (`convex/schema.ts`, `convex/boards.ts`, `convex/jobs.ts`, `convex/http.ts`)
- **Hedra:** voice, presenter portrait and avatar clips through the v3 API; written and tested against a fake API, no real job run yet (`convex/hedra.ts`, `convex/pipeline.ts`, `convex/webhook.ts`)

## Log

### 2026-12-22 - 4b38b48
Built the loop: watch, answer, second explanation, new question, or a call from a
person. Added the Hedra pipeline with price estimates, an $8 limit reserved in one
transaction, idempotent submits, signed webhooks and copies into Convex storage
(`convex/patient.ts`, `convex/pipeline.ts`, `convex/jobs.ts`).

### 2026-12-22 - 00deca0
Added the split-screen demo, the patient's phone, the nurse's board and the team's
studio in English and Spanish. A local preview runs the real functions with a fake
Hedra (`src/Home.tsx`, `src/Patient.tsx`, `src/Admin.tsx`, `preview/server.mjs`).

### 2026-12-22 - 08b2e5c
A generated clip now stays hidden until someone on the team watches and approves
it, and can be remade within the same spend limit. When a patient needs a call, the
nurse sees each question, the answer given and the key point. Requests are checked
against the types in Hedra's SDK (`convex/admin.ts`, `convex/boards.ts`,
`convex/pipeline.ts`).
