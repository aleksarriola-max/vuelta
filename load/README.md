# Many patients at once

What we wrote down **before** the first run, on December 23:

1. **We think** a nurse sees an answer in under a quarter of a second with 8 phones, and in under one second with 256.
   We think the first thing to break is ours, not Convex: every answer adds one to the same shared counter.
2. **We will** have 8, 32, 64, 128 and 256 phones answer at the same second, eight patients to a nurse, on a real
   Convex engine on a rented machine. Then 120 phones lose their connection as they send a question to the nurse.
3. **We will measure** when each nurse sees each answer, which answers fail and why, and how many questions arrive once,
   twice or never. The second part runs two ways: with Convex's live client, and with the ordinary "send it again".
4. **It breaks if** one answer is lost, or a nurse gets the same question twice.
5. **Convex cares because** a shared counter is what everyone writes on day one, and few know at what size it hurts.
6. **A judge will see it** in the README and at the end of the guided demo.
