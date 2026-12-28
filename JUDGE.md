# Judge's guide

**Only have 90 seconds? [Open this](https://rare-lion-544.convex.site/#/judge).** It gives you one step at a time, then shows what really ran. Or [watch 83 seconds](https://rare-lion-544.convex.site/film.html).

Four minutes, no account. Start at **[rare-lion-544.convex.site](https://rare-lion-544.convex.site)**. On the home page, **"Alma explains Vuelta"** is four Hedra-generated clips of Alma (16.8 to 18.4 seconds each, served from Convex storage): who it is for, how you use it, what the clinic sees, and why it matters. A fifth Hedra clip, "Keep it dry", is Alma's first explanation in the English demo. To run it on your machine instead, `npm install && npm run preview:local` and open http://localhost:5199.

**The four that matter**

1. **Answer on the first screen** (30 seconds). Say what you would do about showering tonight, or press *a dangerous one*. She does what you said, and the thread comes out of her stitches. Press *Hear it another way* to see how it's done, get the next question and answer it: she's in bed with the lamp on, and two days later she washes around the stitches.
2. **Fail as a patient** ([open](https://rare-lion-544.convex.site/#/demo), 90 seconds). Press *I'm ready for the question* and answer out loud, however it comes out. No microphone? Press *Very fast*, *Strong accent* or *A wrong answer*. Watch the nurse's board: your words arrive before anything is judged, and each part you understand lights a window. You get a different explanation and a new question. Miss that one too and the board tells the nurse what to talk about.
3. **Fill the evening shift** (same page, 30 seconds). Seven pretend patients answer by themselves, out loud and in two languages. Whoever needs a call gets a red window and rises to the top.
4. **Skip two days** (same page, 60 seconds). Finish as the patient and say the nurse can see how you're doing. Press *Two days later*: news arrives from everyone's home. On the phone press *Worse*, or make a link for your family and press *I'm worried* on theirs. The nurse sees it. Then open *What the doctor sees* and change what Alma says first.

**If you have more time**

5. **Try to fool it.** On the demo, reach the last part and answer "I call my sister right now". Alma asks who you would tell.
6. **Find your own care** ([open](https://rare-lion-544.convex.site/#/care)). Write what happened to you, or "dengue" to see the live search of the public medical library.
7. **Confuse the listener** ([open](https://rare-lion-544.convex.site/#/listening)). Mix languages, stutter, glue words together. It asks again instead of guessing.
8. **Sabotage the crew** ([open](https://rare-lion-544.convex.site/#/crew)). Leave the mistake on *Turn urgent advice into reassurance* and press *Run the crew*. The verifier stops the draft, the writer tries again, and the decision is yours. Approve it, then change one character and watch the seal break.
9. **Attack the guardrails** ([open](https://rare-lion-544.convex.site/#/guardrails)). Write anything. Then press *One that gets through*: it's a real gap, and we'd rather show you.
10. **Check the numbers** ([open](https://rare-lion-544.convex.site/#/proof)). Vuelta next to two simpler methods on the same 171 answers, then the exams, which run in your browser.

## Questions you might have

**Is Alma's voice real?** In the interactive teach-back it's AssemblyAI's, and she can only say sentences our team wrote. Alma herself is our own felt puppet, made in Blender, and a small free model hears the sound in your browser and moves her lips ([`src/lips`](src/lips/README.md)). Five clips are different: the four on the home page and her first explanation in the English demo. Hedra made them from our own character and scripts on December 27, 2026, for $3.873. Each was copied into Convex storage and approved by a person before anyone could see it.

**Is the public crew run a language model?** No. It uses a built-in writer. The seat for a model is written, but no real run has been approved yet.

**What stops it from saying something dangerous?** [`convex/crew/guards.ts`](convex/crew/guards.ts), then a person, then a second person's look at the finished clip. What gets past the code is in [`eval/REPORT.md`](eval/REPORT.md).

**Would keywords or a small model do the same?** On 171 new answers, keywords accepted 20 of 73 dangerous ones, a text-similarity model 20, and Vuelta 2 on its first runs. [`eval/VERSUS.md`](eval/VERSUS.md) has every answer. We didn't test a large language model as the judge.

**What happens with many patients at once?** With 256 answering in the same second, the last nurse waited 24 to 44 seconds. We found why and it's now about 4. Press 128 or 256 in [the replay](https://rare-lion-544.convex.site/#/proof). It was measured on a rented computer, not on the live site ([how](load/README.md)).

**Does it hear well?** We said our 171 exam answers out loud, with computer voices. Vuelta decided the same as in writing 167 times, and 162 with four people talking behind. One dangerous answer got through and we fixed it ([how](ear/README.md)). Alma always shows what she heard before anything counts.

**Can it be fooled?** Yes. Try "I won't pop it, I just drain it with a needle" on a burn: until December 23 Alma praised that, and 64 of 86 answers like it got through. Now she asks what exactly you would do ([`eval/INSTEAD.md`](eval/INSTEAD.md)). On new trick answers about who to call, half or more got through each time we wrote a new set ([`eval/PROMISES.md`](eval/PROMISES.md)). The nurse sees the exact words behind every yes.

**What does Hedra do here?** It gives Alma a face and voice in replayable clips that explain Vuelta and one discharge instruction, inside the product, not as loose video files. Convex stores the approved clips. Without Hedra, those five clips are gone and our felt puppet explains instead; answering and the nurse's board keep working. Without Convex, nothing works. Generation is switched off now; the record is in [`hackathon.md`](hackathon.md).

**What does AssemblyAI do here that a browser can't?** It follows someone who mixes Spanish and English in one sentence, on any phone, and it can speak with the voice of a nurse who lends hers. The code is in [`convex/voice/speech.ts`](convex/voice/speech.ts).

**Does it work better than a handout?** We don't know yet. The *How we know* page will show our informal test, whatever it says.
