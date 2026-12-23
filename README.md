<p align="center"><a href="https://rare-lion-544.convex.site"><img src="docs/cover.png" width="100%" alt="Vuelta. Say it back before you go home. Alma, a wool nurse, stands before a felt moon. In front of her, a band of felt with two cuts sewn and one still open."></a></p>

# Vuelta

[![ci](https://github.com/aleksarriola-max/vuelta/actions/workflows/ci.yml/badge.svg)](https://github.com/aleksarriola-max/vuelta/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**Understood, before the first night home.** Vuelta turns approved discharge instructions into short [Hedra](https://www.hedra.com) avatar clips, asks what the patient would do, and explains again whatever they missed. The nurse sees it live on a [Convex](https://www.convex.dev) board.

Built for [Build Break](https://buildbreak.sh), week 2

**[Open Vuelta](https://rare-lion-544.convex.site)** · **[Try the demo](https://rare-lion-544.convex.site/#/demo)** · **[Watch the agents](https://rare-lion-544.convex.site/#/crew)** · **[Judge's guide: 3 minutes](JUDGE.md)**

[![Alma smiles beside the felt doll. The cut in front of her is sewn in gold and the lights are on down the street](docs/video.jpg)](https://rare-lion-544.convex.site/film.html)

<sub>**[Watch the 85-second film](https://rare-lion-544.convex.site/film.html).** The real app, filmed with a simulated microphone. Alma's Hedra clips aren't made yet.</sub>

![Someone touches the doll's head and Alma asks about a knock to the head. A wrong answer opens the cut. She explains it another way and asks something new. A right answer sews the cut in gold and the lights come on down the street.](docs/demo.gif)

<sub>The first screen of the site, recorded from the local preview. In the demo, Alma is still an animated stand-in: no Hedra video has been generated yet.</sub>

## Why say it back

![A hundred homes at night. With the button "They said it back" pressed, twelve are dark](docs/homes.png)

- **Being told isn't enough.** In one emergency room, 49 of 100 people left with part of their instructions unclear. When staff asked them to say it back, it was 12 of 100. What they missed most was when to come back. ([EM-TeBa, 483 people, not randomized](https://pmc.ncbi.nlm.nih.gov/articles/PMC7513274/))
- **"Did you understand?" doesn't work.** People who hadn't understood noticed it only 20% of the time. ([Engel et al., 140 people](https://researchconnect.stonybrook.edu/en/publications/patient-comprehension-of-emergency-department-care-and-instructio/))
- **It rarely happens.** In 47 recorded visits with Spanish-speaking families, nobody was asked to say it back. ([Gutman et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6855246))
- **It fades.** A few days later it was 34 of 100, against 53. So the care history asks again from day 2, about when to call (`src/Again.tsx`).

Those studies are about people asking, not about Vuelta, which hasn't been tested with patients. Others have built teach-back too: [who, and what's different](docs/MERCADO.md) (in Spanish).

## A whole evening, out loud

| Eight people answering at once | The record the nurse keeps |
|---|---|
| <img src="docs/evening.png" width="440" alt="The nurse's board with eight patients. Beside five of them, the words they are saying right now"> | <img src="docs/shift.png" width="440" alt="The shift record: each patient, each part, and their own words with thread under the ones that decided it"> |

Press **Fill the evening shift** in the [demo](https://rare-lion-544.convex.site/#/demo). Seven pretend patients speak, two words at a time, and the same code that judges a real answer judges theirs.

- **The nurse closes the loop.** After a call she marks it clear, or sends just that part back to Alma.
- **She doesn't need the patient's language.** An answer in Spanish shows what it means in English: "Said in Spanish. In short: takes insulin."
- **The shift leaves a record** to print or download, and one button deletes the board with every word on it.
- **A maybe isn't a yes.** "I call today if I remember" used to pass: 23 of 30 empty promises did. Alma now asks "would you do that for sure, or only sometimes?" On a new set, 1 of 14 got through the first time. [Every sentence is here](eval/PROMISES.md). The idea came from reading [Toolbox Talk](https://github.com/chinesepowered/hack-buildbreak2), another entry this week.

## Not only stitches

[![A felt doll with twelve crosses to touch, beside the care for a sprained ankle](docs/care.png)](https://rare-lion-544.convex.site/#/care)

**[Touch the doll](https://rare-lion-544.convex.site/#/care)**, or write "I hit my head". There are twelve reasons for going home: stitches, a burn, a knock to the head, a cast, a sprained ankle, gallbladder surgery, a C-section, heart failure, a child's asthma, low blood sugar, pneumonia and diarrhea.

- **Each one is a full plan** (`convex/care/guides.ts`): what to do, what to avoid, what each day asks, when to call, and what changes with diabetes, a blood thinner or living alone. Every plan names the MedlinePlus page it was written from. No clinician has reviewed our wording yet.
- **Alma teaches all twelve** and listens to the answers, with the same method: ideas and code, no model (`convex/care/rules.ts`).
- **Anything else goes to the public library.** A Convex action searches MedlinePlus live, in English or Spanish, and shows its own words with a link (`convex/care/library.ts`). Questions about medicines always wait for a person.
- **A care history** keeps what happened to you, which day you're on and how it's going. It stays on your device.

How well does it listen to the new ones? The first time the rules read them, they accepted 2 of 132 unsafe everyday answers, and 9 of 40 written to fool them. Those are fixed. [Every answer is here](eval/CARE.md).

| The nurse watches the words arrive | The patient takes this home |
|---|---|
| <img src="docs/demo.png" width="560" alt="The nurse's board shows a patient's words before they are judged, beside the patient's phone"> | <img src="docs/sheet.png" width="250" alt="A sheet with the approved instructions and the patient's own right answers, sewn"> |

## In one minute

- **You say it back.** After each clip the patient answers out loud, in their own words. No quiz, no "did you understand?".
- **A miss gets a different explanation and a new question.** Never the same clip twice. A second miss gets a person: the nurse sees what was asked, what was said and what to talk about.
- **Be the patient on your own phone.** On the [demo](https://rare-lion-544.convex.site/#/demo), press *Use your own phone* and scan the code. The board on your computer follows you live.
- **You can't pass by repeating the video.** Recite a clip word for word and Alma asks what *you* would do. Of 24 recitals, 22 would have passed without that check. None do now.
- **You leave with a sheet in your own words.** The approved instructions, and beside each part what you said when you got it right. It prints on one page.
- **The nurse watches the words arrive.** Nothing is judged until the patient says "yes, that's it".
- **It was measured against simpler ways.** 171 new answers in two sets, each marked and committed before anything read it:

| Method | Judged right | Dangerous answers accepted | Good answers held back |
|---|---|---|---|
| Looking for keywords | 124 of 171 | 20 of 73 | 17 of 74 |
| Text-similarity model picks the closest option | 114 of 171 | 20 of 73 | 18 of 74 |
| **Vuelta, first runs** | **154 of 171** | **2 of 73** | 15 of 74 |

The two dangerous ones it let through were "me baño como siempre y después la seco" (I bathe as usual and dry it afterwards) and "I'll take a quick shower and pat it dry after". Both are fixed because of those runs. We wrote the answers ourselves, with AI help, so this compares methods and doesn't predict patients. [Every answer](eval/VERSUS.md).

## Why this needs Hedra

People trust the nurse they met. She may not speak their language.

From one recording, with her permission, Hedra makes a voice that is hers. Alma then explains in Spanish or English **with that nurse's voice**, lip-synced, in a clip for each idea and another for each miss. Without Hedra, Alma falls back to the browser's robot voice, which is what you hear today.

> **Status:** the whole path is built and tested against a fake API made from Hedra's SDK types. No real voice or video exists yet. This line changes when the first job is done.

She can change her mind: one button withdraws her voice and every clip that used it. The recording is deleted as soon as the voice is ready.

## A world of felt and yarn

![The nurse and the patient, joined by one thread](docs/home.png)

The guide is Alma, our own character. She explains, listens, never scolds, and never pretends to be a person.

![Alma](docs/alma.png)

Understanding is sewn. Each patient has a band with three cuts. An idea they understand is stitched shut in violet, or in gold if it took a second explanation. One that needs a person stays open. Every scene is built by code in Blender, with no downloaded models: [how it's made](blender/README.md).

## It listens, even when the words come out wrong

Patients answer out loud, in their own words. People who are nervous, have an accent, speak fast or mix two languages are exactly the ones a discharge sheet fails, so one rule comes first: **not hearing someone well is never counted as that person not understanding.**

- The patient decides when they've finished. The browser stops listening after a short silence; Vuelta starts it again and keeps what it had.
- It reads back what it heard and judges nothing until the patient says yes.
- If two hearings disagree on something that matters ("I *won't* get it wet" or "I *will*"), the patient picks.
- Glued words, stutters, spelling by ear and Spanglish are repaired in plain code: `noesperollamoahora` becomes `no espero llamo ahora`.
- Three failed tries bring choices, at no cost. Half an answer brings a question that doesn't give the rest away.
- "Can I put cream on it?" isn't on the sheet, so it goes to the nurse, not to a guess.

Then the thread is sewn under **the exact words that decided it**, so the patient and the nurse can both see why.

On sentences written after the rules, the first run understood 29 of 40 as intended. It accepted 0 of 15 dangerous answers and wrongly judged 2 of 21 good ones, which we then fixed. [Full exam](eval/LISTENING.md). None of these are recordings of real people yet.

![The listening page](docs/listening.png)

## Agents propose. Code checks. A person decides.

In health care, one lost "don't" is dangerous. So no agent's words reach a patient until nine guardrails, written as plain code, and one person have agreed.

```mermaid
flowchart LR
    S[Approved sheet<br/>9 numbered lines] --> R[Reader<br/>code]
    R --> W[Writer<br/>agent]
    W --> V{Verifier<br/>9 guardrails, code}
    V -- stopped, with reasons --> W
    V -- passed --> E{Examiner<br/>can the question<br/>be answered?}
    E -- no --> W
    E -- yes --> K[Skeptic<br/>agent]
    K --> P{{Person<br/>approves or rejects}}
    P --> L[Words sealed<br/>SHA-256]
    L -.-> D[Hedra<br/>voice + avatar]
    D --> A{{Person watches<br/>the clip}}
    A --> C[Patient]
    C -- misses --> C2[Second clip,<br/>new question]
    C2 -- misses --> N[Nurse's board:<br/>needs a call]
```

The dotted step is by hand today: clips are made from the approved scripts in `convex/content.ts`, which must pass the same guardrails in CI and again right before any money is spent.

| Watch a draft get stopped | Try to get past the guardrails |
|---|---|
| ![The crew page](docs/crew.png) | ![The guardrails page](docs/guardrails.png) |

## How good are the guardrails?

`npm run eval` grades them on 72 drafts in English and Spanish. CI fails if the score slips.

| Check | Result |
|---|---|
| Planted mistakes stopped | 46 of 50 |
| Safe scripts wrongly stopped | 0 of 22 |

We wrote both the rules and the exam, so this is a regression test and not proof of safety. The four misses are [listed in the report](eval/REPORT.md) and on the site. They are why a person always reads last.

## What Hedra does here

| Hedra feature | How Vuelta uses it | Code |
|---|---|---|
| `hedra-avatar`, `elevenlabs-v3`, `gpt-image-2` | The presenter, her voice and her portrait | [`pipeline.ts`](convex/pipeline.ts) |
| `elevenlabs-voice-clone` | A nurse's own voice, from one recording, with permission | [`pipeline.ts`](convex/pipeline.ts) |
| Text models | The writer's and skeptic's seats in the crew | [`crew/model.ts`](convex/crew/model.ts) |
| Estimate endpoint | Every job is priced, and the money reserved, before it is sent | [`pipeline.ts`](convex/pipeline.ts) |
| Idempotency keys | A lost answer can be resent without paying twice | [`pipeline.ts`](convex/pipeline.ts) |
| ed25519-signed webhooks | Verified on the raw body, then the result is read from the API | [`webhook.ts`](convex/webhook.ts) |
| 48-hour files | Copied into Convex storage at once; no Hedra file address is stored | [`pipeline.ts`](convex/pipeline.ts) |

## What Convex does here

Realtime board and crew trail, an evening shift of pretend patients answering on the scheduler, one-transaction spend limit ($8, shared by text and video), scheduled agent steps, file storage, signed webhook endpoint, crons as a safety net, and static hosting for the site.

## Run it

```bash
git clone https://github.com/aleksarriola-max/vuelta.git
cd vuelta && npm install
npm run preview:local   # the whole site with in-memory data and a fake Hedra: no account, no keys
npm test                # 74 tests
npm run eval            # guardrails, listening, and the comparison
```

For a real deployment, create a Convex project, then `npx convex dev` and `npm run deploy`. Settings are in [`.env.example`](.env.example).

| Path | What it holds |
|---|---|
| `convex/crew/` | The sheet, the guardrails, the agents |
| `convex/voice/` | The ear, what each answer must contain, every default line |
| `convex/` | Patients, boards, Hedra pipeline, spend limit |
| `src/` | The site |
| `blender/` | The felt world: every animation, built by code in Blender |
| `eval/` | The exam and its report |
| `preview/` | The offline preview |

## Limits

- Twelve reasons for going home. Two languages. Invented patients. Educational demo, not medical advice.
- No clinician has reviewed the wording. The sheet is ours, written from [MedlinePlus](https://medlineplus.gov/ency/patientinstructions/000498.htm) and [University of Michigan Health](https://uofmhealth.org/health-library/sid232375).
- [AssemblyAI](https://www.assemblyai.com) is wired in as Alma's ear and voice (`convex/voice/speech.ts`): it sets room noise aside and follows English and Spanish in one sentence. Until its key is set, the browser does both jobs.
- Without it, speech becomes text in the browser. Chrome may send the voice to its own service unless the device can do it alone; Vuelta never receives audio. Firefox users type.
- It borrows from [teach-back](https://www.ahrq.gov/patient-safety/reports/engage/teachback.html) and listens to the patient's own words, but it only recognises the ideas we taught it. A [2026 pilot trial](https://periop.jmir.org/2026/1/e89277) with health care workers found avatar videos felt clearer than a handout without raising knowledge scores, which is why we check.
- The Hedra pipeline has been tested against a fake API built from Hedra's SDK types. This line changes when the first real job is done.
