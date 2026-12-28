<p align="center"><a href="https://rare-lion-544.convex.site"><img src="docs/cover.png" width="100%" alt="Vuelta. Say it back before you go home. Alma, a wool nurse, asks: What will you do about showering tonight? Beside her, the patient has just come home, in a house open like a doll's house."></a></p>

# Vuelta

[![ci](https://github.com/aleksarriola-max/vuelta/actions/workflows/ci.yml/badge.svg)](https://github.com/aleksarriola-max/vuelta/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**You leave the hospital with a list. Vuelta checks that you understood it.** Alma, a wool nurse, explains your care and asks what you would do. You answer in your own words. If something isn't clear, she explains it another way. Miss it twice and your real nurse sees it live, and calls.

**[Try it in 90 seconds](https://rare-lion-544.convex.site/#/judge)** · **[Open Vuelta](https://rare-lion-544.convex.site)** · **[Watch 86 seconds](https://rare-lion-544.convex.site/film.html)** · **[Judge's guide, 4 minutes](JUDGE.md)**

![Alma asks about showering tonight. After a wrong answer the patient showers and the thread comes out of her stitches. Alma explains it another way while the patient pats her arm dry. After a right answer she is in bed with the lamp on, and two days later she washes around the stitches.](docs/demo.gif)

> **What isn't real yet:** Patients are invented. No clinician has reviewed the wording. Vuelta hasn't been tested with patients, and we have no recorded test with anyone outside the team yet. This is a demo: no clinic sees it and nobody will really call. If anything here differs from a patient's discharge sheet, the sheet wins.

Built for [Build Break](https://buildbreak.sh), week 2, with [Convex](https://www.convex.dev). [AssemblyAI](https://www.assemblyai.com) is Alma's ear and interactive voice. [Hedra](https://www.hedra.com) generated Alma's talking clips on the home page ("Alma explica Vuelta"), copied into Convex storage and approved before patients could see them.

## Why say it back

![A hundred homes at night. With the button "They said it back" pressed, twelve are dark](docs/homes.png)

- **Being told isn't enough.** In one emergency room, 49 of 100 people left with part of their instructions unclear. When staff asked them to say it back, it was 12 of 100. ([EM-TeBa, 483 people, not randomized](https://pmc.ncbi.nlm.nih.gov/articles/PMC7513274/))
- **"Did you understand?" doesn't work.** People who hadn't understood noticed it only 20% of the time. ([Engel et al., 140 people](https://researchconnect.stonybrook.edu/en/publications/patient-comprehension-of-emergency-department-care-and-instructio/))
- **It fades.** A few days later, 53 of 100 who were only told had part of it unclear, against 34 of 100 who had said it back. So from day 2, Alma asks again.

Those studies are about people asking, not about Vuelta. Others have built teach-back too: [who, and what's different](docs/MERCADO.md) (in Spanish).

## One thread, four people

![The nurse, the patient, the family and the doctor, made of felt, holding one thread that goes back to the nurse](docs/thread.png)

- **The nurse** sees who needs her tonight, and days later at home. Whoever feels worse comes first.
- **The patient** keeps the same link: what to do today, how it's going, and Alma's question from day 2.
- **The family** gets a link only from the patient. They see today's care and when to call, and can say "I'm worried".
- **The doctor** sees which parts don't land, without names or words, and picks which approved explanation goes first.

Nothing from home reaches the nurse until the patient says yes. Only results travel, never their words. Stopping deletes them, and they're deleted after 30 days anyway. Someone who feels worse sees when to call first, never "wait for your nurse".

## What it does

| The nurse watches the words arrive | The patient takes this home |
|---|---|
| <img src="docs/demo.png" width="560" alt="The nurse's board shows a patient's words before they are judged, beside the patient's phone"> | <img src="docs/sheet.png" width="250" alt="A sheet with the approved instructions and the patient's own right answers, underlined"> |

- **A miss gets a different explanation and a new question.** Never the same thing twice.
- **Not hearing you is never your mistake.** Nerves, accents, fast speech and two languages at once are repaired in plain code, and nothing is judged until you say "yes, that's it".
- **Repeating the video isn't enough.** Of the 24 ways to recite a clip, none passes now.
- **Twelve reasons for going home**, from stitches to a C-section, each with what to do every day and when to call. Anything else is searched live in the public library, [MedlinePlus](https://medlineplus.gov). Questions about medicines are never answered by Alma: in a real clinic they would wait for a person, and in this demo nobody is watching, so ask your own clinic or pharmacist.

| Eight people going home at once | What to do each day |
|---|---|
| <img src="docs/evening.png" width="360" alt="The nurse's board with eight patients. Beside some of them, the words they are saying right now"> | <img src="docs/care.png" width="520" alt="The plan for a sprained ankle: what to do today and on each day after, and when to call"> |

The nurse marks a call as done or sends that part back to Alma. An answer in Spanish shows what it means in English. The shift leaves [a record](docs/shift.png), and one button deletes the board with every word on it. Patients' words are deleted after a day.

## Agents propose. Code checks. A person decides.

In health care, one lost "don't" is dangerous. No agent's words reach a patient until nine guardrails, written as plain code, and one person have agreed.

```mermaid
flowchart LR
    S[Approved sheet] --> W[Writer<br/>agent]
    W --> V{9 guardrails<br/>code}
    V -- stopped, with reasons --> W
    V -- passed --> K[Skeptic<br/>agent]
    K --> P{{Person<br/>approves or rejects}}
    P -.-> D[Alma says it<br/>AssemblyAI]
    D --> C[Patient]
    C -- misses --> C2[Another explanation,<br/>new question]
    C2 -- misses --> N[Nurse's board:<br/>needs a call]
```

The dotted step is by hand today: Alma speaks the approved scripts. [Watch the crew](https://rare-lion-544.convex.site/#/crew) · [Try to get past the guardrails](https://rare-lion-544.convex.site/#/guardrails)

## How we know

No model judges a patient's answer. Plain code does, so it can be examined. Each set was written and committed before the code read it, and first scores are never edited.

| 171 new answers | Judged right | Dangerous answers accepted | Good answers held back |
|---|---|---|---|
| Looking for keywords | 124 | 20 of 73 | 17 of 74 |
| Text-similarity model | 114 | 20 of 73 | 18 of 74 |
| **Vuelta, first runs** | **154** | **2 of 73** | 15 of 74 |

**We tried to prove her wrong, and did.** "I won't pop it, I just drain it with a needle": Alma praised that. Of 86 dangerous answers with a second plan hidden behind the right one, 64 got through. Now, if any other action is left in an answer, she doesn't decide. She asks "and what exactly would you do?". On two sets kept closed until each fix was finished, 2 of 42 got through ([all of it](eval/INSTEAD.md)). Then we wrote 173 answers with real home mistakes, like egg white on a burn. On the closed set, 1 of 50 dangerous ones got through ([the list](eval/MYTHS.md)).

**Where it still fails.** We wrote trick answers about who to call, like "I call my sister right now". On the first set, 18 of 24 got past it. We fixed that and wrote three more sets: half or more still got through each time. So the nurse always sees the exact words behind every yes.

We wrote the answers ourselves, with AI help. This compares methods and doesn't predict patients. Every answer is public: [methods](eval/VERSUS.md), [listening](eval/LISTENING.md), [the twelve plans](eval/CARE.md), [a second plan behind the right one](eval/INSTEAD.md), [empty promises and trick answers](eval/PROMISES.md), [guardrails](eval/REPORT.md), [reading level](eval/READING.md).

## We tried to break it

**A whole hospital answering in the same second: with 256 phones, the last answer took 24 to 44 seconds to reach its nurse. Now it takes about 4.** Every answer was adding one to the same count. We split that count in 160 with Convex's rate limiter, after measuring eight ways to split it. Then we cut the line of 1,075 phones just as they sent a question: all 1,075 reached the nurse once, none twice. It broke first at our own shared count, not at Convex. [Watch the replay](https://rare-lion-544.convex.site/#/proof) · [Repeat it, no key needed](load/README.md)

**Then we said our 171 exam answers out loud.** With a clean voice, Vuelta decided the same as in writing 167 times, and 162 with four people talking behind. It also taught us something: in Mexico, "nomás me baño" means "I'll *only* shower", but the ear writes "no más me baño", which looks like a no. Vuelta had been accepting it. Not any more. [The exam, and what still fails](ear/README.md)

## What Convex does here

The live board and the words arriving on it, one patient's thread seen by four people at once, the evening shift of pretend patients on the scheduler, a spend limit that holds in one transaction, a limit shared by a whole hospital that nobody has to queue for, the library search, limits for each phone, the hourly deletion of patients' words, file storage, and hosting for the site.

## What AssemblyAI does here

- **It hears you.** Your words appear as you speak, and the nurse sees them arrive. You can change language in the middle of a sentence. Every expected word is given to it together with its opposite, like "keep it dry" and "get it wet", so the hint never helps you pass.
- **It speaks.** Alma can only say sentences our team wrote. Each one is made once and kept.
- **Her lips follow it.** A free model of 262 KB hears each line inside your browser, matches it with the words she was written to say, and picks one of her five felt mouths. The right one 80% to 88% of the time, against 22% to 28% before ([how we measured](src/lips/README.md)).
- **It can lend her your nurse's voice.** People trust the nurse they met, and she may not speak their language. With her permission, from one recording, Alma speaks both languages with that voice, and the screen says whose it is. If she takes it back, everything made with it is deleted within the hour. The code is ready; nobody has lent a voice yet.

Without AssemblyAI, nobody can answer Alma out loud on most phones, and she has no voice of her own.

## What Hedra does here

Hedra generated five real clips of Alma on December 27, 2026, for $3.873 total: four 720p showcase clips of 16.8 to 18.4 seconds on the home page (who Vuelta is for, how you use it, what the clinic sees, and why it matters) and one 540p patient clip, "Keep it dry first". Each clip was copied into Convex storage as soon as it finished, so nothing is served from a Hedra URL, and each one was watched and approved with *Show to patients* before appearing in public. Generation is switched off now, so nothing else can spend the wallet. The integration is in `convex/pipeline.ts`, `convex/admin.ts` and `convex/jobs.ts`; the full record, with the cost of every clip, is in [`hackathon.md`](hackathon.md) and [`docs/HEDRA.md`](docs/HEDRA.md).

Without Hedra, Alma could not explain Vuelta face to face in a clip a patient can replay. The interactive teach-back itself still runs on AssemblyAI and plain code, so a Hedra outage never blocks a patient from answering.

## Run it

```bash
git clone https://github.com/aleksarriola-max/vuelta.git
cd vuelta && npm install
npm run preview:local   # the whole site with in-memory data: no account, no keys
npm test                # 150 tests
npm run eval            # every exam above
```

For a real deployment, create a Convex project, then `npx convex dev` and `npm run deploy`. Settings are in [`.env.example`](.env.example). The listening code is in `convex/voice/`, the plans in `convex/care/`, the agents in `convex/crew/`, and the felt world, built by code in Blender, in [`blender/`](blender/README.md).

## Limits

- An educational demo in two languages. Not medical advice.
- The code only recognises the ideas we taught it. It hasn't met many real voices, accents or noisy rooms.
- Your voice goes from your browser straight to AssemblyAI. Vuelta never receives it. If AssemblyAI is busy, the browser's own ear takes over, and Chrome may use its own service.
- On a free account AssemblyAI opens five new listening lines a minute. We hand them out in turn, and the phone records while it waits. After 40 seconds it uses the browser's own ear.
- Hedra generation is switched off after the five approved clips above. New clips need a person to turn it back on, watch each one, and approve it before patients see it.
- The four guardrail mistakes we know about are [in the report](eval/REPORT.md). They are why a person always reads last.
