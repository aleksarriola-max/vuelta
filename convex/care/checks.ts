/**
 * What Alma explains and asks for each plan in guides.ts. Same sources, same
 * rules as content.ts: our own words, no medicine names, no doses.
 *
 * Server only. The right answers are here, so no page may import this file.
 */
import { TOPICS, type Lang, type Question, type Topic } from "../content";

type Pair = [en: string, es: string];
const text = ([en, es]: Pair): Record<Lang, string> => ({ en, es });
/** A question, the right answer, two wrong ones, and why. The page shuffles nothing, so `at` places the right one. */
const ask = (prompt: Pair, at: number, right: Pair, wrong: [Pair, Pair], why: Pair): Question => {
  const options = wrong.map((w) => ({ text: text(w), correct: false }));
  options.splice(at, 0, { text: text(right), correct: true });
  return { prompt: text(prompt), options, why: text(why) };
};
const part = (
  id: string,
  name: Pair,
  main: Pair,
  reteach: Pair,
  first: Question,
  second: Question,
): Topic => ({
  id,
  name: text(name),
  scripts: { main: text(main), reteach: text(reteach) },
  questions: [first, second],
});
const CALL: Pair = ["Know when to call", "Saber cuándo llamar"];

const CARE: Record<string, [Topic, Topic, Topic]> = {
  burn: [
    part(
      "burn.skin",
      ["Protect the skin", "Proteger la piel"],
      [
        "Wash the burn gently with soap and water. If a blister forms, leave it whole. An open blister can get infected.",
        "Lava la quemadura con cuidado, con agua y jabón. Si sale una ampolla, déjala entera. Una ampolla abierta se puede infectar.",
      ],
      [
        "Think of it this way: hands off. Leave blisters alone, and when it itches as it heals, don't scratch.",
        "Piénsalo así: manos fuera. No toques las ampollas, y cuando dé comezón al sanar, no te rasques.",
      ],
      ask(
        [
          "A blister has come up on your burn. What do you do with it?",
          "Te salió una ampolla en la quemadura. ¿Qué haces con ella?",
        ],
        1,
        ["Leave it whole", "La dejo entera"],
        [
          ["Pop it so it drains", "La reviento para que salga el líquido"],
          ["Peel the skin off", "Le quito el pellejo"],
        ],
        [
          "Leave blisters whole. An open one can get infected.",
          "Deja enteras las ampollas. Una abierta se puede infectar.",
        ],
      ),
      ask(
        [
          "It's been a week and the burn itches a lot. What do you do?",
          "Pasó una semana y la quemadura te da mucha comezón. ¿Qué haces?",
        ],
        2,
        ["I don't scratch it", "No me rasco"],
        [
          ["Scratch until it stops", "Me rasco hasta que se quite"],
          ["Rub it with a towel", "La froto con una toalla"],
        ],
        [
          "Itching can happen as it heals. Don't scratch it.",
          "La comezón puede ser parte de sanar. No te rasques.",
        ],
      ),
    ),
    part(
      "burn.cream",
      ["What goes on it", "Qué ponerle"],
      [
        "Keep it simple. No butter, no oil, no creams. And no ice: extreme cold can hurt the skin more.",
        "Hazlo simple. Nada de mantequilla, aceite ni cremas. Y nada de hielo: el frío extremo puede lastimar más la piel.",
      ],
      [
        "What's in your kitchen stays in your kitchen. Butter and oil don't belong on a burn. Ice doesn't either.",
        "Lo de la cocina se queda en la cocina. La mantequilla y el aceite no van en una quemadura. El hielo tampoco.",
      ],
      ask(
        [
          "Your aunt says butter will heal the burn faster. What do you do?",
          "Tu tía dice que con mantequilla sana más rápido. ¿Qué haces?",
        ],
        0,
        ["I don't put butter on it", "No le pongo mantequilla"],
        [
          ["Put a little on", "Le pongo poquita"],
          ["Use cooking oil instead", "Mejor le pongo aceite"],
        ],
        ["Butter and oil don't go on a burn.", "La mantequilla y el aceite no van en una quemadura."],
      ),
      ask(
        [
          "It still stings, and there's ice in the freezer. What do you do?",
          "Todavía te arde y hay hielo en el congelador. ¿Qué haces?",
        ],
        1,
        ["No ice", "Nada de hielo"],
        [
          ["Hold ice on it", "Le pongo hielo"],
          ["Put the burn in ice water", "La meto en agua con hielo"],
        ],
        ["Ice can hurt burned skin even more.", "El hielo puede lastimar más la piel quemada."],
      ),
    ),
    part(
      "burn.call",
      CALL,
      [
        "Call the clinic right away if it hurts more, swells or leaks pus. Also if a red line comes from the burn, or you have a fever.",
        "Llama a la clínica de inmediato si duele más, se hincha o le sale pus. También si sale una línea roja de la quemadura o tienes fiebre.",
      ],
      [
        "Don't wait for it to pass. Pus, fever or a red line all mean the same thing: call now.",
        "No esperes a que se pase. Pus, fiebre o una línea roja significan lo mismo: llama ahora.",
      ],
      ask(
        [
          "It's Sunday. The burn is swollen and has pus. What do you do, and when?",
          "Es domingo. La quemadura está hinchada y tiene pus. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call now", "Llamo ahora"],
        [
          ["Wait until Monday", "Espero al lunes"],
          ["Cover it and rest", "La tapo y descanso"],
        ],
        [
          "Swelling and pus are signs of infection. Call right away.",
          "La hinchazón y el pus son señales de infección. Llama de inmediato.",
        ],
      ),
      ask(
        [
          "You see a red line spreading from the burn. What do you do, and when?",
          "Ves una línea roja que sale de la quemadura. ¿Qué haces, y cuándo?",
        ],
        0,
        ["Call right away", "Llamo de inmediato"],
        [
          ["See if it fades tomorrow", "Veo si mañana se quita"],
          ["Nothing, burns are red", "Nada, las quemaduras son rojas"],
        ],
        [
          "A red line from a burn can be an infection. Call right away.",
          "Una línea roja que sale de la quemadura puede ser infección. Llama de inmediato.",
        ],
      ),
    ),
  ],
  head: [
    part(
      "head.night",
      ["The first night", "La primera noche"],
      [
        "For the first 12 to 24 hours, have an adult stay with you. You can sleep. Ask if someone should wake you during the night.",
        "Las primeras 12 a 24 horas, que un adulto se quede contigo. Puedes dormir. Pregunta si alguien debe despertarte en la noche.",
      ],
      [
        "A knock to the head can change how you act, and you may not notice. That's why you need another adult there tonight.",
        "Un golpe en la cabeza puede cambiar cómo actúas, y quizá no te des cuenta. Por eso necesitas a otro adulto ahí esta noche.",
      ],
      ask(
        [
          "A friend offers to stay tonight, but you feel fine. What do you say?",
          "Una amiga ofrece quedarse esta noche, pero te sientes bien. ¿Qué le dices?",
        ],
        1,
        ["Yes, please stay", "Sí, quédate"],
        [
          ["No, go home, I'm fine", "No, vete, estoy bien"],
          ["Just call me tomorrow", "Mejor márcame mañana"],
        ],
        [
          "An adult should stay with you for the first 12 to 24 hours.",
          "Un adulto debe quedarse contigo las primeras 12 a 24 horas.",
        ],
      ),
      ask(
        [
          "You live alone. What will you do about tonight?",
          "Vives sin nadie más. ¿Qué vas a hacer esta noche?",
        ],
        0,
        ["Ask someone to stay with me", "Le pido a alguien que se quede conmigo"],
        [
          ["Sleep alone with the phone nearby", "Duermo solo con el teléfono cerca"],
          ["Lock the door and rest", "Cierro la puerta y descanso"],
        ],
        [
          "Someone needs to be there to notice changes in you.",
          "Alguien tiene que estar ahí para notar cambios en ti.",
        ],
      ),
    ),
    part(
      "head.again",
      ["No second knock", "Sin otro golpe"],
      [
        "While you have symptoms, no sports and no heavy work. Another knock now is dangerous. No alcohol until you're fully well.",
        "Mientras tengas síntomas, nada de deportes ni trabajo pesado. Otro golpe ahora es peligroso. Nada de alcohol hasta estar bien del todo.",
      ],
      [
        "Your brain is healing. A game or a drink can set you back. Your doctor tells you when you can return.",
        "Tu cerebro está sanando. Un partido o un trago te pueden atrasar. Tu médico te dice cuándo puedes volver.",
      ],
      ask(
        [
          "There's a soccer game on Saturday and your head still aches. What do you do?",
          "El sábado hay partido y todavía te duele la cabeza. ¿Qué haces?",
        ],
        2,
        ["I don't play", "No juego"],
        [
          ["Play, but carefully", "Juego, pero con cuidado"],
          ["Play only one half", "Juego solo un tiempo"],
        ],
        [
          "Another knock before you are well is very dangerous.",
          "Otro golpe antes de estar bien es muy peligroso.",
        ],
      ),
      ask(
        [
          "Three days later, at a party, someone hands you a beer. What do you do?",
          "Tres días después, en una fiesta, te dan una cerveza. ¿Qué haces?",
        ],
        1,
        ["I don't drink it", "No me la tomo"],
        [
          ["Just one is fine", "Una no pasa nada"],
          ["Drink it slowly", "Me la tomo despacio"],
        ],
        ["No alcohol until you're fully well.", "Nada de alcohol hasta que estés bien del todo."],
      ),
    ),
    part(
      "head.call",
      ["Get help fast", "Pedir ayuda rápido"],
      [
        "Get help right away if you vomit more than three times. Also if your headache keeps getting worse, or you're hard to wake.",
        "Pide ayuda de inmediato si vomitas más de tres veces. También si el dolor de cabeza empeora o cuesta despertarte.",
      ],
      [
        "Worse is the word to remember. Worse headache, more sleep, more vomiting: call now, even at night.",
        "La palabra clave es peor. Más dolor de cabeza, más sueño, más vómito: llama ahora, aunque sea de noche.",
      ],
      ask(
        [
          "You've vomited four times and your head hurts more each hour. What do you do, and when?",
          "Vomitaste cuatro veces y la cabeza te duele más cada hora. ¿Qué haces, y cuándo?",
        ],
        0,
        ["Get help now", "Pido ayuda ahora"],
        [
          ["Try to sleep it off", "Me duermo a ver si se pasa"],
          ["Wait until morning", "Espero a la mañana"],
        ],
        [
          "Vomiting more than three times or a worsening headache needs help now.",
          "Vomitar más de tres veces o un dolor que empeora necesita ayuda ya.",
        ],
      ),
      ask(
        [
          "It's midnight and your family can hardly wake you. What should they do, and when?",
          "Es medianoche y tu familia casi no puede despertarte. ¿Qué deben hacer, y cuándo?",
        ],
        2,
        ["Call for help now", "Llamar ahora para pedir ayuda"],
        [
          ["Let me sleep", "Dejarme dormir"],
          ["Check again tomorrow", "Revisarme mañana"],
        ],
        ["Being hard to wake is an emergency sign.", "Que cueste despertarte es una señal de emergencia."],
      ),
    ),
  ],
  cast: [
    part(
      "cast.inside",
      ["Dry, and nothing inside", "Seco y sin nada adentro"],
      [
        "Keep the cast dry. Don't put anything inside it, and don't scratch under it. Not even with something thin.",
        "Mantén seco el yeso. No metas nada adentro ni te rasques por debajo. Ni siquiera con algo delgado.",
      ],
      [
        "If it gets wet, use a hair dryer on cool, and call whoever put it on. If it itches, leave it alone.",
        "Si se moja, usa la secadora en aire frío y llama a quien te lo puso. Si te da comezón, no metas nada.",
      ],
      ask(
        [
          "It itches under the cast and you can't stand it. What do you do?",
          "Te da comezón bajo el yeso y no aguantas. ¿Qué haces?",
        ],
        1,
        ["I don't put anything inside", "No meto nada"],
        [
          ["Scratch with a pencil", "Me rasco con un lápiz"],
          ["Pour in some powder", "Le echo talco"],
        ],
        [
          "Nothing goes inside the cast, however much it itches.",
          "Nada va dentro del yeso, aunque dé mucha comezón.",
        ],
      ),
      ask(
        ["The cast got wet in the rain. What do you do?", "El yeso se mojó con la lluvia. ¿Qué haces?"],
        0,
        ["Dry it with cool air and call", "Lo seco con aire frío y llamo"],
        [
          ["Leave it, it will dry", "Lo dejo, ya se secará"],
          ["Dry it with hot air", "Lo seco con aire caliente"],
        ],
        [
          "Dry it with a hair dryer on cool, and call whoever put it on.",
          "Sécalo con la secadora en frío y llama a quien te lo puso.",
        ],
      ),
    ),
    part(
      "cast.up",
      ["Up, and no rings", "En alto y sin anillos"],
      [
        "When you rest, put the arm or leg on pillows, higher than your heart. Take off rings on that side: your fingers can swell.",
        "Cuando descanses, pon el brazo o la pierna más arriba del corazón, sobre almohadas. Quítate los anillos de ese lado: los dedos se hinchan.",
      ],
      [
        "Swelling runs down, like water. Keep the arm or leg up, and leave rings off until you're told it's okay.",
        "La hinchazón baja como el agua. Sube el brazo o la pierna, y no uses anillos hasta que te digan que sí.",
      ],
      ask(
        [
          "You're on the couch watching TV. Where do you keep the arm with the cast?",
          "Estás en el sillón viendo la tele. ¿Dónde pones el brazo con yeso?",
        ],
        2,
        ["Raised on pillows", "En alto, sobre almohadas"],
        [
          ["Hanging at my side", "Colgando a un lado"],
          ["Flat on my lap", "Sobre las piernas"],
        ],
        [
          "Raise it above your heart to bring the swelling down.",
          "Súbelo más arriba del corazón para que baje la hinchazón.",
        ],
      ),
      ask(
        [
          "Someone hands you your ring for the hand with the cast. What do you do?",
          "Te dan tu anillo de la mano que tiene el yeso. ¿Qué haces?",
        ],
        1,
        ["I leave it off", "No me lo pongo"],
        [
          ["Put it on if it fits", "Me lo pongo si me queda"],
          ["Wear it only at night", "Me lo pongo solo de noche"],
        ],
        [
          "Fingers can swell, and a ring can get stuck. Leave it off.",
          "Los dedos se pueden hinchar y el anillo atorarse. No te lo pongas.",
        ],
      ),
    ),
    part(
      "cast.call",
      CALL,
      [
        "Go to the emergency room if your fingers or toes go numb. Also if they look blue or pale, or are hard to move.",
        "Ve a urgencias si los dedos se te duermen. También si se ven azules o pálidos, o si cuesta moverlos.",
      ],
      [
        "Your fingers tell you if blood is getting through. Numb, blue or stuck means get help now. A cast that's too tight means call.",
        "Tus dedos te dicen si la sangre pasa. Dormidos, azules o sin moverse: busca ayuda ya. Un yeso muy apretado: llama.",
      ],
      ask(
        [
          "Your fingers feel numb and look a little blue. What do you do, and when?",
          "Sientes los dedos dormidos y se ven un poco azules. ¿Qué haces, y cuándo?",
        ],
        0,
        ["Go to the emergency room now", "Voy a urgencias ahora"],
        [
          ["Shake my hand and wait", "Sacudo la mano y espero"],
          ["Mention it at my appointment", "Lo digo en mi cita"],
        ],
        [
          "Numb or blue fingers need care right away.",
          "Los dedos dormidos o azules necesitan atención de inmediato.",
        ],
      ),
      ask(
        [
          "The cast feels tighter than yesterday and the pain won't stop. What do you do, and when?",
          "El yeso aprieta más que ayer y el dolor no se quita. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Get help now", "Busco ayuda ahora"],
        [
          ["Wait for my next visit", "Espero a mi próxima cita"],
          ["Get used to it", "Me acostumbro"],
        ],
        [
          "A tight cast with pain that won't stop can't wait.",
          "Un yeso apretado con dolor que no se quita no puede esperar.",
        ],
      ),
    ),
  ],
  ankle: [
    part(
      "ankle.up",
      ["Rest it, raise it", "Descansarlo y subirlo"],
      [
        "Keep your weight off the foot. When you sit or lie down, raise it on a pillow, as high as your heart or higher.",
        "No apoyes el pie. Cuando te sientes o te acuestes, súbelo en una almohada, a la altura del corazón o más arriba.",
      ],
      [
        "Up means less swelling. After about two days you can start to step on it. If it hurts, stop and rest.",
        "En alto se hincha menos. Después de unos dos días puedes empezar a pisar. Si duele, para y descansa.",
      ],
      ask(
        [
          "You're on the couch tonight. What do you do with that foot?",
          "Esta noche estás en el sillón. ¿Qué haces con ese pie?",
        ],
        0,
        ["Raise it on a pillow", "Lo subo en una almohada"],
        [
          ["Keep it on the floor", "Lo dejo en el piso"],
          ["Walk so it doesn't get stiff", "Camino para que no se entuma"],
        ],
        [
          "Raise the foot to the level of your heart or higher.",
          "Sube el pie a la altura del corazón o más arriba.",
        ],
      ),
      ask(
        [
          "Three days later you're walking, and the ankle starts to hurt. What do you do?",
          "Tres días después vas caminando y el tobillo empieza a doler. ¿Qué haces?",
        ],
        1,
        ["Stop and rest", "Paro y descanso"],
        [
          ["Keep walking to loosen it", "Sigo caminando para que afloje"],
          ["Walk faster to get home", "Camino más rápido para llegar"],
        ],
        ["If the ankle begins to hurt, stop and rest.", "Si el tobillo empieza a doler, para y descansa."],
      ),
    ),
    part(
      "ankle.ice",
      ["Ice, the safe way", "Hielo sin quemarte"],
      [
        "Ice for 20 minutes at a time, with a towel between the ice and your skin. Never straight on the skin.",
        "Hielo 20 minutos cada vez, con una toalla entre el hielo y la piel. Nunca directo en la piel.",
      ],
      [
        "Two numbers: 20 minutes on, then at least 30 minutes off. And always a towel in the middle.",
        "Dos números: 20 minutos con hielo y al menos 30 sin hielo. Y siempre una toalla en medio.",
      ],
      ask(
        [
          "You have a bag of ice in your hand. How do you put it on your ankle?",
          "Tienes una bolsa de hielo en la mano. ¿Cómo te la pones en el tobillo?",
        ],
        2,
        ["With a towel in between", "Con una toalla de por medio"],
        [
          ["Straight on the skin", "Directo en la piel"],
          ["Tied on overnight", "Amarrada toda la noche"],
        ],
        ["Put a towel between the ice and your skin.", "Pon una toalla entre el hielo y la piel."],
      ),
      ask(
        [
          "You've had the ice on for 20 minutes and it feels good. What now?",
          "Llevas 20 minutos con el hielo y se siente bien. ¿Y ahora?",
        ],
        0,
        ["Take it off for a while", "Me lo quito un rato"],
        [
          ["Leave it on another hour", "Lo dejo una hora más"],
          ["Fall asleep with it", "Me duermo con el hielo"],
        ],
        [
          "Twenty minutes, then a break of at least 30.",
          "Veinte minutos y luego un descanso de al menos 30.",
        ],
      ),
    ),
    part(
      "ankle.call",
      CALL,
      [
        "Call the clinic if you can't walk, or the foot is numb or cold. Also if it isn't better after 5 to 7 days.",
        "Llama a la clínica si no puedes caminar, o si el pie está dormido o frío. También si no mejora después de 5 a 7 días.",
      ],
      [
        "Numb, cold or changing color isn't part of a normal sprain. Call today. Don't test it for another week.",
        "Dormido, frío o cambiando de color no es de un esguince común. Llama hoy. No lo pruebes otra semana.",
      ],
      ask(
        [
          "Your foot feels numb and cold. What do you do, and when?",
          "Sientes el pie dormido y frío. ¿Qué haces, y cuándo?",
        ],
        1,
        ["Call the clinic today", "Llamo hoy a la clínica"],
        [
          ["Put a sock on and wait", "Me pongo un calcetín y espero"],
          ["Ice it more", "Le pongo más hielo"],
        ],
        ["A numb or cold foot is a reason to call.", "Un pie dormido o frío es motivo para llamar."],
      ),
      ask(
        [
          "A week has gone by and you still can't walk on it. What do you do, and when?",
          "Pasó una semana y todavía no puedes caminar. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call now", "Llamo ahora"],
        [
          ["Give it another week", "Le doy otra semana"],
          ["Walk through the pain", "Camino aunque duela"],
        ],
        ["No better after 5 to 7 days means it's time to call.", "Si no mejora en 5 a 7 días, toca llamar."],
      ),
    ),
  ],
  surgery: [
    part(
      "surgery.water",
      ["Shower, don't soak", "Ducha sí, tina no"],
      [
        "Your cuts were closed with stitches or glue, so you can shower tomorrow. Don't soak: no tub, no pool, until your surgeon says so.",
        "Tus heridas se cerraron con puntos o pegamento, así que mañana puedes ducharte. Nada de remojarte: ni tina ni alberca hasta que tu cirujano lo permita.",
      ],
      [
        "Water that runs is fine. Water you sit in isn't. That goes for tubs, pools and the beach.",
        "El agua que corre está bien. El agua donde te metes, no. Eso incluye tinas, albercas y la playa.",
      ],
      ask(
        [
          "Your cousin invites you to the pool this weekend. What do you do?",
          "Tu primo te invita a la alberca este fin de semana. ¿Qué haces?",
        ],
        1,
        ["I don't get in the water", "No me meto al agua"],
        [
          ["Swim just a little", "Nado poquito"],
          ["Get in up to my chest", "Me meto hasta el pecho"],
        ],
        [
          "No pool or tub until your surgeon says it's okay.",
          "Nada de alberca ni tina hasta que tu cirujano lo permita.",
        ],
      ),
      ask(
        ["Tomorrow you want to wash. Tub or shower?", "Mañana te quieres bañar. ¿Tina o regadera?"],
        2,
        ["Shower", "Regadera"],
        [
          ["A warm tub", "Una tina tibia"],
          ["Neither for a month", "Ninguna en un mes"],
        ],
        ["You can shower. Don't soak in a tub.", "Puedes ducharte. No te metas en la tina."],
      ),
    ),
    part(
      "surgery.move",
      ["Walk, don't lift", "Caminar sí, cargar no"],
      [
        "Start walking at home from day one. But don't lift anything heavy for at least a couple of weeks.",
        "Camina en casa desde el primer día. Pero no cargues nada pesado durante al menos un par de semanas.",
      ],
      [
        "Moving helps. Straining pulls on the cuts. So walk every day, and let someone else carry the heavy things.",
        "Moverte ayuda. Hacer fuerza jala las heridas. Camina todos los días y deja que otra persona cargue lo pesado.",
      ],
      ask(
        [
          "It's your first day at home and you're a bit sore. Do you stay in bed all day?",
          "Es tu primer día en casa y tienes algo de dolor. ¿Te quedas en cama todo el día?",
        ],
        0,
        ["No, I get up and walk a little", "No, me levanto y camino un poco"],
        [
          ["Yes, I don't move at all", "Sí, no me muevo nada"],
          ["Yes, for the whole week", "Sí, toda la semana"],
        ],
        [
          "Start walking after surgery, a little at a time.",
          "Empieza a caminar después de la cirugía, poco a poco.",
        ],
      ),
      ask(
        [
          "The groceries arrived. The bags are heavy and you're the only one home. What do you do?",
          "Llegó el mandado. Las bolsas pesan y no hay nadie más en casa. ¿Qué haces?",
        ],
        1,
        ["I leave them until someone helps", "Las dejo hasta que alguien me ayude"],
        [
          ["Carry them all at once", "Las cargo todas de una vez"],
          ["Carry them slowly", "Las cargo despacito"],
        ],
        ["Nothing heavy for at least a couple of weeks.", "Nada pesado durante al menos un par de semanas."],
      ),
    ),
    part(
      "surgery.call",
      CALL,
      [
        "Call right away if your skin or eyes turn yellow. Also if you have a fever above 101°F, or thick yellow fluid leaks from a cut.",
        "Llama de inmediato si la piel o los ojos se ponen amarillos. También si tienes más de 38.3 °C de fiebre o sale líquido amarillo y espeso de una herida.",
      ],
      [
        "Yellow is the color to watch: yellow eyes, yellow skin, yellow fluid. Any of them means call now. So does fever.",
        "El color que importa es el amarillo: ojos, piel o líquido. Cualquiera significa llamar ahora. La fiebre también.",
      ],
      ask(
        [
          "You look in the mirror and the whites of your eyes are yellow. What do you do, and when?",
          "Te miras al espejo y lo blanco de tus ojos está amarillo. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call now", "Llamo ahora"],
        [
          ["Drink more water and see", "Tomo más agua y veo"],
          ["Wait for my follow-up", "Espero a mi revisión"],
        ],
        [
          "Yellow eyes or skin after this surgery is a reason to call right away.",
          "Ojos o piel amarillos después de esta cirugía son motivo para llamar de inmediato.",
        ],
      ),
      ask(
        [
          "You have a fever of 102 and one cut is leaking. What do you do, and when?",
          "Tienes 39 de fiebre y a una herida le sale líquido. ¿Qué haces, y cuándo?",
        ],
        0,
        ["Call right away", "Llamo de inmediato"],
        [
          ["Put on a clean bandage and wait", "Pongo una venda limpia y espero"],
          ["Sleep and see tomorrow", "Duermo y veo mañana"],
        ],
        [
          "Fever and a leaking cut can mean infection. Call right away.",
          "Si hay fiebre y le sale líquido a una herida, puede ser infección. Llama de inmediato.",
        ],
      ),
    ),
  ],
  csection: [
    part(
      "csection.cut",
      ["Care for the cut", "Cuidar la herida"],
      [
        "In the shower, let water and mild soap run over the cut. No tub or pool until you're told it's okay, usually after 3 weeks.",
        "En la ducha, deja correr agua y jabón suave sobre la herida. Nada de tina ni alberca hasta que te digan, normalmente a las 3 semanas.",
      ],
      [
        "Let the water do the work. Don't scrub. Then pat the cut dry with a clean towel.",
        "Deja que el agua haga el trabajo. No talles. Luego seca la herida con toques y una toalla limpia.",
      ],
      ask(
        [
          "It's your first week. You dream of a long, hot bath. What do you do?",
          "Es tu primera semana. Se te antoja un baño largo en la tina. ¿Qué haces?",
        ],
        0,
        ["I take a shower instead", "Mejor me ducho"],
        [
          ["Take a short bath", "Me meto un ratito a la tina"],
          ["Bathe with salt in the water", "Me meto a la tina con sal"],
        ],
        ["No soaking yet. A shower is fine.", "Todavía no te remojes. La ducha está bien."],
      ),
      ask(
        ["You step out of the shower. How do you dry the cut?", "Sales de la ducha. ¿Cómo secas la herida?"],
        2,
        ["Pat it with a clean towel", "Con toques y una toalla limpia"],
        [
          ["Rub it well", "La froto bien"],
          ["Scrub it to clean it", "La tallo para limpiarla"],
        ],
        ["Pat it dry. No scrubbing.", "Sécala con toques. Sin tallar."],
      ),
    ),
    part(
      "csection.lift",
      ["Nothing heavier than baby", "Nada más pesado que el bebé"],
      [
        "For 6 to 8 weeks, don't lift anything heavier than your baby. Short walks are good for you.",
        "Durante 6 a 8 semanas, no cargues nada más pesado que tu bebé. Las caminatas cortas te hacen bien.",
      ],
      [
        "Use your baby as the measure. Heavier than that? Someone else lifts it. Laundry, groceries, older children too.",
        "Usa a tu bebé como medida. ¿Pesa más? Que lo cargue otra persona. La ropa, el mandado y también los hijos mayores.",
      ],
      ask(
        [
          "Your three-year-old cries to be picked up. What do you do?",
          "Tu hijo de tres años llora para que lo cargues. ¿Qué haces?",
        ],
        1,
        ["I sit down and hug him, without lifting", "Me siento y lo abrazo, sin cargarlo"],
        [
          ["Pick him up quickly", "Lo cargo rapidito"],
          ["Carry him on one side", "Lo cargo de un lado"],
        ],
        [
          "For 6 to 8 weeks, nothing heavier than your baby.",
          "Durante 6 a 8 semanas, nada más pesado que tu bebé.",
        ],
      ),
      ask(
        [
          "The laundry basket is full and heavy. What do you do?",
          "El cesto de ropa está lleno y pesado. ¿Qué haces?",
        ],
        0,
        ["Ask someone else to carry it", "Le pido a alguien que lo cargue"],
        [
          ["Carry it, it's just once", "Lo cargo, es solo una vez"],
          ["Lift it with my legs", "Lo levanto con las piernas"],
        ],
        [
          "Heavier than your baby means someone else lifts it.",
          "Si pesa más que tu bebé, lo carga otra persona.",
        ],
      ),
    ),
    part(
      "csection.call",
      CALL,
      [
        "Call right away if you have a headache that won't go away. Also if you see flashing lights, or one leg is swollen, red and warm.",
        "Llama de inmediato si te duele la cabeza y no se quita. También si ves luces, o si una pierna está hinchada, roja y caliente.",
      ],
      [
        "Being tired is expected. Seeing lights, a headache that stays, or one swollen leg isn't. Those can't wait for your checkup.",
        "El cansancio se espera. Ver luces, un dolor de cabeza que sigue o una pierna hinchada, no. Eso no espera a tu revisión.",
      ],
      ask(
        [
          "Your head has hurt all day and you see flashing lights. What do you do, and when?",
          "Te duele la cabeza todo el día y ves lucecitas. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call right away", "Llamo de inmediato"],
        [
          ["Sleep, it's tiredness", "Duermo, es cansancio"],
          ["Tell them at my checkup", "Lo digo en mi revisión"],
        ],
        [
          "That can be a serious problem after birth. Call right away.",
          "Puede ser un problema serio después del parto. Llama de inmediato.",
        ],
      ),
      ask(
        [
          "One leg is swollen, red and warm. What do you do, and when?",
          "Tienes una pierna hinchada, roja y caliente. ¿Qué haces, y cuándo?",
        ],
        1,
        ["Call now", "Llamo ahora"],
        [
          ["Massage it and rest", "Le doy masaje y descanso"],
          ["Wait to see if it goes down", "Espero a ver si baja"],
        ],
        [
          "One swollen, warm leg can be a clot. Call right away.",
          "Una sola pierna hinchada y caliente puede ser un coágulo. Llama de inmediato.",
        ],
      ),
    ),
  ],
  heart: [
    part(
      "heart.weigh",
      ["Weigh in every morning", "Pesarte cada mañana"],
      [
        "Weigh yourself every morning, before you eat and after the bathroom, and write it down. Weight that jumps can be fluid.",
        "Pésate todas las mañanas, antes de comer y después de ir al baño, y anótalo. Si subes de golpe, puede ser líquido.",
      ],
      [
        "The scale warns you before your body does. More than 2 pounds, or 1 kilo, in one day: call.",
        "La báscula avisa antes que tu cuerpo. Más de 1 kilo, o 2 libras, en un día: llama.",
      ],
      ask(
        [
          "You wake up tomorrow. What do you do before breakfast?",
          "Mañana te despiertas. ¿Qué haces antes de desayunar?",
        ],
        0,
        ["Weigh myself and write it down", "Me peso y lo anoto"],
        [
          ["Eat, then weigh myself", "Desayuno y luego me peso"],
          ["Weigh myself once a month", "Me peso una vez al mes"],
        ],
        [
          "Weigh yourself every morning before you eat, and write it down.",
          "Pésate todas las mañanas antes de comer y anótalo.",
        ],
      ),
      ask(
        [
          "The scale says 3 pounds more than yesterday. What do you do?",
          "La báscula marca kilo y medio más que ayer. ¿Qué haces?",
        ],
        1,
        ["Call the clinic", "Llamo a la clínica"],
        [
          ["Eat less today", "Hoy como menos"],
          ["Weigh myself next week", "Me peso la próxima semana"],
        ],
        [
          "More than 2 pounds (1 kg) in a day is a reason to call.",
          "Más de 1 kg (2 libras) en un día es motivo para llamar.",
        ],
      ),
    ),
    part(
      "heart.salt",
      ["Less salt", "Menos sal"],
      [
        "Eat less salt. Salt makes your body hold on to fluid. Canned soup, fast food and frozen meals carry a lot of it.",
        "Come menos sal. La sal hace que tu cuerpo retenga líquido. La sopa de lata, la comida rápida y la congelada traen mucha.",
      ],
      [
        "Salt pulls water in and your heart has to move it. Leave the shaker off the table, and choose food cooked at home without it.",
        "La sal jala agua y tu corazón tiene que moverla. Quita el salero de la mesa y prefiere comida de casa sin sal.",
      ],
      ask(
        [
          "For lunch there's canned soup, or chicken made at home without salt. Which one, and why?",
          "Para comer hay sopa de lata o pollo hecho en casa sin sal. ¿Cuál, y por qué?",
        ],
        2,
        ["The chicken, it has less salt", "El pollo, porque tiene menos sal"],
        [
          ["The soup, it's light", "La sopa, es ligera"],
          ["Both, a little of each", "Los dos, un poco de cada uno"],
        ],
        [
          "Canned soup has a lot of salt, even if it doesn't taste salty.",
          "La sopa de lata tiene mucha sal, aunque no sepa salada.",
        ],
      ),
      ask(
        ["The food tastes bland. What do you do?", "La comida no sabe a nada. ¿Qué haces?"],
        0,
        ["I don't add salt", "No le pongo sal"],
        [
          ["Add just a pinch", "Le pongo una pizca"],
          ["Add a salty sauce", "Le pongo una salsa salada"],
        ],
        ["Extra salt makes fluid stay in your body.", "La sal de más hace que tu cuerpo retenga líquido."],
      ),
    ),
    part(
      "heart.call",
      CALL,
      [
        "Call if your feet or ankles swell. Call too if you need more pillows to breathe at night. Don't wait for your appointment.",
        "Llama si se te hinchan los pies o los tobillos. Llama también si necesitas más almohadas para respirar de noche. No esperes a tu cita.",
      ],
      [
        "Swollen feet or short breath can mean fluid is building up. Either one is enough to call. You don't need both.",
        "Los pies hinchados o la falta de aire pueden ser líquido que se junta. Con uno solo basta para llamar. No hacen falta los dos.",
      ],
      ask(
        [
          "Last night you needed three pillows to breathe. What do you do, and when?",
          "Anoche necesitaste tres almohadas para respirar. ¿Qué haces, y cuándo?",
        ],
        1,
        ["Call today", "Llamo hoy"],
        [
          ["Buy another pillow", "Compro otra almohada"],
          ["Bring it up at my appointment", "Lo digo en mi cita"],
        ],
        [
          "Needing more pillows to breathe is a reason to call.",
          "Necesitar más almohadas para respirar es motivo para llamar.",
        ],
      ),
      ask(
        [
          "Your ankles are swollen and your shoes don't fit. What do you do, and when?",
          "Tienes los tobillos hinchados y no te quedan los zapatos. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call the clinic today", "Llamo hoy a la clínica"],
        [
          ["Wear bigger shoes", "Uso zapatos más grandes"],
          ["Wait a week", "Espero una semana"],
        ],
        [
          "Swelling can mean fluid is building up. Call.",
          "La hinchazón puede ser líquido que se junta. Llama.",
        ],
      ),
    ),
  ],
  asthma: [
    part(
      "asthma.smoke",
      ["Smoke stays away", "Lejos del humo"],
      [
        "Nobody smokes in the house, not even by a window. Anyone who smokes goes outside and wears a coat.",
        "Nadie fuma en la casa, ni siquiera junto a la ventana. Quien fume, que salga y use un abrigo.",
      ],
      [
        "Smoke sticks to clothes. The coat stays outside or far from your child, so the smoke does too.",
        "El humo se pega a la ropa. El abrigo se queda afuera o lejos de tu hijo, y el humo también.",
      ],
      ask(
        [
          "Grandpa wants to smoke in the kitchen with the window open. What do you say?",
          "El abuelo quiere fumar en la cocina con la ventana abierta. ¿Qué le dices?",
        ],
        1,
        ["Not in the house, please go outside", "En la casa no, por favor sal"],
        [
          ["Okay, by the window", "Está bien, junto a la ventana"],
          ["Okay, but only one", "Está bien, pero solo uno"],
        ],
        [
          "Nobody should smoke inside, even with a window open.",
          "Nadie debe fumar adentro, aunque haya una ventana abierta.",
        ],
      ),
      ask(
        [
          "He smoked outside and comes in to hug your child. What do you ask him to do?",
          "Fumó afuera y entra a abrazar a tu hijo. ¿Qué le pides?",
        ],
        0,
        ["Take off his coat first", "Que primero se quite el abrigo"],
        [
          ["Nothing, he smoked outside", "Nada, ya fumó afuera"],
          ["Just wash his hands", "Solo que se lave las manos"],
        ],
        [
          "Smoke sticks to clothes. The coat stays away from the child.",
          "El humo se pega a la ropa. El abrigo se queda lejos del niño.",
        ],
      ),
    ),
    part(
      "asthma.trigger",
      ["Know what sets it off", "Qué se lo provoca"],
      [
        "Learn what makes it worse: pets, dust, mold, smoke, strong smells, grass and cold air are common.",
        "Aprende qué lo empeora: mascotas, polvo, moho, humo, olores fuertes, pasto y aire frío son comunes.",
      ],
      [
        "Starting to run too fast can set it off too. Warm up slowly first, more so on a cold day.",
        "Empezar a correr de golpe también lo provoca. Primero calentar poco a poco, y más si hace frío.",
      ],
      ask(
        [
          "What could make your child's asthma worse? Tell me two things.",
          "¿Qué puede empeorar el asma de tu hijo? Dime dos cosas.",
        ],
        2,
        ["Dust and smoke", "El polvo y el humo"],
        [
          ["Nothing, it just happens", "Nada, pasa porque sí"],
          ["Drinking water and sleeping", "Tomar agua y dormir"],
        ],
        [
          "Pets, dust, mold, smoke, smells, grass and cold air often make it worse.",
          "Mascotas, polvo, moho, humo, olores, pasto y aire frío suelen empeorarlo.",
        ],
      ),
      ask(
        [
          "It's a cold morning and there's a soccer game. What does your child do before running?",
          "Es una mañana fría y hay partido. ¿Qué hace tu hijo antes de correr?",
        ],
        1,
        ["Warm up slowly", "Calienta poco a poco"],
        [
          ["Start running right away", "Se pone a correr luego luego"],
          ["Run fast to get warm", "Corre rápido para entrar en calor"],
        ],
        ["A slow warm-up helps keep an attack away.", "Calentar poco a poco ayuda a evitar una crisis."],
      ),
    ),
    part(
      "asthma.call",
      ["Get help fast", "Pedir ayuda rápido"],
      [
        "Get help right away if the chest pulls in with each breath. Also if lips or nails look blue.",
        "Pide ayuda de inmediato si se le hunde el pecho al respirar. También si los labios o las uñas se ven azules.",
      ],
      [
        "Look at the chest and the lips. Ribs showing with each breath, or a blue color, means help now, not after a nap.",
        "Mira el pecho y los labios. Si se marcan las costillas al respirar o hay color azul, es ayuda ya, no después de una siesta.",
      ],
      ask(
        [
          "The skin between his ribs pulls in with each breath. What do you do, and when?",
          "La piel entre las costillas se le hunde al respirar. ¿Qué haces, y cuándo?",
        ],
        0,
        ["Get help now", "Pido ayuda ahora"],
        [
          ["Let him rest and see", "Lo dejo descansar y veo"],
          ["Call tomorrow", "Llamo mañana"],
        ],
        [
          "A chest that pulls in means it's very hard to breathe.",
          "Si se hunde el pecho, le está costando mucho respirar.",
        ],
      ),
      ask(
        [
          "Her lips look bluish. What do you do, and when?",
          "Tiene los labios medio azules. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call for emergency help now", "Llamo a emergencias ahora"],
        [
          ["Put a sweater on her", "Le pongo un suéter"],
          ["Wait ten minutes", "Espero diez minutos"],
        ],
        [
          "Blue lips mean she isn't getting enough air.",
          "Los labios azules indican que no le llega suficiente aire.",
        ],
      ),
    ),
  ],
  sugar: [
    part(
      "sugar.fast",
      ["Fast sugar, then wait", "Azúcar rápida y esperar"],
      [
        "If you shake or sweat, check your sugar. Below 70, take fast sugar at once: half a cup of juice, or a spoonful of sugar or honey.",
        "Si tiemblas o sudas, mídete el azúcar. Abajo de 70, toma azúcar rápida enseguida: media taza de jugo, o una cucharada de azúcar o miel.",
      ],
      [
        "Remember 15 and 15. Fast sugar, wait 15 minutes, check again. Still low? Do it once more.",
        "Recuerda 15 y 15. Azúcar rápida, espera 15 minutos y mídete otra vez. ¿Sigue baja? Repite.",
      ],
      ask(
        [
          "You're shaking and sweating, and your meter says 62. What do you do?",
          "Estás temblando y sudando, y tu medidor marca 62. ¿Qué haces?",
        ],
        1,
        ["Drink some juice right away", "Tomo jugo enseguida"],
        [
          ["Lie down until it passes", "Me acuesto hasta que se pase"],
          ["Take my insulin", "Me pongo insulina"],
        ],
        ["Below 70, take fast sugar right away.", "Abajo de 70, toma azúcar rápida de inmediato."],
      ),
      ask(
        [
          "Fifteen minutes after the juice, you still feel shaky. What do you do?",
          "Pasaron 15 minutos desde el jugo y sigues temblando. ¿Qué haces?",
        ],
        0,
        ["Check again and take more sugar", "Me mido otra vez y tomo más azúcar"],
        [
          ["Go to sleep", "Me duermo"],
          ["Go for a drive", "Salgo a manejar"],
        ],
        [
          "Check again. If it's still below 70, take more fast sugar.",
          "Mídete otra vez. Si sigue abajo de 70, toma más azúcar rápida.",
        ],
      ),
    ),
    part(
      "sugar.ready",
      ["Be ready for the next one", "Prepárate para la próxima"],
      [
        "Always carry fast sugar with you. Juice, candy or glucose tablets, wherever you go.",
        "Lleva siempre azúcar rápida. Jugo, dulces o tabletas de glucosa, a donde vayas.",
      ],
      [
        "Lows often come after a skipped meal. If you took your diabetes medicine, eat on time.",
        "El azúcar suele bajar cuando te saltas una comida. Si ya tomaste tu medicina para la diabetes, come a tus horas.",
      ],
      ask(
        [
          "You're going out for the whole day. What goes in your bag?",
          "Vas a salir todo el día. ¿Qué llevas en la bolsa?",
        ],
        2,
        ["Juice or candy", "Jugo o dulces"],
        [
          ["Nothing, I feel fine", "Nada, me siento bien"],
          ["Only water", "Solo agua"],
        ],
        ["Always carry fast sugar.", "Lleva siempre azúcar rápida."],
      ),
      ask(
        [
          "You took your diabetes medicine, and lunch is going to be very late. What do you do?",
          "Ya tomaste tu medicina para la diabetes y la comida se va a tardar mucho. ¿Qué haces?",
        ],
        1,
        ["Eat something now", "Como algo ahora"],
        [
          ["Skip lunch", "Me salto la comida"],
          ["Just wait", "Me espero"],
        ],
        [
          "Waiting too long to eat after your medicine can drop your sugar.",
          "Tardar mucho en comer después de tu medicina puede bajarte el azúcar.",
        ],
      ),
    ),
    part(
      "sugar.call",
      ["Get help fast", "Pedir ayuda rápido"],
      [
        "If sugar doesn't help, have someone take you to the emergency room, or call 911. Don't drive yourself.",
        "Si el azúcar no ayuda, pide que te lleven a urgencias o llama al 911. No manejes tú.",
      ],
      [
        "If someone can't be woken, that's an emergency. Your family should call 911 at once.",
        "Si alguien no despierta, es una emergencia. Tu familia debe llamar al 911 enseguida.",
      ],
      ask(
        [
          "You had sugar twice and you still feel confused. What do you do, and when?",
          "Tomaste azúcar dos veces y sigues confundido. ¿Qué haces, y cuándo?",
        ],
        0,
        ["Call 911 now", "Llamo al 911 ahora"],
        [
          ["Drive myself to the hospital", "Manejo al hospital"],
          ["Lie down for an hour", "Me acuesto una hora"],
        ],
        [
          "If sugar doesn't help, get emergency help. Don't drive.",
          "Si el azúcar no ayuda, pide ayuda de emergencia. No manejes.",
        ],
      ),
      ask(
        [
          "Your family finds you and can't wake you. What should they do, and when?",
          "Tu familia te encuentra y no logra despertarte. ¿Qué deben hacer, y cuándo?",
        ],
        2,
        ["Call 911 right away", "Llamar al 911 de inmediato"],
        [
          ["Let me sleep it off", "Dejarme dormir"],
          ["Wait 15 minutes", "Esperar 15 minutos"],
        ],
        [
          "Someone who can't be woken needs 911 right away.",
          "Si alguien no despierta, hay que llamar al 911 de inmediato.",
        ],
      ),
    ),
  ],
  pneumonia: [
    part(
      "pneumonia.lungs",
      ["Open your lungs", "Abrir los pulmones"],
      [
        "Coughing clears your lungs. Don't take cough medicine unless your doctor says so.",
        "Toser limpia tus pulmones. No tomes medicina para la tos sin permiso de tu médico.",
      ],
      [
        "Help your lungs open: every hour, two or three times, take a couple of deep breaths.",
        "Ayuda a que se abran tus pulmones: cada hora, dos o tres veces, respira hondo un par de veces.",
      ],
      ask(
        [
          "The cough is annoying and there's cough syrup in the cabinet. What do you do?",
          "La tos molesta y hay jarabe en el botiquín. ¿Qué haces?",
        ],
        1,
        ["I don't take it without asking", "No lo tomo sin preguntar"],
        [
          ["Take a spoonful", "Me tomo una cucharada"],
          ["Take it only at night", "Lo tomo solo de noche"],
        ],
        [
          "Coughing clears your lungs. Ask before you take anything for it.",
          "Toser limpia tus pulmones. Pregunta antes de tomar algo para la tos.",
        ],
      ),
      ask(
        [
          "You'll spend the afternoon on the couch. What do you do for your lungs every hour?",
          "Vas a pasar la tarde en el sillón. ¿Qué haces cada hora por tus pulmones?",
        ],
        0,
        ["Take deep breaths", "Respiro hondo"],
        [
          ["Nothing, I just rest", "Nada, solo descanso"],
          ["Hold my cough in", "Me aguanto la tos"],
        ],
        [
          "Deep breaths every hour help open your lungs.",
          "Respirar hondo cada hora ayuda a abrir los pulmones.",
        ],
      ),
    ),
    part(
      "pneumonia.finish",
      ["Finish your prescription", "Terminar tu receta"],
      [
        "Keep taking the medicine you were prescribed until the last day, even if you already feel better.",
        "Sigue tomando la medicina que te recetaron hasta el último día, aunque ya te sientas mejor.",
      ],
      [
        "Feeling better isn't finished. Don't miss any, not even on a trip. Take it with you.",
        "Sentirte mejor no es haber terminado. No te saltes ninguna toma, ni de viaje. Llévala contigo.",
      ],
      ask(
        [
          "It's day four, you feel great, and there are pills left. What do you do?",
          "Es el día cuatro, te sientes muy bien y quedan pastillas. ¿Qué haces?",
        ],
        2,
        ["Keep taking them until they're finished", "Las sigo tomando hasta terminarlas"],
        [
          ["Stop, I'm better", "Las dejo, ya estoy bien"],
          ["Save the rest for next time", "Guardo las demás para otra vez"],
        ],
        [
          "Keep taking the medicine until it's finished, even when you feel better.",
          "Sigue con la medicina hasta terminarla, aunque ya te sientas mejor.",
        ],
      ),
      ask(
        [
          "You're going away for the weekend. What do you do about your pills?",
          "Te vas de viaje el fin de semana. ¿Qué haces con tus pastillas?",
        ],
        0,
        ["Take them with me", "Me las llevo"],
        [
          ["Skip those two days", "Me salto esos dos días"],
          ["Take double when I'm back", "Tomo doble al regresar"],
        ],
        ["Don't miss any. Take them with you.", "No te saltes ninguna. Llévalas contigo."],
      ),
    ),
    part(
      "pneumonia.call",
      ["Get help fast", "Pedir ayuda rápido"],
      [
        "Call your doctor or 911 if breathing gets harder or faster. Also if your fever comes back.",
        "Llama a tu médico o al 911 si te cuesta más respirar o respiras más rápido. También si vuelve la fiebre.",
      ],
      [
        "Breathing should get easier, not harder. If it's harder, you feel confused, or your fingertips are blue, call now.",
        "Respirar debe ser cada vez más fácil. Si cuesta más, te sientes confundido o tienes los dedos azules, llama ahora.",
      ],
      ask(
        [
          "Today it's harder to breathe than yesterday. What do you do, and when?",
          "Hoy te cuesta más respirar que ayer. ¿Qué haces, y cuándo?",
        ],
        1,
        ["Call now", "Llamo ahora"],
        [
          ["Rest and see tomorrow", "Descanso y veo mañana"],
          ["Open a window", "Abro la ventana"],
        ],
        ["Harder breathing means call right away.", "Si cuesta más respirar, llama de inmediato."],
      ),
      ask(
        [
          "Your fingertips look blue. What do you do, and when?",
          "Las puntas de tus dedos se ven azules. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call 911 now", "Llamo al 911 ahora"],
        [
          ["Put on gloves", "Me pongo guantes"],
          ["Wait and warm them", "Espero y las caliento"],
        ],
        [
          "Blue fingertips mean you need help right away.",
          "Las puntas azules indican que necesitas ayuda de inmediato.",
        ],
      ),
    ),
  ],
  stomach: [
    part(
      "stomach.drink",
      ["Keep drinking", "Seguir tomando agua"],
      [
        "Diarrhea takes water out of you. Drink at least one cup every time you go.",
        "La diarrea te saca agua. Toma al menos una taza cada vez que vayas al baño.",
      ],
      [
        "Put back what you lose. Water is best. Coffee, alcohol and fizzy drinks don't count.",
        "Repón lo que pierdes. Lo mejor es el agua. El café, el alcohol y las bebidas con gas no cuentan.",
      ],
      ask(
        [
          "You've just been to the bathroom again. What do you do next?",
          "Acabas de ir al baño otra vez. ¿Qué haces después?",
        ],
        0,
        ["Drink a cup of water", "Me tomo una taza de agua"],
        [
          ["Stop drinking so I don't go", "Dejo de tomar para no ir"],
          ["Lie down and wait", "Me acuesto y espero"],
        ],
        [
          "Drink at least a cup every time, to replace what you lose.",
          "Toma al menos una taza cada vez, para reponer lo que pierdes.",
        ],
      ),
      ask(
        [
          "You're thirsty. There's coffee, soda and water. Which one?",
          "Tienes sed. Hay café, refresco y agua. ¿Cuál?",
        ],
        2,
        ["Water", "Agua"],
        [
          ["Coffee", "Café"],
          ["Soda", "Refresco"],
        ],
        [
          "Water is best. Skip coffee, alcohol and fizzy drinks.",
          "Lo mejor es el agua. Evita café, alcohol y bebidas con gas.",
        ],
      ),
    ),
    part(
      "stomach.eat",
      ["Small, plain food", "Comida sencilla y poca"],
      [
        "Choose plain food: rice, toast, bananas, baked potato, soup. Nothing fried or greasy.",
        "Come sencillo: arroz, pan tostado, plátano, papa al horno, sopa. Nada frito ni grasoso.",
      ],
      [
        "A little at a time is easier on your stomach. Small meals through the day, not three big ones.",
        "De a poquito le cae mejor a tu estómago. Comidas pequeñas durante el día, no tres grandes.",
      ],
      ask(
        ["Your family orders fried chicken. What do you eat?", "Tu familia pide pollo frito. ¿Qué comes tú?"],
        1,
        ["Rice or toast instead", "Mejor arroz o pan tostado"],
        [
          ["The chicken, but just a little", "El pollo, pero poquito"],
          ["The chicken without the skin", "El pollo sin la piel"],
        ],
        [
          "Nothing fried or greasy. Plain food is easier on you.",
          "Nada frito ni grasoso. La comida sencilla cae mejor.",
        ],
      ),
      ask(
        [
          "You're finally hungry. One big dinner, or something else?",
          "Por fin tienes hambre. ¿Una cena grande u otra cosa?",
        ],
        0,
        ["Small meals", "Comidas pequeñas"],
        [
          ["One big dinner", "Una cena grande"],
          ["No food until tomorrow", "Nada hasta mañana"],
        ],
        [
          "Small meals through the day are easier on your stomach.",
          "Las comidas pequeñas durante el día le caen mejor a tu estómago.",
        ],
      ),
    ),
    part(
      "stomach.call",
      CALL,
      [
        "Call the clinic if you see blood, or a fever won't go away. Also if you're not better in 5 days. For a child, 2 days.",
        "Llama a la clínica si ves sangre o la fiebre no se quita. También si no mejoras en 5 días. En un niño, 2 días.",
      ],
      [
        "Blood is a reason to call, not to wait. And for a child the limit is shorter: two days, not five.",
        "La sangre es motivo para llamar, no para esperar. Y para un niño el límite es más corto: dos días, no cinco.",
      ],
      ask(
        [
          "You see blood when you go to the bathroom. What do you do, and when?",
          "Ves sangre al ir al baño. ¿Qué haces, y cuándo?",
        ],
        2,
        ["Call now", "Llamo ahora"],
        [
          ["Wait five days", "Espero cinco días"],
          ["Drink more water and see", "Tomo más agua y veo"],
        ],
        ["Blood in your poop is a reason to call.", "Si hay sangre en tu popó, llama."],
      ),
      ask(
        [
          "Your little boy has had diarrhea for two days and isn't better. What do you do, and when?",
          "Tu hijo pequeño lleva dos días con diarrea y no mejora. ¿Qué haces, y cuándo?",
        ],
        1,
        ["Call today", "Llamo hoy"],
        [
          ["Wait until day five", "Espero al día cinco"],
          ["Give him less to drink", "Le doy menos de tomar"],
        ],
        ["For a child, call if it isn't better in 2 days.", "En un niño, llama si no mejora en 2 días."],
      ),
    ),
  ],
};

/** The three parts a patient goes through. Without a plan, it's the stitches from content.ts. */
export const topicsOf = (plan?: string): Topic[] => CARE[plan ?? ""] ?? TOPICS;
export const CARE_TOPICS: Topic[] = Object.values(CARE).flat();
export const topicById = (id: string) => [...TOPICS, ...CARE_TOPICS].find((t) => t.id === id);
