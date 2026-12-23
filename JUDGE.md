# Judge's guide

**Only have 90 seconds? [Open this](https://rare-lion-544.convex.site/#/judge).** It gives you one step at a time, then shows what really ran. Or [watch 85 seconds](https://rare-lion-544.convex.site/film.html).

Four minutes, no account. Start at **[rare-lion-544.convex.site](https://rare-lion-544.convex.site)**. To run it on your machine instead, `npm install && npm run preview:local` and open http://localhost:5199.

**The four that matter**

1. **Touch the doll on the first screen** (30 seconds). Touch the head and press *a dangerous one*. The cut opens, and *Your nurse sees* changes with it. Press *Hear it another way*, get the next question, answer it, and the cut is sewn in gold. Any of the twelve crosses works.
2. **Fail as a patient** ([open](https://rare-lion-544.convex.site/#/demo), 90 seconds). Press *I'm ready for the question* and answer out loud, however it comes out. No microphone? Press *Very fast*, *Strong accent* or *A wrong answer*. Watch the nurse's board: your words arrive before anything is judged. You get a different explanation and a new question. Miss that one too and the board tells the nurse what to talk about.
3. **Fill the evening shift** (same page, 30 seconds). Seven pretend patients answer by themselves, out loud and in two languages. Whoever needs a call rises to the top.
4. **Skip two days** (same page, 60 seconds). Finish as the patient and say the nurse can see how you're doing. Press *Two days later*: news arrives from everyone's home. On the phone press *Worse*, or make a link for your family and press *I'm worried* on theirs. The nurse sees it. Then open *What the doctor sees* and change what Alma says first.

**If you have more time**

5. **Try to fool it.** On the demo, reach the last part and answer "I call my sister right now". Alma asks who you would tell.
6. **Find your own care** ([open](https://rare-lion-544.convex.site/#/care)). Write what happened to you, or "dengue" to see the live search of the public medical library.
7. **Confuse the listener** ([open](https://rare-lion-544.convex.site/#/listening)). Mix languages, stutter, glue words together. It asks again instead of guessing.
8. **Sabotage the crew** ([open](https://rare-lion-544.convex.site/#/crew)). Leave the mistake on *Turn urgent advice into reassurance* and press *Run the crew*. The verifier stops the draft, the writer tries again, and the decision is yours. Approve it, then change one character and watch the seal break.
9. **Attack the guardrails** ([open](https://rare-lion-544.convex.site/#/guardrails)). Write anything. Then press *One that gets through*: it's a real gap, and we'd rather show you.
10. **Check the numbers** ([open](https://rare-lion-544.convex.site/#/proof)). Vuelta next to two simpler methods on the same 171 answers, then the exams, which run in your browser.

## Questions you might have

**Is the avatar real?** Not yet. No Hedra clip has been made, so you see an animated stand-in that speaks with your browser's own voice. When the first real job is done, its price and timing will show on the *How we know* page.

**Is the public crew run a language model?** No. It uses a built-in writer, so visitors can't spend our wallet. Runs with a model through Hedra appear lower on the same page once we've done and approved them.

**What stops it from saying something dangerous?** [`convex/crew/guards.ts`](convex/crew/guards.ts), then a person, then a second person's look at the finished clip. What gets past the code is in [`eval/REPORT.md`](eval/REPORT.md).

**Would keywords or a small model do the same?** On 171 new answers, keywords accepted 20 of 73 dangerous ones, a text-similarity model 20, and Vuelta 2 on its first runs. [`eval/VERSUS.md`](eval/VERSUS.md) has every answer. We didn't test a large language model as the judge.

**What happens with many patients at once?** With 256 answering in the same second, the last nurse waited 24 to 44 seconds. We found why and it's now about 4. Press 128 or 256 in [the replay](https://rare-lion-544.convex.site/#/proof). It was measured on a rented computer, not on the live site ([how](load/README.md)).

**Can it be fooled?** Yes. On new trick answers about who to call, half or more got through each time we wrote a new set ([`eval/PROMISES.md`](eval/PROMISES.md)). The nurse sees the exact words behind every yes.

**What can Hedra do here that a browser can't?** Let Alma speak with the voice of the patient's own nurse, in a language that nurse doesn't speak. The code is in [`convex/pipeline.ts`](convex/pipeline.ts) (`startNurseVoice`). It hasn't run for real yet.

**Does it work better than a handout?** We don't know yet. The *How we know* page will show our informal test, whatever it says.
