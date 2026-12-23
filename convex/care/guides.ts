/**
 * Twelve reasons people go home, and what each one asks of them.
 *
 * Every line is in our own words from the page named in `source`, read on
 * December 22, 2026. A line with `src` comes from that other page. Nothing here
 * is written by a model at runtime, and no line gives a medicine's name or dose.
 * The owner read and approved them that day. On December 23 the wording was made simpler; those changes wait for
 * the owner in docs/NOCHE.md. No clinician has reviewed them yet, and the page says so.
 *
 * `k` holds the starts of the words people use to ask about a line, in both
 * languages and without accents. One that ends in a dot is a whole word. The quiz answers live in checks.ts, so they
 * never reach the browser.
 */
import type { Lang } from "../content";

export type Text = Record<Lang, string>;
/** What the person does, avoids, calls the clinic about, or gets help for at once. */
export type Kind = "do" | "dont" | "call" | "now";
export type Line = { kind: Kind; text: Text; k: string; src?: string };
/** Things about a person that change their care. */
export type Flag = "diabetes" | "thinner" | "alone";
export type Guide = {
  id: string;
  /** Where the pin sits on the doll, in percent. */
  spot: [number, number];
  name: Text;
  source: { url: string; reviewed: string };
  /** How people say it. Starts of words; a "+" joins words that must appear together. */
  find: string;
  lines: Line[];
  /** From day N on. Day 0 is the day they went home. */
  days: { from: number; when: Text; text: Text }[];
  flags: Partial<Record<Flag, Text>>;
};

const PAGE = "https://medlineplus.gov/ency/patientinstructions/";
const x = (en: string, es: string): Text => ({ en, es });
const line =
  (kind: Kind) =>
  (en: string, es: string, k: string, src?: string): Line => ({
    kind,
    text: { en, es },
    k,
    ...(src && { src }),
  });
const yes = line("do");
const no = line("dont");
const call = line("call");
const now = line("now");
const day = (from: number, when: Text, en: string, es: string) => ({ from, when, text: { en, es } });

const TONIGHT = x("Today", "Hoy");
const from = (n: number) => x(`From day ${n}`, `Desde el día ${n}`);
const week = (n: number) => x(`From week ${n}`, `Desde la semana ${n}`);
const EVERY = x("Every day", "Todos los días");

/** Where the lines for a person's own situation come from. */
export const FLAG_SOURCE: Record<Flag, string> = {
  diabetes: `${PAGE}000741.htm`,
  thinner: `${PAGE}000292.htm`,
  alone: `${PAGE}000126.htm`,
};
const slowWound = x(
  "With diabetes, a wound can take longer to heal. Look at it every day. Tell the clinic if it isn't closing.",
  "Con diabetes, una herida puede tardar más en sanar. Mírala todos los días. Avisa a la clínica si no se va cerrando.",
);
const bleeds = x(
  "Your blood thinner makes you bleed more easily. Call if you bleed or bruise a lot.",
  "Con tu anticoagulante sangras más fácil. Llama si sangras mucho o te salen muchos moretones.",
);
const hitHead = x(
  "You take a blood thinner. Call your doctor about any bad fall or knock to the head.",
  "Tomas anticoagulante. Llama a tu médico por cualquier caída fuerte o golpe en la cabeza.",
);

export const GUIDES: Guide[] = [
  {
    id: "stitches",
    spot: [13, 54],
    name: x("A cut with stitches", "Una cortada con puntos"),
    source: { url: `${PAGE}000498.htm`, reviewed: "2026-01-01" },
    find: "stitch sutur staple grapa puntada puntos cut cutt corte cortad cortada cortaron cortar cortada gash lacerat knife cuchillo navaja vidrio glass herida wound",
    lines: [
      yes(
        "Keep the wound clean and dry for the first 24 to 48 hours.",
        "Mantén la herida limpia y seca las primeras 24 a 48 horas.",
        "wet water shower bath dry clean wash agua duch ban moj sec limpi lav",
      ),
      yes(
        "After that, wash around the stitches once or twice a day with cool water and soap.",
        "Después, lava alrededor de los puntos una o dos veces al día con agua fresca y jabón.",
        "wash soap clean shower lav jabon limpi duch",
      ),
      yes(
        "Pat it dry gently with a clean towel.",
        "Sécala con toques suaves y una toalla limpia.",
        "dry towel wet sec toall moj",
      ),
      yes(
        "Wash your hands before you touch the wound.",
        "Lávate las manos antes de tocar la herida.",
        "touch hand toc mano",
      ),
      yes(
        "Keep activity low so the wound doesn't open again.",
        "Muévete poco para que la herida no se vuelva a abrir.",
        "exercis gym sport activ work run lift ejerc gimnas deport trabaj corr carg",
      ),
      no("Don't rub the stitches.", "No frotes los puntos.", "rub scrub scratch frot tall rasc"),
      call(
        "Call right away if it gets red, hurts or leaks yellow pus. It could be an infection.",
        "Llama de inmediato si se pone roja, duele o le sale pus amarillo. Puede ser una infección.",
        "red pus. infect pain hurt yellow roj infecc duel dolor amarill",
      ),
      call(
        "Call right away for a fever of 100°F (37.7°C) or higher.",
        "Llama de inmediato si tienes fiebre de 100 °F (37.7 °C) o más.",
        "fever temperat hot fiebre calentur",
      ),
      call(
        "Call right away if the wound splits open or the stitches come out too soon.",
        "Llama de inmediato si la herida se abre o los puntos se salen antes de tiempo.",
        "open split fell abr abier sali solt cay",
      ),
      call(
        "Call right away if it still bleeds after you press on it for 10 minutes. Call too if you feel new numbness or tingling.",
        "Llama de inmediato si sigue sangrando después de apretarla 10 minutos. Llama también si algo se te duerme o te hormiguea y antes no.",
        "bleed blood numb tingl sangr adorm dorm hormig",
      ),
    ],
    days: [
      day(0, TONIGHT, "Clean and dry. No water on it.", "Limpia y seca. Que no le caiga agua."),
      day(
        2,
        from(2),
        "Wash around it once or twice a day. Pat dry.",
        "Lava alrededor una o dos veces al día. Seca con toques.",
      ),
      day(
        5,
        from(5),
        "Do you know when the stitches come out? If not, call and ask.",
        "¿Sabes cuándo te quitan los puntos? Si no, llama y pregunta.",
      ),
    ],
    flags: { diabetes: slowWound, thinner: bleeds },
  },
  {
    id: "burn",
    spot: [28, 43],
    name: x("A minor burn", "Una quemadura leve"),
    source: { url: `${PAGE}000662.htm`, reviewed: "2026-07-15" },
    find: "burn scald quem quemad ampoll blister",
    lines: [
      yes(
        "Clean the burn gently with soap and water.",
        "Limpia la quemadura con cuidado, con agua y jabón.",
        "wash clean soap water shower lav limpi jabon agua duch ban",
      ),
      yes(
        "If it needs cover, use sterile non-stick gauze, loosely held. Change it once a day.",
        "Si hay que cubrirla, usa gasa estéril que no se pegue, sin apretar. Cámbiala una vez al día.",
        "cover bandage gauze dress wrap cubr tap vend gasa curita",
      ),
      yes(
        "A thin layer of plain petroleum jelly or aloe is enough.",
        "Basta una capa delgada de vaselina simple o sábila.",
        "aloe jelly vaselin sabila unt",
      ),
      yes(
        "Give it time. A minor burn can take up to 3 weeks to heal, and it may itch.",
        "Dale tiempo. Una quemadura leve puede tardar hasta 3 semanas en sanar, y puede dar comezón.",
        "long heal itch when week tard sana sanar comez pic cuand semana",
      ),
      no(
        "Don't break the blisters. An open blister can get infected.",
        "No revientes las ampollas. Una ampolla abierta se puede infectar.",
        "blister pop break ampoll revent romp",
      ),
      no("Don't scratch it.", "No te rasques.", "scratch itch rasc comez pic"),
      no(
        "No ice. Extreme cold can hurt the skin more.",
        "Nada de hielo. El frío extremo puede lastimar más la piel.",
        "ice cold freez hielo frio congel",
      ),
      no(
        "No butter, oil, egg white, cream or lotion.",
        "Nada de mantequilla, aceite, clara de huevo, crema ni loción.",
        "butter oil egg cream lotion toothpaste mantequill aceit huevo crema locion pasta",
      ),
      call(
        "Call if it hurts more, gets redder, swells or leaks pus. Call too for a fever, or a red line coming from the burn.",
        "Llama si duele más, está más roja, se hincha o le sale pus. Llama también si hay fiebre o una línea roja que sale de la quemadura.",
        "pain red swell pus. fever streak line infect dolor duel roj hinch fiebre linea infecc",
      ),
      call(
        "Call if your last tetanus shot was more than 5 years ago.",
        "Llama si tu última vacuna del tétanos fue hace más de 5 años.",
        "tetan shot vaccin vacun",
      ),
      now(
        "Get care right away if the burn is bigger than 2 inches (5 cm). Also if it is on the face, hand, foot, groin, bottom or a joint, like the knee. Also if it came from fire, electricity or chemicals.",
        "Busca atención de inmediato si mide más de 5 cm. También si está en la cara, mano, pie, ingle, nalgas o una articulación, como la rodilla. También si fue por fuego, electricidad o químicos.",
        "big large face hand foot chemic electric grande cara. mano pie. pies. quimic",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Wash it gently and leave any blister whole.",
        "Lávala con cuidado y deja enteras las ampollas.",
      ),
      day(
        1,
        EVERY,
        "Change the gauze once a day and look for signs of infection.",
        "Cambia la gasa una vez al día y busca señales de infección.",
      ),
      day(
        21,
        week(3),
        "It should have healed by now. If it hasn't, tell the clinic.",
        "Ya debería haber sanado. Si no, avisa a la clínica.",
      ),
    ],
    flags: { diabetes: slowWound },
  },
  {
    id: "head",
    spot: [50, 16.5],
    name: x("A knock to the head", "Un golpe en la cabeza"),
    source: { url: `${PAGE}000126.htm`, reviewed: "2026-05-04" },
    find: "concuss conmoc head+hit head+hurt head+bang head+bump head+knock head+injur hit+head cabeza+golp cabeza+peg cabeza+lastim golp+cabeza",
    lines: [
      yes(
        "Have an adult stay with you for the first 12 to 24 hours.",
        "Que un adulto se quede contigo las primeras 12 a 24 horas.",
        "alone stay someone adult night solo sola qued alguien adulto noche acompan",
      ),
      yes(
        "Sleeping is fine. Ask your doctor if someone should wake you every 2 or 3 hours the first night.",
        "Puedes dormir. Pregunta si alguien debe despertarte cada 2 o 3 horas la primera noche.",
        "sleep wake nap dorm despert siesta",
      ),
      yes(
        "Light activity at home is okay. You don't have to stay in bed.",
        "Puedes hacer actividad ligera en casa. No tienes que quedarte en cama.",
        "bed walk rest activ work cama camin descans trabaj",
      ),
      no(
        "No sports or heavy work while you have symptoms. Do nothing where you could hit your head again.",
        "Mientras tengas síntomas, nada de deportes ni trabajo pesado. No hagas nada donde te puedas pegar otra vez.",
        "sport soccer footbal gym exercis bike run play deport futbol gimnas ejerc bici corr jug",
      ),
      no(
        "No alcohol or drugs until you are fully well.",
        "Nada de alcohol ni drogas hasta que estés bien del todo.",
        "alcohol beer drink wine cervez tom beb vino trag drog",
      ),
      no(
        "Don't drive until your doctor says you can.",
        "No manejes hasta que tu médico te lo permita.",
        "driv car. cars. manej conduc carro coche",
      ),
      now(
        "Get help now if you vomit more than 3 times, or your headache keeps getting worse. Also for a seizure, or fluid or blood from the nose or ears.",
        "Busca ayuda ya si vomitas más de 3 veces o el dolor de cabeza empeora. También si hay convulsiones, o sale líquido o sangre de la nariz o los oídos.",
        "vomit throw headach seizur ear. ears. nose blood devuel dolor convuls oido nariz sangr",
      ),
      now(
        "Get help now if you are hard to wake, sleepier than before or confused. Also if it's hard to walk, talk or see.",
        "Busca ayuda ya si cuesta despertarte, tienes más sueño que antes o estás confundido. También si te cuesta caminar, hablar o ver.",
        "sleepy wake confus walk talk speech vision double sueno despert confund camin habl doble",
      ),
      call(
        "Call if you aren't getting better after 2 or 3 weeks.",
        "Llama si no mejoras después de 2 o 3 semanas.",
        "long week better cuand tard semana mejor",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Someone stays with you for the first 12 to 24 hours.",
        "Alguien se queda contigo las primeras 12 a 24 horas.",
      ),
      day(
        1,
        from(1),
        "Light activity at home. No sports, alcohol or driving yet.",
        "Actividad ligera en casa. Todavía nada de deportes, alcohol ni manejar.",
      ),
      day(
        14,
        week(2),
        "Still have symptoms and no improvement? Talk to your doctor.",
        "¿Sigues con síntomas y sin mejorar? Habla con tu médico.",
      ),
    ],
    flags: {
      thinner: hitHead,
      alone: x(
        "You live alone, so arrange now who stays with you for the first 12 to 24 hours. Tell your nurse if there's nobody.",
        "Vives solo, así que decide ya quién se queda contigo las primeras 12 a 24 horas. Si no hay nadie, dile a tu enfermera.",
      ),
    },
  },
  {
    id: "cast",
    spot: [73, 43.5],
    name: x("A broken bone in a cast", "Un hueso roto con yeso"),
    source: { url: `${PAGE}000522.htm`, reviewed: "2026-06-27" },
    find: "cast yeso escayol ferula splint fractur broke broken bone hueso romp rompi roto quebr",
    lines: [
      yes(
        "Rest the arm or leg on pillows or a chair, higher than your heart.",
        "Descansa el brazo o la pierna más arriba del corazón, sobre almohadas o una silla.",
        "raise pillow swell up rest elev almohad hinch arriba levant descans subir",
      ),
      yes(
        "Cover the cast with a special sleeve to shower.",
        "Para ducharte, cubre el yeso con una funda especial.",
        "shower wash cover duch ban regad cubr funda",
      ),
      yes(
        "If the cast gets wet, dry it with a hair dryer on cool. Then call whoever put it on.",
        "Si el yeso se moja, sécalo con una secadora en aire frío. Después llama a quien te lo puso.",
        "wet water rain dry moj agua lluvia sec",
      ),
      yes(
        "An ice pack can ease the pain in the first days.",
        "Una bolsa de hielo puede aliviar el dolor los primeros días.",
        "ice pain hurt hielo dolor duel",
      ),
      no(
        "Don't put anything inside the cast, and don't scratch under it. No powder or lotion.",
        "No metas nada en el yeso ni te rasques por debajo. Nada de talco ni loción.",
        "itch scratch inside powder stick comez pic rasc met talco palo gancho",
      ),
      no(
        "No rings on that hand or foot until your doctor says so.",
        "Nada de anillos en esa mano o pie hasta que tu médico lo permita.",
        "ring jewel anill joya",
      ),
      no(
        "No baths, hot tubs, swimming, sports or driving until you're told it's okay.",
        "Nada de tina, jacuzzi, nadar, deportes ni manejar hasta que te digan que sí.",
        "bath tub swim pool sport driv tina nad alberc piscin deport manej conduc",
      ),
      call(
        "Call if the cast feels too tight or too loose, cracks, gets soft or smells bad. Call too if you have a fever.",
        "Llama si el yeso aprieta o queda flojo, se rompe, se ablanda o huele mal. Llama también si tienes fiebre.",
        "tight loose crack soft smell fever apriet flojo romp bland huel fiebre",
      ),
      now(
        "Go to the emergency room if the arm or leg is numb or tingles, or the pain won't go away. Also if your fingers or toes look pale or blue, or are hard to move.",
        "Ve a urgencias si el brazo o la pierna se te duerme o te hormiguea, o si el dolor no se quita. También si los dedos están pálidos o azules, o cuesta moverlos.",
        "numb tingl blue pale finger toe move pain dorm adorm hormig azul palid dedo mover muev dolor",
      ),
      now(
        "Get care right away for chest pain, shortness of breath, or a sudden cough.",
        "Busca atención de inmediato por dolor de pecho, falta de aire o una tos repentina.",
        "chest breath cough pecho aire respir tos. toser",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Raise it above your heart. Take rings off.",
        "Súbelo más arriba del corazón. Quítate los anillos.",
      ),
      day(
        1,
        EVERY,
        "Keep it dry. Check the color and feeling of your fingers or toes.",
        "Mantenlo seco. Revisa el color y la sensación de los dedos.",
      ),
      day(
        5,
        from(5),
        "Your next visit is usually between day 5 and week 2. Do you have a date?",
        "Tu próxima cita suele ser entre el día 5 y la semana 2. ¿Ya tienes fecha?",
      ),
      day(
        56,
        week(8),
        "Many bones take 8 to 12 weeks to heal.",
        "Muchos huesos tardan de 8 a 12 semanas en sanar.",
      ),
    ],
    flags: {},
  },
  {
    id: "ankle",
    spot: [30, 88],
    name: x("A sprained ankle", "Un esguince de tobillo"),
    source: { url: `${PAGE}000574.htm`, reviewed: "2024-10-07" },
    find: "sprain ankle twist esguin tobill torc",
    lines: [
      yes(
        "Rest, and keep your weight off the foot.",
        "Descansa y no apoyes el pie.",
        "walk stand rest weight camin apoy pis descans parar",
      ),
      yes(
        "Raise your foot on a pillow, at the level of your heart or higher.",
        "Sube el pie en una almohada, a la altura del corazón o más arriba.",
        "raise pillow swell up elev almohad hinch arriba levant subir",
      ),
      yes(
        "Ice for 20 minutes with a towel in between. Every hour you're awake on the first day, then 3 to 4 times a day.",
        "Hielo 20 minutos con una toalla de por medio. El primer día, cada hora mientras estés despierto; después, 3 o 4 veces al día.",
        "ice cold long hielo frio cuant",
      ),
      yes(
        "After about 48 hours, start to put weight on it, little by little. If it hurts, stop and rest.",
        "Después de unas 48 horas, empieza a apoyarlo poco a poco. Si duele, para y descansa.",
        "walk when run work sport exercis camin cuand corr trabaj deport ejerc",
      ),
      no(
        "Never put ice straight on your skin. Wait at least 30 minutes between rounds.",
        "Nunca pongas el hielo directo en la piel. Espera al menos 30 minutos entre una vez y otra.",
        "ice skin long hielo piel cuant",
      ),
      call(
        "Call if you can't walk, or if it doesn't feel better after 5 to 7 days.",
        "Llama si no puedes caminar, o si no mejora después de 5 a 7 días.",
        "walk better week camin mejor semana",
      ),
      call(
        "Call if the ankle is numb, tingles or feels cold. Call too if it changes color more and more, or keeps giving way.",
        "Llama si el tobillo se te duerme, hormiguea o está frío. Llama también si cambia cada vez más de color, o si se te dobla seguido.",
        "numb tingl cold color blue bruis weak dorm adorm hormig frio azul morad moret dobl",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Ice 20 minutes every hour you're awake. Foot up.",
        "Hielo 20 minutos cada hora que estés despierto. Pie en alto.",
      ),
      day(
        1,
        from(1),
        "Ice 3 or 4 times a day. Keep resting it.",
        "Hielo 3 o 4 veces al día. Sigue descansándolo.",
      ),
      day(
        2,
        from(2),
        "Begin to put weight on it, only as much as is comfortable.",
        "Empieza a apoyarlo, solo lo que aguantes sin dolor.",
      ),
      day(5, from(5), "No better yet? Call the clinic.", "¿Todavía no mejora? Llama a la clínica."),
    ],
    flags: { thinner: bleeds },
  },
  {
    id: "surgery",
    spot: [39.5, 57],
    name: x("Gallbladder surgery", "Cirugía de vesícula"),
    source: { url: `${PAGE}000117.htm`, reviewed: "2026-07-06" },
    find: "gallblad vesicul cholecyst colecist laparosc surger operat cirug operac operar operaron",
    lines: [
      yes(
        "If your skin was closed with stitches, staples or glue, you may shower the day after surgery.",
        "Si te cerraron con puntos, grapas o pegamento, puedes ducharte al día siguiente de la cirugía.",
        "shower wash wet water duch ban regad agua moj lav",
      ),
      yes(
        "Walk, and use the stairs, from the first week.",
        "Camina y usa las escaleras desde la primera semana.",
        "walk bed rest stair move camin cama descans escaler mover muev",
      ),
      yes(
        "Drink 8 to 10 glasses of water a day and eat plenty of fiber.",
        "Toma de 8 a 10 vasos de agua al día y come mucha fibra.",
        "eat drink food diet constipat comer comida tom beb dieta estren",
      ),
      yes(
        "Your shoulder or belly may hurt from the gas used in surgery. That is common, and gets better within a week.",
        "Te puede doler el hombro o la barriga por el gas de la cirugía. Es común y mejora en una semana.",
        "shoulder gas belly hombro barrig panza",
      ),
      no(
        "No bathtub, hot tub or swimming until your surgeon says so.",
        "Nada de tina, jacuzzi ni nadar hasta que tu cirujano lo permita.",
        "bath tub swim pool beach tina nad alberc piscin playa",
      ),
      no(
        "Don't lift anything heavy for at least a couple of weeks.",
        "No cargues nada pesado durante al menos un par de semanas.",
        "lift heavy carry gym exercis carg pesad levant gimnas ejerc",
      ),
      no(
        "You may want to skip greasy or spicy food for a while.",
        "Te conviene evitar por un tiempo la comida grasosa o picante.",
        "greas fri spic fat food gras frit pic comida chile taco",
      ),
      call(
        "Call if your temperature is above 101°F (38.3°C). Call too if a wound bleeds, feels warm, or leaks thick yellow or green fluid.",
        "Llama si tienes más de 101 °F (38.3 °C). Llama también si la herida sangra, está caliente o le sale líquido espeso amarillo o verde.",
        "fever temperat bleed red warm pus. wound fiebre calentur sangr roj calient herid",
      ),
      call(
        "Call if your skin or eyes turn yellow, your poop turns gray, or you can't eat or drink.",
        "Llama si la piel o los ojos se ponen amarillos, si tu popó es gris, o si no puedes comer ni beber.",
        "yellow eye stool gray poop vomit amarill ojo hece popo gris",
      ),
      now(
        "Get help now if it is hard to breathe.",
        "Busca ayuda ya si te cuesta respirar.",
        "breath air respir aire",
      ),
    ],
    days: [
      day(0, TONIGHT, "Walk a little. Drink water.", "Camina un poco. Toma agua."),
      day(
        1,
        from(1),
        "You may shower. Still no tub or pool.",
        "Ya puedes ducharte. Todavía nada de tina ni alberca.",
      ),
      day(
        7,
        week(1),
        "See your doctor 1 to 2 weeks after surgery. Still nothing heavy.",
        "Ve a tu revisión de 1 a 2 semanas después de la cirugía. Todavía nada pesado.",
      ),
      day(
        42,
        week(6),
        "Most people have recovered by about now.",
        "Más o menos ahora la mayoría ya se recuperó.",
      ),
    ],
    flags: { diabetes: slowWound, thinner: bleeds },
  },
  {
    id: "csection",
    spot: [50, 67],
    name: x("A C-section", "Una cesárea"),
    source: { url: `${PAGE}000624.htm`, reviewed: "2024-11-08" },
    find: "csection c-section section+c caesar cesar cesarea parto birth baby+had bebe+tuve deliver",
    lines: [
      yes(
        "Let mild soap and water run over the cut. Pat it dry with a clean towel.",
        "Deja correr agua con jabón suave sobre la herida. Sécala con toques y una toalla limpia.",
        "shower wash clean dry wet water duch ban regad lav limpi sec agua moj",
      ),
      yes(
        "Take short walks. They help you heal and help prevent blood clots.",
        "Da caminatas cortas. Ayudan a sanar y a prevenir coágulos.",
        "walk bed rest clot exercis camin cama descans coagul ejerc",
      ),
      yes(
        "Ask for help with the house and the baby.",
        "Pide ayuda con la casa y el bebé.",
        "help alone hous ayud sola casa bebe",
      ),
      yes(
        "Bleeding that fades from red to pink to yellow can last up to 6 weeks.",
        "El sangrado pasa de rojo a rosa y luego amarillo, y puede durar hasta 6 semanas.",
        "bleed blood period sangr regla",
      ),
      no(
        "Don't lift anything heavier than your baby for 6 to 8 weeks.",
        "No cargues nada más pesado que tu bebé durante 6 a 8 semanas.",
        "lift heavy carry pick kid carg pesad levant nino hij",
      ),
      no(
        "No bathtub and no swimming until your doctor says so. It's usually 3 weeks.",
        "Nada de tina ni de nadar hasta que tu médico te diga. Suele ser a las 3 semanas.",
        "bath tub swim pool soak tina nad alberc piscin remoj",
      ),
      no(
        "Don't drive for at least 2 weeks.",
        "No manejes durante al menos 2 semanas.",
        "driv car. cars. manej conduc carro",
      ),
      call(
        "Call if the cut is red, warm, leaking or open. Call too if you have a fever above 100°F (37.8°C) that doesn't go away.",
        "Llama si la herida está roja, caliente, le sale líquido o se abre. Llama también si tienes fiebre de más de 100 °F (37.8 °C) que no se quita.",
        "red warm pus. open fever cut infect roj calient abr fiebre herid infecc",
      ),
      call(
        "Call right away if the bleeding is still very heavy after 4 days, or you pass big clots.",
        "Llama de inmediato si después de 4 días sigues sangrando mucho, o si te salen coágulos grandes.",
        "bleed blood clot heavy period pad sangr coagul regla toalla",
      ),
      call(
        "Call if one leg is swollen, red and warmer than the other, or your calf hurts.",
        "Llama si una pierna está hinchada, roja y más caliente que la otra, o si te duele la pantorrilla.",
        "leg calf swell pierna pantorr hinch",
      ),
      call(
        "Call if you feel very sad, or have trouble caring for yourself or your baby. It happens, and there is help.",
        "Llama si te sientes muy triste o te cuesta cuidarte o cuidar a tu bebé. Pasa, y hay ayuda.",
        "sad cry depress trist llor deprim",
      ),
      now(
        "Call right away if you have a headache that won't go away. Also if you see flashing lights, your sight is blurry, or your face or hands swell.",
        "Llama de inmediato si te duele la cabeza y no se quita. También si ves luces o borroso, o se te hinchan la cara o las manos.",
        "headach vision light blur face hand swell cabeza vista luces borros cara. mano hinch",
      ),
    ],
    days: [
      day(0, TONIGHT, "Rest, and let someone help you.", "Descansa y deja que alguien te ayude."),
      day(
        1,
        EVERY,
        "Short walks. Change the bandage once a day if you have one.",
        "Caminatas cortas. Cambia el vendaje una vez al día si lo tienes.",
      ),
      day(
        14,
        week(2),
        "You may be able to drive again. Not while a strong pain medicine makes you drowsy.",
        "Quizá ya puedas manejar. No si tomas un medicamento fuerte para el dolor.",
      ),
      day(
        28,
        week(4),
        "Your checkup is between week 4 and week 6.",
        "Tu revisión es entre la semana 4 y la 6.",
      ),
    ],
    flags: {
      diabetes: slowWound,
      thinner: bleeds,
      alone: {
        en: "You'll need help with yourself and the baby. Tell your nurse if there's nobody at home.",
        es: "Vas a necesitar ayuda para cuidarte y cuidar al bebé. Dile a tu enfermera si no hay nadie en casa.",
      },
    },
  },
  {
    id: "heart",
    spot: [60.5, 41],
    name: x("Heart failure", "Insuficiencia cardíaca"),
    source: { url: `${PAGE}000114.htm`, reviewed: "2024-07-14" },
    find: "heart+fail heart+weak corazon insuficien cardiac",
    lines: [
      yes(
        "Weigh yourself every morning, before you eat and after you use the bathroom. Write it down.",
        "Pésate todas las mañanas, antes de comer y después de ir al baño. Anótalo.",
        "weigh scale morning peso pesar bascul mañan manan",
      ),
      yes(
        "Take your medicines the way you were told. Never just stop one.",
        "Toma tus medicinas como te dijeron. Nunca dejes una por tu cuenta.",
        "forget skip stop olvid dej salt",
      ),
      yes(
        "Ask how much you may drink each day. You may have a limit.",
        "Pregunta cuánto líquido puedes tomar al día. Quizá tengas un límite.",
        "drink water thirst fluid tom beb agua sed liquid",
      ),
      no(
        "Less salt. It keeps fluid in your body, and it hides in food that doesn't taste salty.",
        "Menos sal. Retiene líquido en tu cuerpo, y hay sal en comida que no sabe salada.",
        "salt soup eat food canned sal. salad sopa comer comida lata",
      ),
      no(
        "No alcohol, and no smoking in your home.",
        "Nada de alcohol, y que nadie fume en tu casa.",
        "alcohol beer wine smok cigar cervez vino fum tabac",
      ),
      no("Don't lift heavy things.", "No cargues cosas pesadas.", "lift heavy exercis carg pesad ejerc"),
      call(
        "Call if you gain more than 2 pounds (1 kg) in a day, or 5 pounds (2 kg) in a week.",
        "Llama si subes más de 1 kg (2 libras) en un día, o 2 kg (5 libras) en una semana.",
        "weigh gain pound kilo peso pesar sube subi libra",
      ),
      call(
        "Call if your feet, ankles or legs swell. Call too if you are dizzy or very tired.",
        "Llama si se te hinchan los pies, los tobillos o las piernas. Llama también si te mareas o te cansas mucho.",
        "swell feet ankle leg dizz tired shoe hinch pie. pies. tobill piern mare cans zapat",
      ),
      now(
        "Get help now for pain or pressure in your chest, or trouble breathing.",
        "Busca ayuda ya si tienes dolor o presión en el pecho, o si te cuesta respirar.",
        "chest pressur breath air pecho presion respir aire",
      ),
      call(
        "Call if you need more pillows to breathe at night, or wake up short of breath.",
        "Llama si necesitas más almohadas para respirar de noche, o si te despierta la falta de aire.",
        "pillow night sleep lie almohad noche dorm acost",
      ),
    ],
    days: [
      day(0, TONIGHT, "Get a scale and something to write on.", "Consigue una báscula y dónde anotar."),
      day(
        1,
        EVERY,
        "Weigh yourself first thing. Write the number down.",
        "Pésate al levantarte. Anota el número.",
      ),
      day(
        7,
        week(1),
        "Up more than 5 pounds (2 kg) this week? Call.",
        "¿Subiste más de 2 kg (5 libras) esta semana? Llama.",
      ),
    ],
    flags: { thinner: bleeds },
  },
  {
    id: "asthma",
    spot: [39.5, 41],
    name: x("A child's asthma", "Asma en un niño"),
    source: { url: `${PAGE}000001.htm`, reviewed: "2026-05-03" },
    find: "asthma asma wheez inhal silb",
    lines: [
      yes(
        "Learn what sets it off: pets, dust, mold, smoke, strong smells, grass, cold air.",
        "Aprende qué se la provoca: mascotas, polvo, moho, humo, olores fuertes, pasto, aire frío.",
        "trigger pet dog cat dust mold smell cold mascot perro gato polvo moho olor frio provoc",
      ),
      yes(
        "Warm up slowly before running or playing hard.",
        "Que caliente poco a poco antes de correr o jugar fuerte.",
        "sport run play exercis soccer deport corr jug ejerc futbol",
      ),
      yes(
        "Know which medicine is for every day and which is for quick relief.",
        "Ten claro cuál medicina es de todos los días y cuál es de alivio rápido.",
        "which daily cual. diari",
      ),
      yes(
        "Give the school a copy of the asthma action plan.",
        "Da a la escuela una copia del plan de acción para el asma.",
        "school teach plan escuel maestr",
      ),
      no(
        "Nobody smokes in the house. Smokers go outside in a coat, and the coat stays away from the child.",
        "Nadie fuma en la casa. Quien fume sale con abrigo, y el abrigo se queda lejos del niño.",
        "smok cigar vap coat fum tabac abrig",
      ),
      call(
        "Call if your child doesn't want to eat, is cranky or has trouble sleeping.",
        "Llama si tu hijo no quiere comer, está de mal humor o le cuesta dormir.",
        "eat sleep irrit appetit comer comida dorm apetit",
      ),
      now(
        "Get help now if breathing is hard or fast, or the chest pulls in with each breath. Also if they grunt or hunch over.",
        "Busca ayuda ya si le cuesta respirar, respira rápido o se le hunde el pecho. También si gruñe o se encorva para respirar.",
        "breath chest rib fast grunt respir pecho costill rapid hund",
      ),
      now(
        "Get help now if lips, nails or skin look blue or gray. Also if the child is limp or extremely tired.",
        "Busca ayuda ya si los labios, las uñas o la piel se ven azules o grises. También si está sin fuerza, como de trapo, o agotado.",
        "blue lip nail gray limp tired azul labio gris flac cans",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Keep the doctor's number where you can see it.",
        "Ten a la vista el teléfono de su médico.",
      ),
      day(
        1,
        from(1),
        "Wheezing and cough can last up to 5 days.",
        "El silbido y la tos pueden durar hasta 5 días.",
      ),
      day(
        7,
        week(1),
        "Your child should be sleeping and eating like before.",
        "Tu hijo ya debería dormir y comer como antes.",
      ),
    ],
    flags: {},
  },
  {
    id: "sugar",
    spot: [88, 54],
    name: x("Low blood sugar", "Azúcar baja en la sangre"),
    source: { url: `${PAGE}000085.htm`, reviewed: "2026-01-25" },
    find: "sugar azucar hypoglyc hipoglu diabet insulin glucos",
    lines: [
      yes(
        "If you shake, sweat or feel weak, check your sugar. Below 70, treat it right away.",
        "Si tiemblas, sudas o te sientes débil, mídete el azúcar. Si está abajo de 70, trátala de inmediato.",
        "shak sweat weak dizz symptom check tiembl sud debil mare sintom medir mido",
      ),
      yes(
        "Have about 15 grams of fast sugar: half a cup of juice or regular soda, or a spoonful of sugar or honey.",
        "Toma unos 15 gramos de azúcar rápida: media taza de jugo o refresco normal, o una cucharada de azúcar o miel.",
        "eat drink juice candy soda honey comer comida tom jugo dulce refresc miel",
      ),
      yes(
        "Wait 15 minutes and check again. Still below 70? Have another 15 grams.",
        "Espera 15 minutos y mídete otra vez. ¿Sigue abajo de 70? Toma otros 15 gramos.",
        "wait again still minut esper otra sigue",
      ),
      yes(
        "Always carry fast sugar with you. Wear a medical alert bracelet.",
        "Lleva siempre contigo azúcar rápida. Usa una pulsera de alerta médica.",
        "carry bag travel exercis bracelet llev bols viaj ejerc pulser",
      ),
      no(
        "Don't skip meals after your diabetes medicine.",
        "No te saltes comidas después de tu medicina para la diabetes.",
        "skip meal fast late salt ayun tarde comida",
      ),
      no(
        "Don't drive while your sugar is low.",
        "No manejes con el azúcar baja.",
        "driv car. cars. manej conduc carro",
      ),
      no("Don't drink alcohol without food.", "No tomes alcohol sin comer.", "alcohol beer wine cervez vino"),
      now(
        "If sugar doesn't help, have someone take you to the emergency room or call 911.",
        "Si el azúcar no ayuda, pide que te lleven a urgencias o llama al 911.",
        "help better emerg ayud mejor urgenc",
      ),
      now(
        "If someone can't be woken or isn't alert, call 911. It's an emergency.",
        "Si alguien no despierta o no responde bien, llama al 911. Es una emergencia.",
        "wake faint pass unconsc despert desmay respond",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Put fast sugar by your bed and in your bag.",
        "Pon azúcar rápida junto a tu cama y en tu bolsa.",
      ),
      day(
        1,
        EVERY,
        "Eat on time. Check your sugar when your doctor told you to.",
        "Come a tus horas. Mídete cuando te indicó tu médico.",
      ),
      day(
        7,
        week(1),
        "Low more than once? Tell your doctor before you change anything.",
        "¿Se te bajó más de una vez? Díselo a tu médico antes de cambiar nada.",
      ),
    ],
    flags: {},
  },
  {
    id: "pneumonia",
    spot: [50, 49],
    name: x("Pneumonia", "Neumonía"),
    source: { url: `${PAGE}000017.htm`, reviewed: "2026-03-01" },
    find: "pneumon neumon pulmon lung+infect",
    lines: [
      yes(
        "Take a couple of deep breaths, 2 to 3 times every hour. They open your lungs.",
        "Respira hondo un par de veces, 2 o 3 veces cada hora. Eso abre los pulmones.",
        "breath lung exercis respir pulmon ejerc hond",
      ),
      yes(
        "Drink at least 6 to 10 cups a day, if your doctor says it's okay.",
        "Toma al menos de 6 a 10 tazas de líquido al día, si tu médico lo permite.",
        "drink water juice tea. tom beb agua jugo liquid",
      ),
      yes(
        "Keep taking the medicine you were prescribed until it's finished, even when you feel better.",
        "Sigue tomando la medicina que te recetaron hasta terminarla, aunque ya te sientas mejor.",
        "finish stop better prescri termin dej mejor recet tratam",
      ),
      yes(
        "Rest, and nap if you sleep badly at night.",
        "Descansa, y duerme siesta si de noche duermes mal.",
        "rest sleep nap tired work descans dorm siesta cans trabaj",
      ),
      no(
        "No cough or cold medicine unless your doctor says so. Coughing clears your lungs.",
        "Nada de medicina para la tos o el resfriado sin permiso de tu médico. Toser limpia los pulmones.",
        "cough syrup cold mucus phlegm tos. toser jarabe gripa flema resfri",
      ),
      no(
        "No smoking at home, and no alcohol.",
        "Nadie fuma en casa, y nada de alcohol.",
        "smok cigar alcohol beer fum cervez",
      ),
      now(
        "Call your doctor or 911 if breathing gets harder or faster, or you can't take a deep breath.",
        "Llama a tu médico o al 911 si te cuesta más respirar, respiras más rápido o no puedes respirar hondo.",
        "breath air fast respir aire rapid",
      ),
      now(
        "Call your doctor or 911 if you feel confused or sleepy, or you cough up blood. Also if the fever comes back, or your fingertips look blue.",
        "Llama a tu médico o al 911 si te sientes confundido, tienes mucho sueño o toses sangre. También si vuelve la fiebre o las puntas de los dedos se ven azules.",
        "confus sleepy fever blood blue finger confund sueno fiebre sangr azul dedo",
      ),
    ],
    days: [
      day(
        0,
        TONIGHT,
        "Rest, drink, and take deep breaths every hour.",
        "Descansa, toma líquidos y respira hondo cada hora.",
      ),
      day(
        7,
        week(1),
        "The cough gets better over 7 to 14 days. Keep taking the medicine you were prescribed until it's finished.",
        "La tos mejora entre los 7 y 14 días. Sigue tomando la medicina que te recetaron hasta terminarla.",
      ),
      day(
        14,
        week(2),
        "Your energy may take this long, or longer, to return.",
        "Tu energía puede tardar esto o más en volver.",
      ),
    ],
    flags: {},
  },
  {
    id: "stomach",
    spot: [60.5, 57],
    name: x("Diarrhea", "Diarrea"),
    source: { url: `${PAGE}000121.htm`, reviewed: "2025-10-01" },
    find: "diarr stomach estomag panza barrig poop popo gastro food+poison intoxic empach",
    lines: [
      yes(
        "Drink 8 to 10 glasses of clear fluids a day. Water is best.",
        "Toma de 8 a 10 vasos de líquidos claros al día. Lo mejor es el agua.",
        "drink water thirst tom beb agua sed liquid",
      ),
      yes(
        "Drink at least one cup every time you have loose poop.",
        "Toma al menos una taza cada vez que vayas al baño con diarrea.",
        "drink bathroom tom beb bano",
      ),
      yes(
        "Eat small meals: white rice, toast, bananas, baked potato, cooked eggs, soup.",
        "Come poco y seguido: arroz blanco, pan tostado, plátano, papa al horno, huevo cocido, sopa.",
        "eat food meal rice comer comida arroz cen",
      ),
      no(
        "No fried or greasy food.",
        "Nada de comida frita ni grasosa.",
        "fri greas fat pizza burger frit gras taco",
      ),
      no(
        "No coffee, alcohol or fizzy drinks.",
        "Nada de café, alcohol ni bebidas con gas.",
        "coffee soda alcohol beer cafe refresc cervez gas",
      ),
      no(
        "Cut back on milk if it makes things worse.",
        "Toma menos leche si te cae mal.",
        "milk dairy chees lech lacte queso",
      ),
      call(
        "Call if there is blood or mucus in your poop.",
        "Llama si hay sangre o moco en tu popó.",
        "blood mucus sangr moco",
      ),
      call(
        "Call if it isn't better in 5 days for an adult, or 2 days for a child.",
        "Llama si no mejora en 5 días en un adulto, o en 2 días en un niño.",
        "long child kid baby cuant nino hij bebe",
      ),
      call(
        "Call for vomiting, a fever that doesn't go away, or stomach pain that stays.",
        "Llama si hay vómito, fiebre que no se quita o dolor de estómago que sigue.",
        "vomit fever pain fiebre dolor duel",
      ),
    ],
    days: [
      day(0, TONIGHT, "One cup of water every time you go.", "Una taza de agua cada vez que vayas al baño."),
      day(1, from(1), "Small, plain meals.", "Comidas pequeñas y sencillas."),
      day(
        2,
        from(2),
        "A child who isn't better by now needs a call.",
        "Si es un niño y no ha mejorado, llama ya.",
      ),
      day(
        5,
        from(5),
        "An adult who isn't better by now needs a call.",
        "Si eres adulto y no has mejorado, llama ya.",
      ),
    ],
    flags: {},
  },
];

export const PLAN_IDS = GUIDES.map((g) => g.id);
export const guideOf = (id?: string) => GUIDES.find((g) => g.id === id) ?? GUIDES[0];

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase();
export const wordsIn = (s: string) =>
  plain(s)
    .split(/[^a-z0-9-]+/)
    .filter(Boolean);
const starts = (words: string[], stem: string) =>
  stem.endsWith(".")
    ? words.includes(stem.slice(0, -1))
    : words.some((w) => w === stem || (stem.length > 2 && w.startsWith(stem)));

/** "Me corté la mano" finds the plan about stitches. Null when nothing fits. */
export function planFor(said: string): Guide | null {
  const words = wordsIn(said);
  let best: Guide | null = null;
  let top = 0;
  for (const g of GUIDES) {
    const hits = plain(g.find)
      .split(" ")
      .filter((f) => f.split("+").every((part) => starts(words, part)))
      .reduce((n, f) => n + (f.includes("+") ? 3 : 1), 0);
    if (hits > top) [best, top] = [g, hits];
  }
  return best;
}

/** The lines of a plan that speak to a question, best first. Whole lines only, so nothing is invented. */
export function linesFor(guide: Guide, question: string): Line[] {
  const words = wordsIn(question);
  const scored = guide.lines
    .map((l) => ({ l, hits: l.k.split(" ").filter((k) => starts(words, plain(k))).length }))
    .filter((s) => s.hits > 0);
  const top = Math.max(0, ...scored.map((s) => s.hits));
  // With the same score, what needs a person comes first.
  const rank: Record<Kind, number> = { now: 0, call: 1, dont: 2, do: 3 };
  return scored
    .filter((s) => s.hits === top)
    .sort((a, b) => rank[a.l.kind] - rank[b.l.kind])
    .slice(0, 2)
    .map((s) => s.l);
}
