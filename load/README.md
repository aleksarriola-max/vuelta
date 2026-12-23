# Many patients at once

**256 phones answer at the same second. With one shared count, the last nurse saw her answer after 24 to 44 seconds, in four runs. With that count split into 160 parts, after about 4.** No answer was lost in either case.

[Watch the replay](https://rare-lion-544.convex.site/#/proof), or run it yourself: open the *load* job in Actions and press *Run workflow*. It needs no key. It starts a real Convex engine on a GitHub machine and never touches the public site.

## What we wrote before the first run

1. **We think** a nurse sees an answer in under a quarter of a second with 8 phones, and in under one second with 256. We think the first thing to break is ours, not Convex: every answer adds one to the same shared counter.
2. **We will** have 8, 32, 64, 128 and 256 phones answer at the same second, eight patients to a nurse. Then 120 phones lose their connection as they send a question to the nurse.
3. **We will measure** when each nurse sees each answer, which answers fail and why, and how many questions arrive once, twice or never. The second part runs two ways: with Convex's live client, and with the ordinary "send it again".
4. **It breaks if** one answer is lost, or a nurse gets the same question twice.

**We were wrong about the first number and right about the cause.** Eight phones already took 0.3 to 0.9 seconds.

## 1. Where it slowed down

How long until the last nurse saw her answer. 128 and 256 phones, three rounds each on one machine, December 23. The last answer, in seconds.

| Parts in the count | 128 phones | 256 phones |
| --- | --- | --- |
| 1 | 18.6 to 20.0 | 40.5 to 45.7 |
| 5 | 5.6 to 8.4 | 14.5 to 15.2 |
| 10 | 7.1 to 7.6 | 15.3 to 16.4 |
| 20 | 5.0 to 7.0 | 11.0 to 11.1 |
| 40 | 3.2 to 4.0 | 5.1 to 9.9 |
| 80 | 2.5 to 3.4 | 4.9 to 5.5 |
| **160, what we use** | **1.8 to 2.2** | **3.9 to 4.4** |
| No count at all | 1.6 to 1.7 | 3.3 to 3.5 |

- **Why.** Two answers that change the same row can't both be saved at once, so Convex runs one of them again. With one row for everybody, that is almost all of them.
- **What it isn't.** With the same phones, a change that touches only the patient's own row took under one second with 256.
- **What we did.** The limit on answers now uses [`@convex-dev/rate-limiter`](https://www.convex.dev/components/rate-limiter), split in 160 parts of 10 a minute. See `limitCrowd` in [`convex/lib.ts`](../convex/lib.ts).

## 2. The Wi-Fi goes in the hallway

A phone sends a question for the nurse and loses its line within 0.4 seconds. 120 phones a round, one second without signal.

| Nine rounds on December 23, with the count split | Sent | Arrived once | Twice | Never |
| --- | --- | --- | --- | --- |
| Convex's live client | 1,075 | **1,075** | 0 | 0 |
| Ordinary call, sent again if nothing comes back | 1,080 | 1,070 | 8 | 2 |

The live client remembers what it sent and Convex recognises it when the line returns, so the nurse never gets a question twice. In five more tries on the small computer the page didn't load in time, so nothing was sent; they aren't in the table.

## What this doesn't show

- The engine ran on one small computer that also played all the phones. Convex's cloud is different. Compare the rows with each other, not with your phone.
- Real people don't answer in the same second. This looks for the edge, not for a normal evening.
- The phones were a program. No real patient, no real Wi-Fi.
- 40 parts ran on several machines, so its range is wider.

## For the Convex team

1. **The rule in your docs held for a burst.** The rate limiter's README suggests dividing the most requests per second by two. For 256 at once that is 128 parts, and our best results started right there. The docs say "queries per second"; saying that a burst counts the same would have saved us this test.
2. **Nothing warned us before going live.** With one shared row everything passed: 134 tests, and a live demo with eight patients. It only got slow. [`npx convex insights`](https://docs.convex.dev/cli/reference/insights) finds exactly this, but its page says it works only with a cloud deployment and a signed-in user. The same hint from the local engine would show it on day one.
3. **The live client hides it, plain calls don't.** With one shared count, 75 to 87 of 120 questions sent by plain HTTP ended in a write conflict error. With the live client, all of them got through, late. A line about that in the page on write conflicts would help whoever mixes both.
