# Hackathon log

- **Project:** Vuelta
- **Event:** Build Break
- **Team:** Aleks Arriola and Héctor (GitHub: hector1-crypto)
- **What it does:** Explains discharge care for twelve reasons to go home, listens to the patient say it back in their own words, explains another way what was missed, and shows it live to the nurse. Days later, one link joins the patient, the family, the nurse and the doctor.
- **Live app:** https://rare-lion-544.convex.site
- **Repo:** https://github.com/aleksarriola-max/vuelta
- **Frontend:** Convex static hosting
- **Convex deployment:** https://rare-lion-544.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/rate-limiter
- **Partner stack:** convex, assemblyai, hedra
- **Convex features:** schema, indexes, queries, mutations, actions, HTTP actions, crons, scheduled functions, file storage, realtime queries
- **Auth:** none
- **AI models:** assemblyai-stt-3-7-realtime-agent (ear), assemblyai-tts-1-1 (voice), hedra-avatar with elevenlabs-v3 (five recorded clips of Alma). No model judges a patient.
- **Started:** 2026-12-22T06:07:29Z
- **Last updated:** 2026-12-28T07:00:00Z

## Partner evidence

- **Convex:** schema, realtime board, spend limit, file storage, signed webhook endpoint (`convex/schema.ts`, `convex/boards.ts`, `convex/jobs.ts`, `convex/http.ts`)
- **AssemblyAI:** live ear with a short pass and Alma's interactive voice (`convex/voice/speech.ts`), 171 answers said out loud (`ear/README.md`). The code can speak with a nurse's lent voice (`NURSE_VOICE`), but nobody has lent one yet, so no lent voice is in use.
- **Hedra:** real avatar videos of Alma, generated through the Hedra API from the team's
  studio, copied into Convex storage as each job finished (never served from a Hedra
  URL, which expires), watched and approved by a person before anyone could see
  them: four showcase clips playing on the public home page in the
  "Alma explains Vuelta" section (English only) and "Keep it dry", her first
  explanation in the English demo
  (`convex/pipeline.ts`, `convex/admin.ts`, `convex/jobs.ts`, `docs/HEDRA.md`).
  Five clips finished, none failed, $0 left reserved:
  - Patient clip "Keep it dry first" (English, 540p): $0.278
  - Showcase "Who it is for" (720p, 17.08 s): $0.879
  - Showcase "How you use it" (720p, 16.84 s): $0.866
  - Showcase "What the clinic sees" (720p, 17.56 s): $0.903
  - Showcase "Why it matters" (720p, 18.36 s): $0.947
  - **Total Hedra spend: $3.873** (showcase clips $3.595), inside the app's $8
    reserved-spend limit. The Hedra API wallet required a $20 minimum top-up;
    no participant credits were provided. Wallet balance left: $16.127.
    Generation is switched off now (`HEDRA_GENERATION` deleted), so nothing
    else can spend it.

## Log

### 2026-12-22 - ed81277
Built the loop: watch, answer, second explanation, new question, or a call from a
person. Added the Hedra pipeline with price estimates, an $8 limit reserved in one
transaction, idempotent submits, signed webhooks and copies into Convex storage
(`convex/patient.ts`, `convex/pipeline.ts`, `convex/jobs.ts`).

### 2026-12-22 - 92ccd87
Added the split-screen demo, the patient's phone, the nurse's board and the team's
studio in English and Spanish. A local preview runs the real functions with a fake
Hedra (`src/Home.tsx`, `src/Patient.tsx`, `src/Admin.tsx`, `preview/server.mjs`).

### 2026-12-22 - 16ede3d
A generated clip now stays hidden until someone on the team watches and approves
it, and can be remade within the same spend limit. When a patient needs a call, the
nurse sees each question, the answer given and the key point. Requests are checked
against the types in Hedra's SDK (`convex/admin.ts`, `convex/boards.ts`,
`convex/pipeline.ts`).

### 2026-12-22 - 9fa360b
Turned the demo into a full site. A crew of agents drafts each script, nine
guardrails in plain code stop unsafe wording, and a person approves the exact
words, which are then sealed. Visitors can plant mistakes or write their own. The
guardrail exam stops 46 of 50 planted mistakes and no safe script; the four misses
are listed. Added CI (`convex/crew/`, `src/Crew.tsx`, `src/Proof.tsx`, `eval/`).

### 2026-12-22 - 1b59247
Deployed the backend and site to Convex production from GitHub Actions. Ran the crew
and the patient's second explanation on the live site (`.github/workflows/deploy.yml`,
`convex/convex.config.ts`). No Hedra job has run yet.

### 2026-12-22 - 824d1aa
Gave the demo a presenter that moves and speaks with the browser's voice while no
Hedra video exists. Added an evening shift of pretend patients that answer on the
Convex scheduler, a live feed, exact marks on the words a guardrail stops, and an
exam you can read case by case (`src/Presenter.tsx`, `convex/boards.ts`,
`src/marks.tsx`, `src/Proof.tsx`).

### 2026-12-22 - f786e1e
Patients now answer out loud in their own words. Plain code repairs fast speech,
stutters, spelling by ear and mixed languages, reads back what it heard, and never
counts a bad hearing as a wrong answer. Questions the sheet can't answer go to the
nurse, emergencies stop the questions, and patients' text is deleted after a day. The
first run on unseen sentences got 29 of 40 as intended and accepted none of 15
dangerous answers; we fixed the rest. We wrote those sentences ourselves, and no
real voices have been scored yet (`convex/voice/`, `src/Talk.tsx`, `eval/LISTENING.md`).

### 2026-12-22 - 63e7ccf
Rebuilt every animation as a felt and yarn world, made by code in Blender. A needle
sews each idea the patient understands, violet the first time and gold after a second
explanation. The nurse is a puppet whose mouth follows the words, beside three animated
scenes, and the home page is one looping film. People who ask for less motion get still
frames (`blender/`, `src/Suture.tsx`, `src/Puppet.tsx`, `src/Scene.tsx`).

### 2026-12-22 - ac05624
The nurse is now a character of our own: Alma, a wool puppet built by code in Blender,
with a threaded needle in her bun. She explains, listens, doesn't scold and celebrates,
and the app says she isn't a real nurse. The studio can use her portrait as the Hedra
avatar without buying one. No Hedra job has run yet (`blender/nurse.py`,
`src/Puppet.tsx`, `convex/admin.ts`).

### 2026-12-22 - b64a00b
Alma can now speak with the voice of a real nurse who agreed to it, in a language that
nurse doesn't speak: one recording goes to Hedra's voice clone, the recording is deleted,
and one button withdraws the voice and its clips. Tested against the fake API only; no
real voice exists yet. Wrote 74 new answers and marked them before any method read them.
On the first run Vuelta judged 68 right and accepted 1 of 32 dangerous answers; keywords
got 54 and 10, a text-similarity model 46 and 9. We then fixed what that run showed. A
visitor can scan a code and be the patient on their own phone (`convex/pipeline.ts`,
`convex/admin.ts`, `eval/versus.ts`, `eval/VERSUS.md`, `src/PhoneCode.tsx`).

### 2026-12-22 - 55ae0d3
The first screen now is the demo: pick an answer and watch it get sewn or left open.
Thread runs under the exact words that decided each answer (`convex/voice/evidence.ts`).
AssemblyAI is written in as Alma's ear and voice
and tested against a fake; it hasn't run against the live service yet
(`convex/voice/speech.ts`, `src/ear.ts`).

### 2026-12-22 - aa760f0
Reciting a clip word for word no longer passes: Alma asks what the patient would do,
and it isn't a miss (22 of 24 recitals passed before, none now). The nurse's board shows
words as they are spoken and judges nothing until the patient confirms them. The first
screen plays a whole round: wrong answer, another explanation, new question, gold thread.
Wrote and committed 97 more answers before running them: 86 judged right, 1 of 41
dangerous ones accepted. Then fixed what that showed (`convex/voice/echo.ts`,
`convex/voice/live.ts`, `src/Try.tsx`, `eval/second.ts`, `eval/VERSUS.md`).

### 2026-12-22 - bcf0194
The patient now leaves with something: one printable page with the approved instructions
and, beside each part, what they said when they got it right. A part that needs a call
says so. The quiz's right answers had reached the browser bundle with the new first
screen; they're out again, and a test builds the site to keep them out
(`src/HomeSheet.tsx`, `convex/patient.ts`, `tests/bundle.test.ts`).

### 2026-12-22 - fb03d83
The first screen is now the scene instead of a page with a picture on it. Alma stands in
front of a felt moon and asks; the visitor answers right there. A wrong answer opens the
cut, a right one sews it and the lights come on down the street. The street is modeled
and rendered by code in Blender. Added a cover made to be read at gallery size
(`blender/stage.py`, `src/Stage.tsx`, `docs/cover.png`).

### 2026-12-22 - 9b79c79: vuelta-film
A 72-second film, made from the real app with a simulated microphone and a close-up of the
cut being sewn. It says on screen that no Hedra clip exists yet. The code that films, titles,
scores and joins it is in the repo. Phones now load a third of the art they did
(`public/vuelta-film.mp4`, `blender/film/`, `blender/pack.py`).

### 2026-12-22 - dc56223
The demo now happens in two rooms: the nurse's board hangs in the ward and the phone is in
the patient's home. One thread joins them, and a needle runs along it when an answer
reaches the nurse. Sewing sounds, made in the browser, answer what the visitor does and
can be turned off. The other pages share the same wall (`blender/rooms.py`,
`src/Thread.tsx`, `src/sound.ts`).

### 2026-12-22 - cba7ee6: care
Vuelta used to know one thing: stitches. Now it knows twelve reasons people go home, each
with its own instructions, days, warning signs, questions and listening rules, written from
the MedlinePlus page each plan names. A felt doll is the way in: touch the place, or write
what happened. Anything outside the twelve is searched live in MedlinePlus by a Convex
action, cached for a day and shown in the library's own words. Medicines still wait for a
person. A care history on the visitor's device says which day they are on. Wrote 264 answers
before the rules had read any: 127 of 132 safe ones accepted, 2 of 132 unsafe ones too. Then
50 more to fool it: 9 of 40 unsafe got through. Fixed both and kept the first scores
(`convex/care/`, `src/Care.tsx`, `src/CareHistory.tsx`, `blender/doll.py`, `eval/CARE.md`).

### 2026-12-22 - 4c703d5: promises
Read the code of Toolbox Talk, the closest entry this week, to see what it does better, then
built our own version of each idea. Its rule doesn't count a maybe; ours did: 23 of 30 empty
promises passed ("I call today if I remember"). Now a maybe, a condition or "dinner first"
gets one more question, and never counts as a miss (`convex/voice/promise.ts`). The pretend
patients speak, two words at a time, through the same mutation as a real answer. After a call
the nurse marks it clear or sends that one part back to Alma. A nurse who doesn't share the
patient's language sees what the answer means in hers. Each shift has a record to print or
download, and a button that deletes the board. Listening sessions queue, five a minute, and
the microphone sends raw sound; neither has met the live service yet (`convex/boards.ts`,
`convex/voice/speech.ts`, `src/Shift.tsx`, `src/ideas.ts`, `src/ear.ts`).

### 2026-12-22 - 6ae6498: first screen
The first screen now holds the whole idea instead of only stitches. A felt doll stands beside
Alma: touch where it hurts and she asks about that, right there. All twelve plans can be
played, and the cross is sewn in the same thread as the cut. The questions come from a Convex
query that never carries the right answers (`convex/care/round.ts`, `src/Stage.tsx`,
`src/Doll.tsx`).

### 2026-12-22 - 1dec1fd: second film
An 85-second film replaces the first one: the doll, one whole round, a patient answering out
loud, the evening shift and the call. Filming it showed a button on the nurse's board that
couldn't be read under the mouse; fixed (`public/vuelta-film.mp4`, `blender/film/`).

### 2026-12-23 - e17549d: plain words
Every sentence a patient reads or hears was measured in both languages, and the hard ones rewritten
and compared with their MedlinePlus pages (`eval/READING.md`, `docs/FRASES.md`). It showed a gap: the
C-section plan never said when bleeding is too much. Now it does. The owner still has to approve the changes.

### 2026-12-23 - d93d1ba: evidence, and asking again
Read the studies on teach-back and the projects closest to ours (`docs/MERCADO.md`). The home page now shows
one study as a hundred homes with the lights on or off (`src/Homes.tsx`). The same study shows people forget
within days, so the care history asks again from day 2 (`src/Again.tsx`, `convex/care/round.ts`).

### 2026-12-23 - de82649: a tired judge's walk
Used every page as someone new. The menu went from six pages to three, two home sections that said the same
thing became one, the phone now says what Vuelta is, and two lines about Hedra clips that don't exist yet are gone.

### 2026-12-23 - 94cd6ec: technical audit
Four new sets of trick answers about who to call, each committed before the rules read them: 18 of 24, 8 of 16,
8 of 12 and 8 of 14 got through the first time (`eval/who.ts`, `convex/voice/who.ts`). The hourly deletion could
miss old words on a busy day and erasing a big board left rows; both fixed with tests. Each phone has its own limit
now, and the app says when the internet is gone (`src/Safety.tsx`).

### 2026-12-23 - 9f762ea: ready to submit, not submitted
A README half as long that says first what isn't real yet, a judge's guide with three steps that matter, every form
field ready to copy (`docs/SUBMISSION.md`) and new pictures of today's app (`scripts/shots.py`). Walking the guide
showed that the first screen let you skip the second explanation after a miss; now there is one button.

### 2026-12-23 - 7ee667a: end of the night
Last walk on the live site: all twelve crosses, the evening shift, a call settled, its record and the film work.
What's left isn't code: one partner running for real, and real voices (`VUELTA_GOAL.md`).

### 2026-12-23 - c9a8307: one thread, four people
Vuelta no longer ends at the hospital door (`docs/HILO.md`). With the patient's yes, how they feel and whether they
still know when to call come back to the nurse's board. The patient can give a link to someone at home, who can say
"I'm worried". The doctor sees which parts are hard, without names or words, and chooses which approved explanation
goes first (`convex/home.ts`, `src/AtHome.tsx`, `src/Family.tsx`, `src/Doctor.tsx`, `src/Web.tsx`). Walking it showed
that leaving the demo to read the shift record lost the board; now it waits. No real patient, family, nurse or doctor
has used this yet.

### 2026-12-23 - 5264771: ninety seconds, and a nod
Compared the app with what experts in other fields publish (`docs/GANAR.md`). Two changes: a path for judges that gives
one step at a time and ends with what really ran, including how long an answer took to reach the nurse, measured in the
visitor's browser (`src/Judge.tsx`, `src/crossing.ts`); and Alma nods while someone talks, without hinting if they are right.

### 2026-12-23 - 6a40a48: audit: slow phones, shaky hands
Measured the production build on a slow phone and tried to break it (`docs/AUDITORIA.md`). The demo's main picture went
from 7.7 to 2.7 seconds and the home page's from 8.1 to 4.8, by showing light stills before the animation and loading
each page's code alone. A second quick tap could press the button that had just appeared; now it can't (`src/steady.ts`).
The page can only talk to our server and AssemblyAI, and CI fails if the first screen gets heavy.

### 2026-12-23 - 25e88d6: audit: how it looks
Scored ten visual areas from screenshots at three sizes, by our own judgment, and raised every one to at least 4 of 5
(`docs/AUDITORIA.md`). The hundred houses are felt now (`blender/homes.py`), the care page has two even columns and tablets
no longer cut the label. The home page is written ahead at build time (`src/first/`), so on a slow phone its main picture
shows in 2.6 to 2.8 seconds instead of 5.6 to 5.9 in the lab. That replaces the simulated numbers in the entry above. The
demo still takes about 5 seconds there.

### 2026-12-23 - 49430bd: audit: the judge's first minute
Checked the first screen against three questions: is it clear in ten seconds, is the picture the mechanism, does the
visitor cause something (`docs/AUDITORIA.md`). Now it says who it's for, a thread runs from the cut to what the nurse sees,
and missing twice shows "Needs a call". On a phone it all fits on one screen. "Try the demo" opens the guided path. If the
server doesn't answer, the demo says so and shows a recording instead of waiting forever. No outsider has timed it yet.

### 2026-12-23 - e9c6395: test: a whole hospital at once
Wrote the prediction first, then made up to 256 phones answer in the same second on a real Convex engine
(`load/README.md`). It never lost an answer, but the last nurse waited 24 to 44 seconds: every answer added one to one
shared count. The count is now split in 160 with `@convex-dev/rate-limiter` and it takes about 4 seconds. Dropped lines:
1,075 of 1,075 questions arrived once. There is a replay on *How we know*. The engine ran on a rented computer, not on the
live site.

### 2026-12-23 - f08035b: AssemblyAI is real
The key is in Convex. On the live site Alma spoke the first script in English and Spanish, and the live ear heard both back
almost word for word, with the first words after 0.3 to 0.5 seconds. A nurse's own voice can now be lent through
AssemblyAI (`NURSE_VOICE`), in both languages, and is deleted within the hour if she takes it back; nobody has lent one
yet. We didn't get Hedra credits, so Hedra is out of what we promise. Its code stays and has never run. Wrote the
prediction for the listening exam (`ear/README.md`) before running it.

### 2026-12-23 - 99c981c: the listening exam, out loud
171 answers said by computer voices and heard live by AssemblyAI: 167 decisions the same as in writing with a clean voice,
162 with four people talking behind (`ear/README.md`). It found that "nomás" (only) is written "no más" (no more), and that
Vuelta accepted it. Ten new sentences were scored before the rule changed: five of seven dangerous ones got through, now none does.
Our first version of the exam blamed the ear for words our own program had cut. A browser now answers Alma out loud on the
live site after each publish.

### 2026-12-23 - dc301ff: Alma praised a dangerous answer
Attacked the promise itself, "Alma knows if you understood". "I won't pop it, I just drain it with a needle" passed. So did
64 of 86 answers with a second plan behind the right one. The cause was the way of deciding, not a missing word: it looked
for the right idea and stopped. Now whatever is left in the answer makes Alma ask one more question, and the nurse reads both
answers (`convex/voice/instead.ts`, `eval/INSTEAD.md`). Every set was committed before the rules read it.

### 2026-12-23 - fc14ad9: a free replacement for the avatar
No budget for Hedra, so we looked for something free. A 262 KB open model (Talking Avatar, MIT) now hears each line in the
browser and moves Alma's own felt mouth: right 3 times in 4, against 1 in 4 with the old way, measured with a robot voice in
both languages (`src/lips/README.md`). Captions start with their sentence. Nothing is sent anywhere and nothing is paid.

### 2026-12-23 - 7c611b2: the local version works again
`npm run preview:local` stopped at the first answer since the afternoon's rate limiter change. The live site was fine. Fixed,
and every change now starts it and answers Alma once.

### 2026-12-23 - 6ced2b7: sound, and real home mistakes
Alma's lips now use the text and the sound together: the words say which mouth, the model says when. Right 80% to 88% of the
time, from 62% to 75% (`src/lips/README.md`). Each caption word appears when she says it. Her voice was quiet, so each file is
raised 4.5 to 7.5 decibels without decoding it (`convex/voice/louder.ts`). New lines took about 0.7 seconds to be made while the
patient waited, so she now learns all 1,324 ahead of time, slowly, for about one dollar of free credit, once.
Then 173 answers with real home mistakes, like egg white on a burn, marked by an AI assistant before the code read them. On the
closed set 1 of 50 dangerous ones got through (`eval/MYTHS.md`). No clinician has checked the marks.

### 2026-12-23 - 6fae509: the first screen is tonight, at home
The owner said the first picture didn't explain itself: a cross means "wrong" to most people, and here it meant "right". Now the
first screen is the patient's house, open like a doll's house (`blender/tonight.py`, 63 frames, all by code). What you answer is
what she does: she showers and the thread comes out, or she goes to bed with the lamp on. The same rules as before decide. The
thread coming out is a picture of the risk, not what water does to real stitches, and Alma's approved words say the real advice.
Testing it by typing found a fault that was already there: touching the box while the page showed itself took the box away. Fixed. The owner then asked for the other half: what she can do, and how. Two more scenes
show it, drawn from the page of MedlinePlus the plan names: patting beside the stitches with a clean towel, and, two days later,
washing around them with cool water and soap. The words on them are sentences of Alma's approved lines, unchanged.

### 2026-12-23 - 8192507: the house, inside the demo too
The first screen told one story and the demo another. Now the patient's phone uses the same house for the shower question: the
mistake, how to dry it while Alma explains again, and what a good answer brings (`src/Told.tsx`). Someone who says "I don't know"
made no mistake, so nothing bad happens to her.

### 2026-12-23 - d90ef7a: windows instead of cuts
On the board a cross meant "understood", and people read a cross as "wrong". Now each patient is a house with a window for each part:
dark, lit, lit with a plant if it took a second explanation, red with a mark when someone has to call (`blender/windows.py`,
`src/Windows.tsx`). The words stay beside it, so nobody has to tell colours apart. The marks under a patient's words are lines now.

### 2026-12-23 - 0d8d7e7: an infection, and when to call
The other two questions of the demo happen in the house too: she lets it be while nights and days go by and the wound gets redder,
she looks at it with a thermometer, she calls the clinic. Drawn from the signs on the MedlinePlus page the plan names; the words
are Alma's approved lines, unchanged. 164 frames in all, made by code.

### 2026-12-23 - bb814b2: three sections and one button
The home page had six sections and three big buttons. It keeps what happens tonight, why it matters and who it joins, and one yellow
button, to the judges' path. What Alma does, the days after and the guardrails moved to "How it works" (`src/How.tsx`), linked below.

### 2026-12-24 - f24d263: the film, the cover and the pictures again
All of them still showed the doll and the cuts. The film is 86 seconds, filmed in the real app with a simulated microphone: home, the
mistake, how to do it, out loud with a nurse watching, a whole evening, and the numbers. The cover, the picture for links, the README's
pictures and the judge's guide follow it. Filming it at other sizes found the nurse's sign covering the advice. Fixed.

### 2026-12-25 - b714a97: clear isn't cleared
A simulated review by another AI, not by real people, pointed at something true: the last screen said "You're ready to go home", as if
the app could discharge someone. It now says the answers were clear, that this isn't a discharge, and that the nurse decides. The end
is a receipt with the server's own time, whether a call is pending or done, what comes next and what happens to the patient's words
(`src/Receipt.tsx`). The first screen says who sends Alma, that it isn't a test and that her voice is AI. Asking again is no longer
red, and the question for the nurse and the line about calling the clinic or 911 stay on every screen of the patient's phone. No
listening rule changed. The test with real people is still to do (`docs/PRUEBA.md`).

### 2026-12-25 - 14f6251: a judge on a phone
Walked the judges' path as someone on a phone, on a simulated iPhone. Four things were in the way and are fixed: Alma started
talking below the screen, with her words and her sound button out of sight; the last step asked for the nurse's board, whose tab
had scrolled away; the button to go on after a miss was out of sight; and with the microphone blocked, Alma's second question never
showed (`src/Judge.tsx`, `src/Patient.tsx`, `src/Talk.tsx`). `preview/phone.py` walks it again. The film was made again from the app as it is
now. On the live site that day a browser with a recorded voice answered out loud, once wrong and once in two languages, through
AssemblyAI, and the board got both. Not tested yet: real phones, people outside the team, a nurse. Hedra has still never run.

### 2026-12-27 - f2047ba: one look for every page
Redrew the whole interface as one system (`src/styles/`, in place of a 4,500-line file patched over itself): light ground, white
cards, one typeface, one violet, and the felt pictures as the only decoration. Phones get a tab bar at the bottom. Sections move in as
you scroll, never fade, and stay still for anyone who asks for less motion. The judges' path shows one step in a black pill and one
button to press. The care page lists its twelve reasons in words as well as on the doll. No sentence for patients, medical line or
listening rule changed.
Pressed every control on the main pages and walked the whole thread in both languages, from the first question to the family and
the doctor. That found an empty search that did nothing, a plan cut off on phones, and the night picture turning black on a busy
machine before its first frame. Fixed. The film is still the one from December 24, with the look before this one.

### 2026-12-27 - d549087: presses that got lost
Showing the app to a teammate, some buttons did nothing. Holding each press as long as a finger does found three ways to lose one:
the home page is written ahead and looked ready before it listened (up to 1.6 seconds on a slow phone); on phones the bottom bar came
back under the finger while pressing Send; and on smaller laptops the card with the step floated over "Fill the evening shift", which is
the last step. Early presses now count, the bar waits, and the card takes you to the button (`vite.config.ts`, `src/Stage.tsx`,
`src/styles/base.css`, `src/Judge.tsx`). `preview/phone.py` presses them on a phone and three laptop sizes. The page weighs the same as before the
redesign, about 2 MB, so weight alone doesn't explain it.

### 2026-12-27 - e7dc0c9: Hedra is real

Earlier entries said Hedra had never run; that stopped being true tonight. We
funded the Hedra API wallet ourselves (the minimum top-up is $20 and no
participant credits existed), set the key only in Convex production environment
variables, and generated clips one at a time from the team's studio. First a
540p patient clip, "Keep it dry first" ($0.278), then four 720p showcase clips
of 16.84 to 18.36 seconds each, where Alma explains who Vuelta is for, how a patient
uses it, what the clinic sees in Convex, and why it matters ($3.595). Total
Hedra spend: $3.873, with $0 reserved and no failed jobs. Each finished clip was
copied into Convex storage, watched in full, approved with "Show to patients",
and now plays without an account: four on the home page, one in the English demo. Hedra gives Alma her
face and voice; Convex stores the approved clips and updates the nurse's live
board. Without Hedra our felt puppet explains instead; without Convex nothing works. Generation was switched off
right after (`HEDRA_GENERATION` deleted); $16.127 is left in the wallet.

### 2026-12-27 - 3dee27b: everything says the same thing
Ten checks of the film, the clips, the pictures, the numbers, the partners, this log and the form against the live app
(`docs/COHERENCIA.md`). The worst find was in the app: in English, Alma's first explanation had become a Hedra clip, the sound
button went away with the old one, and her real voice stayed off for the first question. The test that answers out loud on the live
site had been failing since then for the same reason. Now whoever hears the clip hears her questions (`src/Clip.tsx`). The film was made
again with the new look, 83 seconds. The README's pictures too: one still showed the study's numbers the wrong way round. The
judges' page said no Hedra clip was in the demo, and there is one. No listening rule and no medical sentence changed.

### 2026-12-28 - df9d7f7: clips download only when someone presses play
The free Convex plan includes 1 GB of outgoing data a month and we passed it: 1.23 GB, of which 868 MB was serving files. The home
page asked for all four Hedra clips as soon as it opened. Now every clip, the one in the demo too, shows a small picture and a play
button, and no byte of video leaves Convex before the press (`src/ClipVideo.tsx`).
