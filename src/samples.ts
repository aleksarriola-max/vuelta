/** Things a judge without a microphone can press, the way a microphone would write them. Demo only. */
import type { Lang } from "./i18n";
type Set3 = { fast: string; accent: string; wrong: string };
export const SAMPLES: Record<Lang, Record<string, [Set3, Set3]>> = {
  en: {
    dry: [
      {
        fast: "illshowerbutikeepitdry",
        accent: "I kip it dray, no water",
        wrong: "I shower like always and wash it with soap",
      },
      {
        fast: "patitdry dontrub",
        accent: "I dray it yentle wit a towel",
        wrong: "I rub it with a towel until it's dry",
      },
    ],
    signs: [
      { fast: "itsinfected", accent: "is infekted, no is normal", wrong: "that's normal, it's healing" },
      {
        fast: "ifitsred orhaspus",
        accent: "if I have feber or it hurts",
        wrong: "nothing, I would just wait",
      },
    ],
    call: [
      {
        fast: "icallthemrightnow",
        accent: "I col de clinic today, I no wait",
        wrong: "I wait until Tuesday and show them",
      },
      {
        fast: "icalltheclinictoday",
        accent: "I fone de doctor today",
        wrong: "I'd call only later if it hurts",
      },
    ],
  },
  es: {
    dry: [
      {
        fast: "mebañoperonomojolaherida",
        accent: "no la mogo, la mantengo ceca",
        wrong: "me ducho normal y la lavo bien",
      },
      {
        fast: "lasecocontoquessuaves",
        accent: "la seco con una toaya suabemente",
        wrong: "la froto bien fuerte con la toalla",
      },
    ],
    signs: [
      { fast: "queestáinfectada", accent: "ay una infecsion", wrong: "que está sanando bien" },
      {
        fast: "siestároja sitienepus",
        accent: "si me da calentura y me duele mucho",
        wrong: "no reviso nada, está normal",
      },
    ],
    call: [
      {
        fast: "llamoalaclinicahoy",
        accent: "yamo a la clinica orita ahora",
        wrong: "me espero a la cita del martes",
      },
      { fast: "noesperollamoahora", accent: "yamo oy a la doctora", wrong: "no hago nada porque no duele" },
    ],
  },
};
