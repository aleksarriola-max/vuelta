import { expect, test } from "vitest";
import { create } from "../preview/backend";

test("the local version answers the first time", async () => {
  const { t, ref } = await create();
  const { patientToken } = await t.mutation(ref("boards:startDemo"), { lang: "en" });
  const said = {
    token: patientToken,
    topicIndex: 0,
    attempt: 1,
    text: "I shower like always",
    spoken: false,
  };
  expect(await t.mutation(ref("voice/talk:reply"), said)).toMatchObject({ outcome: "misunderstood" });
});
