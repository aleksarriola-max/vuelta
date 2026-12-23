/**
 * Saying the clip back word for word shows a good memory, not that someone
 * would know what to do at home. This finds long runs of the clip's own words.
 * Short answers never count: "call the clinic right away" is how people talk.
 */
import { SCRIPTS as CLIPS, type Lang, type Topic } from "../content";

/** This many of the clip's words in a row, and most of the answer made of them. */
const RUN = 8;
const SHARE = 0.6;

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const heard = (clips: Topic["scripts"][]) =>
  clips.flatMap((t) => Object.values(t).flatMap((s) => (["en", "es"] as Lang[]).map((l) => plain(s[l]))));
const SCRIPTS = heard(Object.values(CLIPS));

/** `clips` are the words this patient just heard. Without them, the clips about stitches. */
export function echoes(raw: string, clips?: Topic["scripts"]): boolean {
  const said = plain(raw);
  if (said.length < RUN) return false;
  return (clips ? heard([clips]) : SCRIPTS).some((clip) => {
    const at = ` ${clip.join(" ")} `;
    let copied = 0;
    for (let i = 0; i + RUN <= said.length;) {
      let n = RUN;
      if (!at.includes(` ${said.slice(i, i + n).join(" ")} `)) {
        i++;
        continue;
      }
      while (i + n < said.length && at.includes(` ${said.slice(i, i + n + 1).join(" ")} `)) n++;
      copied += n;
      i += n;
    }
    return copied / said.length >= SHARE;
  });
}
