# Judge's guide

Short on time? [Watch 85 seconds](https://rare-lion-544.convex.site/film.html).

Three minutes, no account. Start at **[rare-lion-544.convex.site](https://rare-lion-544.convex.site)**. To run it on your machine instead, `npm install && npm run preview:local` and open http://localhost:5199.

1. **Touch the doll on the first screen** (20 seconds). Alma asks about the place you touch, and any of the twelve crosses works. A wrong answer opens the cut, Alma explains it another way, and a new question closes it in gold. Then answer yourself, or press *repeating the video word for word* and see that memory isn't enough.
2. **Hold the patient's side in your hand** (optional, 10 seconds). On the demo page, press *Use your own phone* and scan the code. What you do there moves the board on your computer.
3. **Fail as a patient** ([open](https://rare-lion-544.convex.site/#/demo), 90 seconds). Press *I'm ready for the question* and answer out loud, however it comes out. No microphone? Press *Very fast*, *Strong accent* or *A wrong answer*. Watch the nurse's board on the left. You get a different explanation and a new question. Miss that one too and the board tells the nurse what to talk about. Finish the three parts and you get a sheet to take home, with your own right answers on it. Then press *Fill the evening shift*: seven pretend patients answer by themselves, and whoever needs a call rises to the top. Then press **Fill the evening shift**: seven patients speak at once, and two will need you.
4. **Touch the doll** ([open](https://rare-lion-544.convex.site/#/care), 40 seconds). Write what happened to you, or "dengue" to see the library answer. Then practice any of the twelve with Alma.
5. **Confuse the listener** ([open](https://rare-lion-544.convex.site/#/listening), 20 seconds). Mix languages, stutter, glue words together. Watch what it repairs, and that it asks again instead of guessing.
6. **Sabotage the crew** ([open](https://rare-lion-544.convex.site/#/crew), 45 seconds). Leave the mistake on *Turn urgent advice into reassurance* and press *Run the crew*. The verifier stops the draft, the writer tries again, and the decision is yours. Approve it, then change one character and watch the seal break.
7. **Attack the guardrails** ([open](https://rare-lion-544.convex.site/#/guardrails), 30 seconds). Write anything. Then press *One that gets through*: it's a real gap, and we'd rather show you.
8. **Check the numbers** ([open](https://rare-lion-544.convex.site/#/proof), 15 seconds). First, Vuelta next to two simpler methods on the same 171 answers. Then the exams, which run in your browser.

## Questions you might have

**Is the avatar real?** If a clip shows an illustrated nurse, its Hedra video hasn't been made yet. She speaks with your browser's own voice. Real jobs show their price and timing on the *How we know* page.

**Is the public crew run a language model?** No. It uses a built-in writer, so visitors can't spend our wallet. Runs with a model through Hedra appear lower on the same page once we've done and approved them.

**What stops it from saying something dangerous?** [`convex/crew/guards.ts`](convex/crew/guards.ts), then a person, then a second person's look at the finished clip. What gets past the code is in [`eval/REPORT.md`](eval/REPORT.md).

**Would keywords or a small model do the same?** On 171 new answers, keywords accepted 20 of 73 dangerous ones, a text-similarity model 20, and Vuelta 2 on its first runs. [`eval/VERSUS.md`](eval/VERSUS.md) has every answer. We didn't test a large language model as the judge.

**What can Hedra do here that a browser can't?** Let Alma speak with the voice of the patient's own nurse, in a language that nurse doesn't speak. The code is in [`convex/pipeline.ts`](convex/pipeline.ts) (`startNurseVoice`). If the clips you see say whose voice it is, it has run for real.

**Does it work better than a handout?** We don't know yet. The *How we know* page will show our informal test, whatever it says.
