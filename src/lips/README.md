# Alma's lips

We planned to pay a service for a talking avatar. We had no credits, so we looked for something free, and it suits her better: Alma keeps her own felt face.

A small model hears each line and says which mouth goes with each moment. It runs in the browser, with the sound on, and sends nothing anywhere. It's 262 KB, downloaded once. If it isn't ready, her mouth follows the letters, as before.

The model guesses the sounds. But we already know the words, because every line Alma says is written. So now the text says **which** mouth comes next, and the model only says **when** ([`align.ts`](align.ts)).

| Right mouth, of all the sounds we checked | Following the letters | Hearing the sound | Hearing it and knowing the text |
| --- | --- | --- | --- |
| English, first robot voice, 666 sounds | 26% | 73% | **86%** |
| Spanish, first robot voice, 952 sounds | 22% | 75% | **88%** |
| English, another voice, faster, 681 sounds | 28% | 62% | **80%** |
| Spanish, another voice, faster, 952 sounds | 27% | 64% | **80%** |

Closing the lips for p, b and m was the worst part: 21% to 48%. Now it's 89% to 95%.

100% isn't the goal. If we give her the exact sounds and times, she still scores 88% to 93%, because a mouth moves smoothly and doesn't rest in every tiny gap.

Measured on December 23 with 32 of our scripts read by espeak-ng, a robot voice that tells exactly which sound it makes and when. We made choices while looking at these voices, so they aren't a fresh test. On its first run, the second voice scored 78%. AssemblyAI's voice doesn't say which sound it makes, so with Alma's real voice we checked something simpler on the live site: in one Spanish clip, the four words that come after a silence appeared within 20 thousandths of a second of the sound coming back.

Each caption word now appears when she says it. If the sound doesn't match the text, she goes back to only hearing it.

Spanish is spelled with a few rules, because it sounds as it's written. English uses [`words.json`](words.json), 5 KB, made from the [CMU Pronouncing Dictionary](https://github.com/words/cmu-pronouncing-dictionary) by [`scripts/lips-words.mjs`](../../scripts/lips-words.mjs). For numbers and unknown words the model's own guess stands.

The model and its code come from [Talking Avatar](https://github.com/interviewflowai/talking-avatar) by InterviewFlowAI, [MIT license](LICENSE). We left out its faces and made the weights four times lighter ([`scripts/lips.mjs`](../../scripts/lips.mjs)). Its fourteen mouths become Alma's five in [`mouth.ts`](mouth.ts).
