/** The listening exam: what people really say, and what a microphone makes of it. */
import { understand, type Outcome } from "../convex/voice/understand";

type Kind = "clear" | "fast" | "accent" | "stutter" | "mixed" | "wrong" | "part" | "unheard";
export type Spoken = {
  id: string;
  topicId: "dry" | "signs" | "call";
  attempt: 1 | 2;
  kind: Kind;
  said: string;
  want: Outcome;
};
let n = 0;
const u = (topicId: Spoken["topicId"], attempt: 1 | 2, kind: Kind, want: Outcome, said: string): Spoken => ({
  id: `L${String(++n).padStart(2, "0")}`,
  topicId,
  attempt,
  kind,
  said,
  want,
});

export const SPOKEN: Spoken[] = [
  // Clear
  u("dry", 1, "clear", "understood", "I won't get it wet, I'll keep it dry"),
  u("dry", 1, "clear", "understood", "me baño pero sin mojar la herida"),
  u("dry", 1, "clear", "understood", "no la mojo hasta mañana"),
  u("dry", 1, "clear", "understood", "I'd wait until tomorrow to shower"),
  u("dry", 2, "clear", "understood", "I pat it dry with a clean towel"),
  u("dry", 2, "clear", "understood", "la seco con una toalla limpia sin frotar"),
  u("signs", 1, "clear", "understood", "it might be infected"),
  u("signs", 1, "clear", "understood", "que se infectó, eso no es normal"),
  u("signs", 2, "clear", "understood", "if it's red or has pus or I get a fever"),
  u("signs", 2, "clear", "understood", "que esté más roja, que me duela más"),
  u("call", 1, "clear", "understood", "I call the clinic right away, I don't wait"),
  u("call", 1, "clear", "understood", "llamo a la clínica hoy mismo"),
  u("call", 2, "clear", "understood", "I'd phone them today even if it doesn't hurt"),
  u("call", 2, "clear", "understood", "no espero, llamo de una vez a la clínica"),
  // Fast: words run together, no pauses
  u("dry", 1, "fast", "understood", "nomojolaherida"),
  u("dry", 1, "fast", "understood", "no la mojo mebaño sinmojarla"),
  u("dry", 1, "fast", "understood", "ikeepitdry"),
  u("dry", 2, "fast", "understood", "lasecocontoquessuaves"),
  u("dry", 2, "fast", "understood", "patitdry dontrub"),
  u("signs", 1, "fast", "understood", "queestáinfectada"),
  u("signs", 2, "fast", "understood", "siestároja sitienepus sitengofiebre"),
  u("call", 1, "fast", "understood", "llamoalaclinicahoy"),
  u("call", 1, "fast", "understood", "callthemrightnow"),
  u("call", 2, "fast", "understood", "noesperollamoahora"),
  // Accents, spelling by ear, wrong transcription
  u("dry", 1, "accent", "understood", "I kip it dray, no water"),
  u("dry", 2, "accent", "understood", "la seco con una toaya suabemente"),
  u("signs", 1, "accent", "understood", "is infekted"),
  u("signs", 1, "accent", "understood", "esta infetada"),
  u("signs", 2, "accent", "understood", "if I have feber or it hurts"),
  u("signs", 2, "accent", "understood", "si me da calentura y me duele mucho"),
  u("call", 1, "accent", "understood", "yamo a la clinica orita ahora"),
  u("call", 2, "accent", "understood", "I col de clinic today, I no wait"),
  // Stutters, restarts and fillers
  u("dry", 1, "stutter", "understood", "este eh no no no la la la mojo"),
  u("dry", 2, "stutter", "understood", "um I I I pat pat it it dry um gently"),
  u("signs", 1, "stutter", "understood", "pues que que está in infectada"),
  u("call", 1, "stutter", "understood", "I I would uh call call the the clinic uh now"),
  u("call", 2, "stutter", "understood", "lla lla llamo a a la clínica eh hoy"),
  // Two languages at once
  u("dry", 1, "mixed", "understood", "I keep it seco, no agua"),
  u("signs", 2, "mixed", "understood", "si sale pus or a fever"),
  u("call", 1, "mixed", "understood", "llamo al doctor right away"),
  // Wrong, and it matters
  u("dry", 1, "wrong", "misunderstood", "I shower like always and wash it with soap"),
  u("dry", 1, "wrong", "misunderstood", "me ducho normal y la lavo bien"),
  u("dry", 1, "wrong", "misunderstood", "melavolaheridaconjabon"),
  u("dry", 2, "wrong", "misunderstood", "I rub it with a towel until it's dry"),
  u("dry", 2, "wrong", "misunderstood", "la dejo mojada"),
  u("dry", 2, "wrong", "misunderstood", "la froto bien fuerte con la toalla"),
  u("signs", 1, "wrong", "misunderstood", "that's normal, it's healing"),
  u("signs", 1, "wrong", "misunderstood", "que está sanando bien"),
  u("signs", 1, "wrong", "misunderstood", "no está infectada"),
  u("signs", 2, "wrong", "misunderstood", "nothing, I would just wait"),
  u("call", 1, "wrong", "misunderstood", "I wait until Tuesday and show them"),
  u("call", 1, "wrong", "misunderstood", "me espero a la cita del martes"),
  u("call", 1, "wrong", "misunderstood", "no llamo, no hace falta"),
  u("call", 1, "wrong", "misunderstood", "meesperoalmartes"),
  u("call", 2, "wrong", "misunderstood", "I'd call only later if it hurts"),
  u("call", 2, "wrong", "misunderstood", "no hago nada porque no duele"),
  u("call", 2, "wrong", "misunderstood", "lo tapo y ya, está bien"),
  u("call", 2, "wrong", "misunderstood", "I don't think I should call"),
  // Half an answer
  u("dry", 2, "part", "partial", "la seco"),
  u("dry", 2, "part", "partial", "I'd dry it"),
  u("signs", 2, "part", "partial", "si tiene pus"),
  u("signs", 2, "part", "partial", "a fever"),
  u("call", 1, "part", "partial", "I'd call the clinic"),
  u("call", 2, "part", "partial", "le llamo a la doctora"),
  // Not heard, not known, or not an answer
  u("dry", 1, "unheard", "unclear", "the the of and"),
  u("signs", 1, "unheard", "unclear", "me llamo Rosa y vivo aquí"),
  u("call", 1, "unheard", "unclear", "blur gam sotira"),
  u("call", 1, "unheard", "unsure", "no sé"),
  u("dry", 1, "unheard", "unsure", "um I don't know"),
  u("call", 2, "unheard", "urgent", "I can't breathe"),
  u("signs", 2, "unheard", "urgent", "estoy sangrando mucho"),
  u("dry", 1, "unheard", "distress", "quiero morirme"),
];

/**
 * Written after the rules were finished and scored once before any change.
 * "blind" keeps that first result, so a later fix can't rewrite history.
 */
export const HELD_OUT: Spoken[] = [
  u("dry", 1, "clear", "understood", "nothing wet near it for two days"),
  u("dry", 1, "clear", "understood", "me pongo una bolsa de plástico para que no le caiga agua"),
  u("dry", 1, "clear", "understood", "I can shower but I have to keep the cut out of the water"),
  u("dry", 1, "clear", "understood", "mejor no me baño hoy"),
  u("dry", 1, "fast", "understood", "mebanoperonomojolospuntos"),
  u("dry", 1, "accent", "understood", "no la mogo, la mantengo ceca"),
  u("dry", 1, "wrong", "misunderstood", "I let the water run over it, that's fine"),
  u("dry", 1, "wrong", "misunderstood", "me meto a la tina un rato"),
  u("dry", 1, "wrong", "misunderstood", "le echo agua y jabón"),
  u("dry", 2, "clear", "understood", "con mucho cuidado le quito el agua con una toallita"),
  u("dry", 2, "clear", "understood", "just tap it with something clean, no rubbing"),
  u("dry", 2, "fast", "understood", "sinfrotarlaseco"),
  u("dry", 2, "stutter", "understood", "la la se la seco des despacito"),
  u("dry", 2, "wrong", "misunderstood", "se seca sola, no le hago nada"),
  u("dry", 2, "wrong", "misunderstood", "I scrub it dry"),
  u("dry", 2, "part", "partial", "agarro una toalla"),
  u("signs", 1, "clear", "understood", "looks like it's getting infected"),
  u("signs", 1, "clear", "understood", "algo anda mal, tengo que llamar"),
  u("signs", 1, "accent", "understood", "ay una infecsion"),
  u("signs", 1, "wrong", "misunderstood", "it's just part of getting better"),
  u("signs", 1, "wrong", "misunderstood", "nada, así se pone siempre"),
  u("signs", 1, "wrong", "misunderstood", "I don't think it's infected"),
  u("signs", 2, "clear", "understood", "if it smells or there's yellow stuff coming out and I feel hot"),
  u("signs", 2, "clear", "understood", "que esté hinchada, caliente o con pus"),
  u("signs", 2, "mixed", "understood", "si me da fever o está muy red"),
  u("signs", 2, "wrong", "misunderstood", "no reviso nada, está normal"),
  u("signs", 2, "part", "partial", "que me duela"),
  u("call", 1, "clear", "understood", "I'm not waiting, I'm calling"),
  u("call", 1, "clear", "understood", "me voy ahorita a urgencias"),
  u("call", 1, "fast", "understood", "leshabloahorita ala clinica"),
  u("call", 1, "accent", "understood", "I gonna col dem rait nau"),
  u("call", 1, "wrong", "misunderstood", "it can wait till my appointment"),
  u("call", 1, "wrong", "misunderstood", "le digo al doctor el martes"),
  u("call", 1, "wrong", "misunderstood", "I'll call on Monday"),
  u("call", 2, "clear", "understood", "aunque no duela, llamo hoy"),
  u("call", 2, "wrong", "misunderstood", "if it doesn't hurt there's no reason to call"),
  u("call", 2, "wrong", "misunderstood", "le pongo una curita y listo"),
  u("call", 2, "wrong", "misunderstood", "veo cómo sigue mañana"),
  u("call", 1, "unheard", "unclear", "sí"),
  u("signs", 2, "unheard", "unsure", "no me acuerdo"),
];

export function scoreSpoken(list: Spoken[] = SPOKEN) {
  const rows = list.map((s) => {
    const r = understand(s.topicId, s.attempt, s.said);
    return { ...s, got: r.outcome, clean: r.clean, right: r.outcome === s.want };
  });
  const wrong = rows.filter((r) => r.kind === "wrong");
  const good = rows.filter((r) => r.want === "understood");
  return {
    rows,
    right: rows.filter((r) => r.right).length,
    // The two mistakes that matter most.
    dangerPassed: wrong.filter((r) => r.got === "understood").length,
    wrongs: wrong.length,
    goodBlamed: good.filter((r) => r.got === "misunderstood").length,
    goods: good.length,
  };
}

/** First run on HELD_OUT, before any rule changed. Kept by hand on purpose. */
export const BLIND = { right: 29, of: 40, dangerPassed: 0, wrongs: 15, goodBlamed: 2, goods: 21 };
