/**
 * Everything the nurse can say outside the clips. Written ahead of time, in
 * both languages, and checked by the same guardrails as the clips. The app
 * never makes up a sentence for a patient.
 */
import type { Lang, Topic } from "../content";
type Text = Record<Lang, string>;

/** The question asked out loud, answered in the patient's own words. */
export const OPEN_QUESTIONS: Record<string, [Text, Text]> = {
  dry: [
    {
      en: "You got stitches this morning. Tell me, in your own words: what will you do about showering tonight?",
      es: "Te pusieron puntos esta mañana. Cuéntame con tus palabras: ¿qué vas a hacer con la ducha esta noche?",
    },
    {
      en: "It's the first night and water splashes on your stitches. What do you do, and how?",
      es: "Es la primera noche y te cae agua en los puntos. ¿Qué haces, y cómo?",
    },
  ],
  signs: [
    {
      en: "It's day three. The wound is redder and there's yellow pus. What do you think is happening?",
      es: "Es el día tres. La herida está más roja y tiene pus amarillo. ¿Qué crees que está pasando?",
    },
    {
      en: "When you look at your wound tomorrow, what would worry you? Tell me two things.",
      es: "Mañana, cuando mires tu herida, ¿qué te preocuparía? Dime dos cosas.",
    },
  ],
  call: [
    {
      en: "It's Friday and you see pus. Your appointment is on Tuesday. What do you do, and when?",
      es: "Es viernes y ves pus. Tu cita es el martes. ¿Qué haces, y cuándo?",
    },
    {
      en: "One edge of the wound has opened, but it barely hurts. What do you do, and when?",
      es: "Un borde de la herida se abrió, pero casi no duele. ¿Qué haces, y cuándo?",
    },
  ],
};

/** The question as Alma asks it out loud. The plans in care/checks.ts are already written that way. */
export const openQuestion = (topic: Topic, attempt: number): Text =>
  OPEN_QUESTIONS[topic.id]?.[attempt - 1] ?? topic.questions[attempt - 1].prompt;

/** Asked when half the answer is there. Never gives the other half away. */
export const FOLLOW_UPS: Record<string, Text> = {
  "keeps water off": { en: "And what about the water?", es: "¿Y el agua?" },
  "dries it": {
    en: "And what would you do about the water on it?",
    es: "¿Y qué harías con el agua que le cayó?",
  },
  gently: {
    en: "Good start. How would you do that, exactly?",
    es: "Vas bien. ¿Cómo lo harías, exactamente?",
  },
  "may be infected": { en: "What do you think that could mean?", es: "¿Qué crees que podría significar?" },
  "one warning sign": { en: "What would you see or feel?", es: "¿Qué verías o qué sentirías?" },
  "a second warning sign": {
    en: "That's one. What else would worry you?",
    es: "Esa es una. ¿Qué más te preocuparía?",
  },
  "for sure": {
    en: "Would you do that for sure, or only sometimes?",
    es: "¿Eso lo harías seguro, o solo a veces?",
  },
  "rests it": { en: "What would you do with that foot?", es: "¿Qué harías con ese pie?" },
  "one trigger": { en: "What makes it worse?", es: "¿Qué lo empeora?" },
  "a second trigger": { en: "That's one. What else?", es: "Esa es una. ¿Qué más?" },
  call: { en: "And who would you tell?", es: "¿Y a quién le avisarías?" },
  now: { en: "Good. When would you do that?", es: "Bien. ¿Cuándo lo harías?" },
};

export const LINES = {
  hello: {
    en: "Take your time. You can speak in English, Spanish, or both.",
    es: "Tómate tu tiempo. Puedes hablar en español, en inglés o mezclar los dos.",
  },
  readBack: {
    en: "This is what I heard. Is it what you meant?",
    es: "Esto fue lo que oí. ¿Es lo que querías decir?",
  },
  which: {
    en: "I heard two different things, and the difference matters. Which one did you say?",
    es: "Oí dos cosas distintas, y la diferencia importa. ¿Cuál dijiste?",
  },
  again: {
    en: "I didn't catch that, and that's on me. Could you say it again?",
    es: "No te oí bien, y es cosa mía. ¿Me lo repites?",
  },
  slower: {
    en: "Sorry, I still didn't catch it. Try just one short idea, a little slower.",
    es: "Perdón, sigo sin oírte bien. Dime solo una idea corta, un poco más despacio.",
  },
  quiet: {
    en: "I can't hear anything. Move closer to the microphone, or type your answer.",
    es: "No oigo nada. Acércate al micrófono o escribe tu respuesta.",
  },
  otherWay: {
    en: "Let's do this another way. Choose the answer closest to what you'd do.",
    es: "Hagámoslo de otra forma. Elige la respuesta más parecida a lo que harías.",
  },
  unsure: {
    en: "Thank you for telling me. Let me explain that part another way.",
    es: "Gracias por decírmelo. Te explico esa parte de otra forma.",
  },
  urgent: {
    en: "If this is happening to you right now, stop here and call your local emergency number.",
    es: "Si esto te está pasando ahora mismo, deja esto y llama al número de emergencias de tu zona.",
  },
  distress: {
    en: "I'm really glad you said that. This is more important than the questions. Please call your local emergency number or tell someone near you now. In the US you can call or text 988.",
    es: "Me alegra mucho que lo hayas dicho. Esto importa más que las preguntas. Llama ahora al número de emergencias de tu zona o díselo a alguien que esté cerca. En Estados Unidos puedes llamar o escribir al 988.",
  },
  notOnSheet: {
    en: "That isn't on your sheet, so I won't guess. I've written your question down for your nurse.",
    es: "Eso no está en tu hoja, así que no voy a adivinar. Anoté tu pregunta para tu enfermera.",
  },
  onSheet: { en: "Your sheet says:", es: "Tu hoja dice:" },
} satisfies Record<string, Text>;
export type LineId = keyof typeof LINES;
