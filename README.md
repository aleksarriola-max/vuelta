# Vuelta

**A video isn't enough. This one checks, then explains again.**

Patients go home with instructions they won't remember. Vuelta explains them in short [Hedra](https://www.hedra.com) avatar clips, asks what the patient would do in a real situation, and explains again, in different words, whatever they missed. The nurse watches it happen live on a [Convex](https://www.convex.dev) board.

Built for [Build Break](https://buildbreak.sh), week 2.

## Try it

Open the live app and press **Try the demo**. No account. Press **See what happens after a wrong answer** to see the part that matters.

![Split screen: the nurse sees what the patient missed and what to talk about](docs/demo.png)

## The loop

1. The patient watches a short clip about one idea.
2. They answer a question about a situation, not about the wording of the clip.
3. If they miss it, that part opens on the nurse's board, a second clip explains the idea another way, and a new question follows.
4. If they miss that too, the board says **Needs a call**. A person takes over, with the questions, the answers and the key points in front of them. There is no third video.

The idea is borrowed from [teach-back](https://www.ahrq.gov/patient-safety/reports/engage/teachback.html). Real teach-back asks patients to explain in their own words; we use questions, so we don't claim to implement it. A [2026 pilot trial](https://periop.jmir.org/2026/1/e89277) with health care workers found that avatar videos felt clearer than a handout but did not raise knowledge scores, which is why the checking step exists.

## How Hedra and Convex work together

| Step | Where |
|---|---|
| Price the exact request with Hedra's estimate endpoint | `convex/pipeline.ts` |
| Check the cache, check the $8 limit and reserve the money in one transaction | `convex/jobs.ts` (`reserve`) |
| Submit with an idempotency key, so a resend can't buy it twice | `convex/pipeline.ts` (`submit`) |
| Wake up on Hedra's ed25519-signed webhook, with polling and a cron as backup | `convex/http.ts`, `convex/webhook.ts`, `convex/crons.ts` |
| Copy the file into Convex storage before Hedra's 48 hours run out | `convex/pipeline.ts` (`check`) |
| Send every answer to the nurse's board as it happens | `convex/patient.ts`, `convex/boards.ts` |

Nobody sees a generated clip until a person on the team has watched and approved it. A clip is also shown only if its words match today's script exactly. If a script changes, old videos stop showing and the patient reads the new words until a new video exists.

Our requests are checked at compile time against the types in Hedra's own SDK, `@hedra/sdk`.

## Run it

```bash
npm install
npm run preview:local   # real screens and functions, in-memory data, fake Hedra. No account needed.
npm test
```

With your own Convex project: `npx convex dev`, then `npm run dev:web` in a second terminal. Settings are listed in `.env.example`. Deploy with `npm run deploy`.

## Limits

- One case (stitches at home), two languages, made-up patients. Not medical advice, and not reviewed by a clinician.
- Scripts are ours, written from [MedlinePlus](https://medlineplus.gov/ency/patientinstructions/000498.htm). No medical text is generated at runtime.
- The presenter is an AI-generated fictional person.
- Our test with people is informal. The page shows how many took part, whatever the result.
