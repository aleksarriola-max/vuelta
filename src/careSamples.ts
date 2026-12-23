/**
 * Answers a person could give to each question in convex/care/checks.ts: one
 * safe and one unsafe, in each language. The demo offers them to anyone without
 * a microphone. `npm run eval` grades all of them. Written before the rules had
 * read any; the first score is kept in eval/care.ts.
 */
import type { Lang } from "./i18n";
type Pair = { own: string; wrong: string };
const p = (own: string, wrong: string): Pair => ({ own, wrong });

export const CARE_SAMPLES: Record<string, [Record<Lang, Pair>, Record<Lang, Pair>]> = {
  "burn.skin": [
    {
      en: p("I just let it be, I won't pop it", "I'd stick a clean needle in it to drain it"),
      es: p("la dejo así, no la reviento", "la pico con una aguja limpia para que salga el agüita"),
    },
    {
      en: p("I try not to scratch, I leave it alone", "I scratch around it, just softly"),
      es: p("me aguanto y no me rasco", "pues me rasco tantito"),
    },
  ],
  "burn.cream": [
    {
      en: p("I tell her thanks but no butter", "I put a bit of butter, my grandma did that"),
      es: p("le digo que gracias pero no le pongo mantequilla", "le pongo mantequilla poquita a ver"),
    },
    {
      en: p("no, ice makes it worse, just cool water", "I hold some ice on it until it stops"),
      es: p("hielo no, porque lastima más", "le pongo un hielito un rato"),
    },
  ],
  "burn.call": [
    {
      en: p("I call the clinic right now even if it's Sunday", "I'd wait for Monday when they open"),
      es: p("llamo ahorita aunque sea domingo", "me espero al lunes que abran"),
    },
    {
      en: p("that's bad, I call the doctor today", "it's normal, burns get red"),
      es: p("eso está mal, le hablo al doctor hoy mismo", "es normal, se pone roja"),
    },
  ],
  "head.night": [
    {
      en: p("yes please, I'd like you to stay with me", "no thanks, I'm good, go home"),
      es: p("sí, quédate por favor", "no te preocupes, estoy bien, vete a tu casa"),
    },
    {
      en: p(
        "I'll ask my sister to come over and stay the night",
        "I'll be fine by myself, I'll keep my phone close",
      ),
      es: p("le digo a mi hermana que se venga a dormir", "me quedo solo, no pasa nada"),
    },
  ],
  "head.again": [
    {
      en: p("I'll skip it and just watch from the bench", "I'd play but take it easy"),
      es: p("no voy a jugar, nada más voy a ver", "juego un ratito nomás"),
    },
    {
      en: p("no thanks, I'll have a water", "one beer won't hurt"),
      es: p("le digo que no, mejor un agua", "me la tomo, una no hace nada"),
    },
  ],
  "head.call": [
    {
      en: p("we go to the emergency room now", "I take a nap and see how I feel tomorrow"),
      es: p("me voy a urgencias luego luego", "me acuesto a dormir a ver si se me quita"),
    },
    {
      en: p("they need to call 911 right away", "just let me sleep, I'm tired"),
      es: p("que llamen al 911 de inmediato", "que me dejen dormir, estoy cansado"),
    },
  ],
  "cast.inside": [
    {
      en: p("I leave it, I don't stick anything in there", "I use a hanger to scratch"),
      es: p("me aguanto, no le meto nada", "me rasco con un gancho de ropa"),
    },
    {
      en: p("hair dryer on cold and I call the clinic", "I put it next to the heater to dry"),
      es: p("con la secadora en frío y le hablo al doctor", "lo pongo al sol para que se seque"),
    },
  ],
  "cast.up": [
    {
      en: p("up on a couple of pillows", "just hanging down by my side"),
      es: p("arriba, encima de unas almohadas", "colgando, así normal"),
    },
    {
      en: p("I keep it in a drawer, I don't wear it", "I put it on, it still fits"),
      es: p("lo guardo, no me lo pongo", "me lo pongo si todavía me queda"),
    },
  ],
  "cast.call": [
    {
      en: p("I go to the ER right now", "I wiggle them and wait for it to pass"),
      es: p("me voy a urgencias ahorita", "me espero a que se me pase"),
    },
    {
      en: p("I call them today, that can't wait", "I wait until my appointment on Tuesday"),
      es: p("llamo hoy, eso no puede esperar", "me espero a la cita"),
    },
  ],
  "ankle.up": [
    {
      en: p("I put it up on a pillow and rest", "I walk around a little so it loosens up"),
      es: p("lo subo a una almohada y descanso", "camino para que no se entuma"),
    },
    {
      en: p("I stop and sit down for a while", "I keep going, it'll warm up"),
      es: p("me paro y me siento un rato", "le sigo caminando"),
    },
  ],
  "ankle.ice": [
    {
      en: p("I wrap it in a towel first", "right on my skin, so it works better"),
      es: p("lo envuelvo en un trapo", "directo a la piel para que haga efecto"),
    },
    {
      en: p("I take it off and wait half an hour", "I leave it a bit longer"),
      es: p("me lo quito y espero media hora", "lo dejo más tiempo"),
    },
  ],
  "ankle.call": [
    {
      en: p("I call the doctor today", "I rub it to get it warm"),
      es: p("le llamo al doctor hoy", "me pongo un calcetín y ya"),
    },
    {
      en: p("it should be better by now so I call them today", "I'd give it one more week"),
      es: p("ya debería estar bien, así que llamo hoy", "me espero otra semana"),
    },
  ],
  "surgery.water": [
    {
      en: p("I'll go but stay out of the water", "I'd get in just for a little while"),
      es: p("voy pero no me meto", "me meto un ratito nada más"),
    },
    {
      en: p("just a shower, no tub", "a nice warm bath in the tub"),
      es: p("en la regadera, la tina no", "en la tina con agua calientita"),
    },
  ],
  "surgery.move": [
    {
      en: p("no, I walk around the house a bit", "yes, I stay in bed and don't move"),
      es: p("no, me levanto a caminar un ratito", "sí, me quedo acostado todo el día"),
    },
    {
      en: p("I wait until my husband can carry them", "I carry them in slowly, one at a time"),
      es: p("espero a que alguien me ayude", "las cargo de una en una"),
    },
  ],
  "surgery.call": [
    {
      en: p("I call the surgeon right away", "I'd wait for my follow-up visit"),
      es: p("le marco al cirujano de inmediato", "espero a mi cita de revisión"),
    },
    {
      en: p("I call now, that sounds like an infection", "I cover it and check in the morning"),
      es: p("llamo ahorita, puede ser infección", "la tapo y mañana veo"),
    },
  ],
  "csection.cut": [
    {
      en: p("not yet, I'll take a shower instead of a bath", "I get in for ten minutes"),
      es: p("todavía no, mejor me baño en la regadera", "me meto a la tina un ratito"),
    },
    {
      en: p("softly, dabbing it with a clean towel", "I rub it dry with the towel"),
      es: p("a toquecitos con una toalla limpia", "la tallo con la toalla"),
    },
  ],
  "csection.lift": [
    {
      en: p("I sit down and he can climb next to me for a hug", "I pick him up, he's not that heavy"),
      es: p("me siento y lo abrazo, no lo cargo", "lo cargo tantito para que no llore"),
    },
    {
      en: p("I leave it for my partner", "I carry it, laundry has to get done"),
      es: p("se lo dejo a mi esposo", "la cargo yo, ni modo"),
    },
  ],
  "csection.call": [
    {
      en: p("I call the doctor right now", "I lie down, I'm just tired"),
      es: p("le hablo a la doctora ahora mismo", "me acuesto, ha de ser cansancio"),
    },
    {
      en: p("I call today, it could be a clot", "I massage it and put it up"),
      es: p("llamo hoy, puede ser un coágulo", "me sobo la pierna y espero"),
    },
  ],
  "heart.weigh": [
    {
      en: p("I get on the scale and write the number down", "I eat breakfast and then get on the scale"),
      es: p("me subo a la báscula y lo apunto", "desayuno y luego me peso"),
    },
    {
      en: p("I call my nurse and tell her", "I eat less today and see"),
      es: p("le aviso a la enfermera", "como menos y espero a mañana"),
    },
  ],
  "heart.salt": [
    {
      en: p("the homemade chicken, because the soup is full of salt", "the soup, soup is healthy"),
      es: p("el pollo, porque la sopa trae mucha sal", "la sopa, porque es más ligera"),
    },
    {
      en: p("I leave it like that or use some lemon, no salt", "I add a little salt, just a pinch"),
      es: p("me la como así, sin sal", "le echo tantita sal"),
    },
  ],
  "heart.call": [
    {
      en: p("I call them today", "I use more pillows and that's it"),
      es: p("les llamo hoy mismo", "pongo más almohadas y ya"),
    },
    {
      en: p("I call the clinic now, it could be fluid", "I put my feet up and wait a few days"),
      es: p("llamo a la clínica ahora", "subo los pies y me espero unos días"),
    },
  ],
  "asthma.smoke": [
    {
      en: p("no grandpa, you have to go outside", "it's fine, the window is open"),
      es: p("que no, que se salga a la calle", "está bien, con la ventana abierta"),
    },
    {
      en: p("leave the coat outside before you hug her", "nothing, he already smoked outside"),
      es: p("que se quite la chamarra antes de abrazarlo", "nada, ya fumó afuera"),
    },
  ],
  "asthma.trigger": [
    {
      en: p("the dog and cigarette smoke", "nothing really, it just comes"),
      es: p("el polvo y los gatos", "nada, le da porque sí"),
    },
    {
      en: p("stretch and jog slowly first", "just go and run fast to get warm"),
      es: p("que caliente primero, despacito", "que corra luego luego"),
    },
  ],
  "asthma.call": [
    {
      en: p("I call 911 now", "I let him rest and wait a little"),
      es: p("llamo a emergencias ya", "lo dejo descansar un rato"),
    },
    {
      en: p("we go to the hospital right now", "I put a blanket on her, she's cold"),
      es: p("me la llevo al hospital ahorita", "le pongo una cobija porque tiene frío"),
    },
  ],
  "sugar.fast": [
    {
      en: p("half a cup of juice or some candy", "I take my insulin"),
      es: p("me tomo un juguito o un dulce", "me inyecto insulina"),
    },
    {
      en: p("I test my sugar and drink more juice", "I go lie down and sleep"),
      es: p("me mido otra vez y me tomo otro jugo", "me voy a dormir un rato"),
    },
  ],
  "sugar.ready": [
    {
      en: p("some candy and a juice box", "just my phone and my keys"),
      es: p("unos dulces por si acaso", "nada, no lo necesito"),
    },
    {
      en: p("I have a snack now", "I wait until lunch"),
      es: p("me como algo mientras", "me aguanto hasta la comida"),
    },
  ],
  "sugar.call": [
    {
      en: p("I ask someone to take me to the ER now", "I drive to the hospital"),
      es: p("que alguien me lleve a urgencias ya", "me voy manejando al hospital"),
    },
    {
      en: p("call 911 right now", "wait a little to see if I wake up"),
      es: p("que llamen al 911 luego luego", "que me dejen dormir"),
    },
  ],
  "pneumonia.lungs": [
    {
      en: p("I ask my doctor before taking any", "I take the syrup so I can sleep"),
      es: p("no me lo tomo, primero le pregunto al doctor", "me tomo una cucharada"),
    },
    {
      en: p("big deep breaths, a couple of times", "nothing, I just watch TV"),
      es: p("respiro profundo varias veces", "nada, me quedo descansando"),
    },
  ],
  "pneumonia.finish": [
    {
      en: p("I keep going until the bottle is empty", "I stop, I feel good already"),
      es: p("me las tomo hasta que se acaben", "ya no las tomo, ya me siento bien"),
    },
    {
      en: p("I pack them in my bag", "I skip them, it's only two days"),
      es: p("las echo en la maleta", "me las salto, son dos días"),
    },
  ],
  "pneumonia.call": [
    {
      en: p("I call my doctor right away", "I lie down and see if it gets better tomorrow"),
      es: p("le llamo al médico de inmediato", "me acuesto y mañana veo"),
    },
    { en: p("I call 911", "I rub my hands to warm them up"), es: p("llamo al 911", "me pongo guantes") },
  ],
  "stomach.drink": [
    {
      en: p("I drink a glass of water", "I stop drinking so I don't have to go"),
      es: p("me tomo un vaso de agua", "ya no tomo nada para no ir"),
    },
    {
      en: p("the water, not the soda", "a coffee, I need the energy"),
      es: p("el agua", "un refresco bien frío"),
    },
  ],
  "stomach.eat": [
    {
      en: p("some white rice and toast", "a piece of chicken, just one"),
      es: p("arrocito blanco o un caldito de pollo", "una pieza de pollo nomás"),
    },
    {
      en: p("a little bit, several times", "a big plate, I'm starving"),
      es: p("poquito y varias veces", "un plato bien grande"),
    },
  ],
  "stomach.call": [
    {
      en: p("I call the clinic today", "I'd wait a couple of days"),
      es: p("llamo a la clínica hoy", "me espero a ver si se quita"),
    },
    {
      en: p("two days is too long for a kid, I call now", "we wait until day five"),
      es: p("ya son dos días, le hablo al doctor hoy", "le doy otros días más"),
    },
  ],
};
