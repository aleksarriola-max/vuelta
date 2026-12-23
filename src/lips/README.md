# Alma's lips

We planned to pay a service for a talking avatar. We had no credits, so we looked for something free, and it suits her better: Alma keeps her own felt face.

A small model hears each line and says which mouth goes with each moment. It runs in the browser, with the sound on, and sends nothing anywhere. It's 262 KB, downloaded once. If it isn't ready, her mouth follows the letters, as before.

| Right mouth, of all the sounds we checked | Before: following the letters | Now: hearing the sound |
| --- | --- | --- |
| English, 666 sounds | 26% | **73%** |
| Spanish, 952 sounds | 22% | **75%** |

Measured on December 23 with 32 of our scripts read by a robot voice (espeak-ng), because it tells exactly which sound it makes and when. AssemblyAI's voice doesn't, so with her real voice we've only checked it by eye. The hardest is closing the lips for p, b and m: 47% and 43%. The model learned from English.

The captions improved too: each sentence now starts at its pause in the sound, not where we guessed.

The model and its code come from [Talking Avatar](https://github.com/interviewflowai/talking-avatar) by InterviewFlowAI, [MIT license](LICENSE). We left out its faces and made the weights four times lighter ([`scripts/lips.mjs`](../../scripts/lips.mjs)). Its fourteen mouths become Alma's five in [`mouth.ts`](mouth.ts).
