# Judge's guide

Three minutes, no account. Start at **[rare-lion-544.convex.site](https://rare-lion-544.convex.site)**. To run it on your machine instead, `npm install && npm run preview:local` and open http://localhost:5199.

1. **Fail as a patient** ([open](https://rare-lion-544.convex.site/#/demo), 90 seconds). Press *I'm ready for the question* and answer out loud, however it comes out. No microphone? Press *Very fast*, *Strong accent* or *A wrong answer*. Watch the nurse's board on the left. You get a different explanation and a new question. Miss that one too and the board tells the nurse what to talk about. Then press *Fill the evening shift*: seven pretend patients answer by themselves, and whoever needs a call rises to the top.
2. **Confuse the listener** ([open](https://rare-lion-544.convex.site/#/listening), 20 seconds). Mix languages, stutter, glue words together. Watch what it repairs, and that it asks again instead of guessing.
3. **Sabotage the crew** ([open](https://rare-lion-544.convex.site/#/crew), 45 seconds). Leave the mistake on *Turn urgent advice into reassurance* and press *Run the crew*. The verifier stops the draft, the writer tries again, and the decision is yours. Approve it, then change one character and watch the seal break.
4. **Attack the guardrails** ([open](https://rare-lion-544.convex.site/#/guardrails), 30 seconds). Write anything. Then press *One that gets through*: it's a real gap, and we'd rather show you.
5. **Check the numbers** ([open](https://rare-lion-544.convex.site/#/proof), 15 seconds). The exam runs in your browser.

## Questions you might have

**Is the avatar real?** If a clip shows an illustrated nurse, its Hedra video hasn't been made yet. She speaks with your browser's own voice. Real jobs show their price and timing on the Proof page.

**Is the public crew run a language model?** No. It uses a built-in writer, so visitors can't spend our wallet. Runs with a model through Hedra appear lower on the same page once we've done and approved them.

**What stops it from saying something dangerous?** [`convex/crew/guards.ts`](convex/crew/guards.ts), then a person, then a second person's look at the finished clip. What gets past the code is in [`eval/REPORT.md`](eval/REPORT.md).

**Does it work better than a handout?** We don't know yet. The Proof page will show our informal test, whatever it says.
