/**
 * The approved sheet. Every agent works from these numbered lines and nothing
 * else. Written in our own words from the two pages in SOURCES.
 */
import type { Lang } from "../content";

export const SOURCES = {
  a: {
    name: "MedlinePlus: sutures or staples at home",
    url: "https://medlineplus.gov/ency/patientinstructions/000498.htm",
  },
  b: {
    name: "University of Michigan Health: stitches or staples",
    url: "https://uofmhealth.org/health-library/sid232375",
  },
} as const;

export type Line = { n: number; source: keyof typeof SOURCES; text: Record<Lang, string> };
const line = (n: number, en: string, es: string, source: keyof typeof SOURCES = "a"): Line => ({
  n,
  source,
  text: { en, es },
});

export const SHEET: Line[] = [
  line(
    1,
    "Keep the wound clean and dry for the first 24 to 48 hours.",
    "Mantén la herida limpia y seca las primeras 24 a 48 horas.",
  ),
  line(
    2,
    "After that, wash around the stitches once or twice a day with cool water and soap.",
    "Después, lava alrededor de los puntos una o dos veces al día con agua fresca y jabón.",
  ),
  line(3, "Do not rub the stitches.", "No frotes los puntos."),
  line(
    4,
    "If they get wet, pat them dry gently with a clean towel.",
    "Si se mojan, seca con toques suaves y una toalla limpia.",
  ),
  line(5, "Look at the wound every day.", "Mira la herida todos los días.", "b"),
  line(
    6,
    "More redness, more pain or yellow pus may mean an infection. Call the clinic right away.",
    "Más enrojecimiento, más dolor o pus amarillo pueden indicar una infección. Llama a la clínica de inmediato.",
  ),
  line(
    7,
    "Call right away for a fever of 100°F (37.7°C) or higher.",
    "Llama de inmediato si tienes fiebre de 100 °F (37.7 °C) o más.",
  ),
  line(8, "Call right away if the wound splits open.", "Llama de inmediato si la herida se abre."),
  line(
    9,
    "Call right away if bleeding doesn't stop after 10 minutes of firm pressure.",
    "Llama de inmediato si el sangrado no para tras 10 minutos de presión firme.",
  ),
];

export const TOPIC_LINES: Record<string, number[]> = {
  dry: [1, 2, 3, 4],
  signs: [5, 6, 7],
  call: [6, 7, 8, 9],
};

/** Kept apart from content.ts so the quiz answers never reach the browser's bundle. */
export const TOPIC_NAMES: { id: string; name: Record<Lang, string> }[] = [
  { id: "dry", name: { en: "Keep it dry", es: "Mantenerla seca" } },
  { id: "signs", name: { en: "Spot an infection", es: "Notar una infección" } },
  { id: "call", name: { en: "Know when to call", es: "Saber cuándo llamar" } },
];
