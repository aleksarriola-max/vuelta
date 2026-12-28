/**
 * Four clips about the whole project, for visitors. The owner wrote these words.
 * They are not patient instructions: no patient screen or question uses them.
 * A clip is shown only if it was made for exactly this text.
 */
export const SHOWCASE = [
  {
    id: "showcase-1",
    title: "Who it is for",
    script:
      "Vuelta is for patients who leave the clinic with stitches and instructions they only heard once, often in a second language. At home, one missed detail can turn a normal recovery into an infection, a call, or another visit.",
  },
  {
    id: "showcase-2",
    title: "How you use it",
    script:
      "Here is how it works. Alma explains one instruction at a time in English or Spanish, then Vuelta asks what you would do in a real moment at home. You can answer by voice or tap, and a wrong answer triggers a clearer second explanation.",
  },
  {
    id: "showcase-3",
    title: "What the clinic sees",
    script:
      "For the clinic, every answer becomes a live receipt in Convex. Staff can see who understood, who needs a call, and which instruction failed, before the first night at home turns confusion into risk. No patient names are needed for the demo.",
  },
  {
    id: "showcase-4",
    title: "Why it matters",
    script:
      "Hedra gives Alma a face and voice patients can follow, while Convex stores each approved clip and updates the receipt in real time. The goal is simple: discharge is not finished when paper is handed over. It is finished when the clinic knows what still needs a human call.",
  },
] as const;

export const showcaseOf = (id: string | undefined) => SHOWCASE.find((s) => s.id === id);

/** All showcase voices and videos together stop here, whatever the general limit still allows. */
export const SHOWCASE_LIMIT_MICROS = 5_000_000;
