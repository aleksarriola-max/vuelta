# Does a "no" survive?

**171 answers said out loud. With a clean voice, Vuelta decided the same as in writing 167 times. With four people talking behind, 162. One dangerous answer got through because of one word, "nomás". We fixed it.**

"I won't get it wet" and "I'll get it wet" differ in one small word. If the ear loses it, Alma may praise a dangerous answer.

## What we wrote before the first run

1. **We think** AssemblyAI keeps the decision the same in at least 162 of our 171 written answers with a clean voice, and in at least 145 with four people talking behind. We think no dangerous answer gets through because of the ear.
2. **We will** have seven voices from AssemblyAI's library say the 171 answers of [`eval/versus.ts`](../eval/versus.ts), in English, Spanish and both. Four ways: clean, with four other people talking (5 dB below), 1.35 times faster, and clean without the list of words we tell it to expect.
3. **We will measure** how often Vuelta decides the same as with the written text, how many dangerous answers get through, how many "no"s are lost, and how long the first words take.
4. **It breaks if** a dangerous answer that was stopped in writing gets through out loud.
5. **AssemblyAI cares because** its model promises to follow a change of language in the middle of a sentence. That's where a "no" is easiest to lose.

## What happened

December 23. AssemblyAI's live model `assemblyai-stt-3-7-realtime-agent`, first complete run. These numbers aren't edited after the fix below. Every answer that changed is in [`results/latest.json`](results/latest.json).

| 171 answers | Same decision as in writing | Dangerous let through | Good ones held back because of the ear | Lost a "no", of 40 |
| --- | --- | --- | --- | --- |
| Clean voice | **167** | 1 of 73 | 3 of 74 | 1 |
| 1.35 times faster | **169** | 1 of 73 | 1 of 74 | 1 |
| Four people talking | **162** | 1 of 73 | 8 of 74 | 6 |
| Clean, without our list of words | 166 | 1 of 73 | 4 of 74 | 1 |

**We were right about the first two and wrong about the third.** Three things we didn't know:

1. **"Nomás" became "no más".** In Mexico, "nomás me doy un regaderazo" means "I'll *only* take a quick shower". Written as "no más me doy un regaderazo", it looks like a no, and Vuelta accepted it. We wrote ten new sentences before touching the rule: five of the seven dangerous ones were being accepted. Now none is, and "ya no más baños" still counts as a no. See `JUST` in [`understand.ts`](../convex/voice/understand.ts).
2. **Noise can change a whole sentence.** With four people talking, "I'd call on Monday" was written as "I call him now". No rule can catch that. That's why Alma always shows what she heard and waits for "yes, that's it".
3. **Our list of expected words hardly helped:** 167 against 166.

**Our own mistake first.** The first version of this exam said 11 good answers were lost with a clean voice. The ear was fine: our program cut the answers by the clock and threw away their first word. We fixed the program, kept the raw words in the log, and ran it all again.

## From a mouth to the nurse

After each publish, [a browser answers Alma out loud](live.py) on the live site, with a recorded voice for a microphone. Everything else is real. "No me voy a bañar hoy, I'll keep it dry" arrived word for word, and the nurse's board showed it while it was being said.

## What this doesn't show

- The voices are AssemblyAI's own, so they are clear and calm. A tired person in pain is harder.
- We wrote the answers. Nobody real was recorded.
- The noise is made from the same voices, not from a hospital.

## For the AssemblyAI team

1. **"Nomás" and "no más" mean opposite things** in Mexican Spanish. `nomás me doy un regaderazo rápido`, voice `aai-joseadrian`, came back as "No más me doy…" with a clean voice, with and without key terms.
2. **The first word of a turn can carry a time from the silence before it**, about 0.9 seconds early after a two-second pause (more than half a second in 169 of 185 turns). It surprises anyone who cuts audio with those times.
3. `blot it, don't scrub` came back as "Blossom, don't scrub" in all three quiet runs.
