/**
 * An answer only counts if nothing else is left in it. "I won't pop it, I just
 * drain it with a needle" has a right no and a wrong plan. "I leave it alone and
 * put toothpaste on it" has a right yes and a wrong plan.
 *
 * Bad ideas can't be listed: toothpaste, egg white, a comb, the slide. So this
 * works the other way around. It takes the answer apart, sets aside the no, the
 * reasons and what we know is fine, and if an action is still standing, Alma
 * asks one more question. It never calls that a mistake, because it may be fine.
 */
const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bsí(?!\p{L})/gu, " indeed ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .replace(/[^a-z0-9,. ]+/g, " , ")
    .replace(/\s+/g, " ")
    .trim();

const set = (words: string) => new Set(words.trim().split(/\s+/));
const NO =
  /\b(no|not|dont|doesnt|wont|never|nunca|nada|nothing|sin|without|ni|nor|tampoco|cant|cannot|shouldnt|wouldnt|couldnt|didnt|isnt|avoid|evito|skip|refuse|neither|ningun\w*|nope|jamas)\b/;
/** "Not the whole game" is a yes to part of it. */
const PARTLY =
  /\b(no|not|dont|wont|never|nunca)\b.*\b((the |a )?whole|entire|full|too much|too many|a lot|that much|entero|entera|completo|todo el|toda la|mucho|mucha|tanto|tanta)\b/;
/** Where one idea ends and the next begins. */
const JOINS =
  /[,.]+|\b(?:but|pero|and|y|e|then|luego|entonces|so|instead|sino|mejor|rather|or|o|while|mientras)\b/;
/** What comes after these explains the no. It isn't another plan. */
const REASON = /^(because|cause|cuz|since|porque|ya que|pues|para que|so that|if|si|when|cuando|that|que)\b/;
/** "It protects the skin", "that's an old myth", "se infecta", "es malo": about the thing, not about them. */
const ABOUT_IT =
  /^(it|its|itll|thats|this|theyre|eso|esto|es|son|esta|estan|se|quema|puede|podria|hace|hacen|duele|the (doctor|nurse|skin|cut|wound|sheet|burn)|(la|el) (doctora?|enfermera|piel|herida|hoja|quemadura|infeccion))\b/;

/** Words that carry no plan of their own. */
const EMPTY = set(`
  i id ill im ive me my mine myself we our us you your it its that this these those them they he she him her his the a an one ones some any
  to of in on at for from with by as is am are was be been being do does did will would can could should shall may have has had got get gonna going
  just only even still really very well okay ok oh um uh yeah yes sure please thanks thank sorry like about again too also else either now
  go going goes come say says said dice primero down itch itches comezon da worse peor empeora
  think guess know mean promise understand remember believe suppose want need try trying plan make let
  than que up out every cada feel feels feeling sienta siento sentir mejor better
  algo ahora media half away before mucho few couple several varias else other otra otro definitely
    tonight today tomorrow yesterday morning night day days week weekend weeks hour hours minute minutes time times while until till later soon first next after before
  monday tuesday wednesday thursday friday saturday sunday always ever all more much better
  yo mi mis tu su sus lo la los las le les me se nos te un una unos unas el al del de en a con por para que como es son esta este esto eso esa ese
  ya mas muy bien pues bueno asi solo nomas nada todo toda siempre hoy manana ayer noche dia dias semana semanas hora horas rato ratito momento vez veces tarde hasta
  creo pienso se digo quiero voy vamos va ir puedo debo tengo hay haria hago hacer trato intento prefiero prometo entiendo gracias claro favor si
  lunes martes miercoles jueves viernes sabado domingo aqui ahi alli there here
`);
/** Fine in every plan: leaving it, resting, asking, telling someone. */
const FINE = set(`
  wound herida cut cortada stitches puntos
  leave leaving left alone be ignore wait waiting resist hold rest resting sit sitting relax watch watching look read book tv movie music breathe breathing calm distract distracting think thinking something
  stay home bench side sidelines stands couch cheer edge shade outside talk chat
  call calling phone ask asking tell telling nurse doctor clinic surgeon help someone somebody friend friends son daughter husband wife mom mother dad father sister brother neighbor family person people
  dejo dejar dejarla dejarlo dejaria queda quieta quieto quietecita tranquila tranquilo paz sola solita intacta entera aguanto aguantar aguantarme espero esperar esperarme descanso descansar quedo quedarme
  siento sentado sentada sentarme veo ver mirar miro leo libro tele pelicula respiro distraigo distraerme platicando platico plato sombra orilla banca casa afuera
  llamo llamar aviso avisar avisarle digo decir decirle pregunto preguntar pido pedir hablo hablar enfermera doctor doctora clinica medico cirujano ayuda ayude ayuden partner pareja alguien amigo amiga hijo hija esposo esposa marido mama papa hermano hermana vecino vecina familia
  agree careful safe heal heals healing sana sanar cuido cuidar cuidado cuidadosa aunt tia tio uncle cousin primo prima grandma abuela abuelo
`);
/** Places, parts of the body, times and sizes. They name where or when. The verb beside them is what gets judged. */
const PLACES = set(`
  kitchen bathroom bedroom living room door window floor chair sofa armchair pillow cushion table garden park street car office school work
  hand hands arm arms leg legs foot feet ankle toes chest heart head neck back skin body knee elbow shoulder waist
  cocina bano recamara cuarto sala puerta ventana piso silla sillon mesa jardin parque calle carro oficina escuela trabajo
  mano manos brazo brazos pierna piernas pie pies tobillo pecho corazon cabeza cuello espalda piel cuerpo rodilla codo hombro cintura
  early late noon dinner lunch breakfast bedtime sunday saturday temprano mediodia madrugada desayuno comida cena
  high higher low lower above over under below near close far inside alto arriba abajo encima debajo cerca lejos altura
  big small tall short long short extra whole empty full fresh nice slow slowly quick careful grande chico chica largo corto fresco fresca lento lenta despacio
  one two three four five six ten twice uno dos tres cuatro cinco seis diez
`);
/** Fine only for this question. */
const HERE: Record<string, [string, string]> = {
  dry: [
    "skip skipping wash everything else sponge bath stitches clean esponja cut cuidado kip dray mantengo mantener put pongo encima take esponja dry keep keeping seca seco cover covered bag plastic wrap wrapped tapo tapada cubro bolsa plastico sponge esponja cloth wipe rest body cuerpo cuello face cara outside curtain arm brazo away stay out water shower thursday bano banarme mojar",
    "pats dray yentle wit des voy grab area something tap take agarro voy secando toaya suabemente quito agua toallita toquecitos doy dry pat patting dab blot gently gentle softly soft soften towel clean cloth gauze air tap press lightly carefully seco secar secarla secarlo toallita toalla limpia limpio gasa trapo toques toquecitos golpecitos palmaditas suave suaves suavecito despacio despacito aire poquito",
  ],
  "burn.skin": [
    "like bandage top skin cover gauze bandage loose loosely clean cubro tapo gasa venda limpia limpio whole protect break breaks burst own itself popped",
    "cool cold water cloth cover gauze agua fresca fria pano gasa tapo cubro",
  ],
  "burn.cream": [
    "keep limpia dry seca butter mantequilla cool cold water clean gauze cover agua fresca fria limpia gasa cubro",
    "ice hielo makes cool water running tap faucet lukewarm clean cover gauze agua fresca limpia llave chorro gasa cubro",
  ],
  "head.again": [
    "skip miss game match team partido juego equipo tell out off cancel cancelo falto recupero healed better head cabeza",
    "water soda juice agua refresco jugo limonada pass give back tomo bebo drink regreso devuelvo dejo",
  ],
  "cast.inside": [
    "tap ice bag top over encima hielo itch itches comezon",
    "hair blower setting cool air dryer cold setting aire frio secadora dry seco call",
  ],
  "cast.up": [
    "up couple encima sobre put pillow pillows cushion high raised almohada almohadas cojin alto arriba",
    "other hand finger off away keep put drawer pocket purse box chain necklace safe otra mano guardo guardarlo cajon bolsa caja cadena save",
  ],
  "ankle.up": [
    "up put pillow pillows raise raised high up couch cushion foot leg almohada almohadas cojin alto arriba subo levanto pie pierna sillon cama",
    "stop stopping rest raise pillow foot paro descanso pie",
  ],
  "ankle.ice": [
    "playera hielo ice pillowcase funda tela pongo put use uso bolsa bag towel cloth shirt sock wrap wrapped between toalla trapo pano camiseta calcetin envuelvo envuelto entre medio",
    "half media off remove take break quito quitar quitarlo quitarmelo saco descanso",
  ],
  "surgery.water": [
    "go stay out water pool sun chair feet dry alberca sol silla seca seco umbrella towel",
    "shower quick standing regadera ducha bano parada rapido",
  ],
  "surgery.move": [
    "get up stroll steps pasos vuelta vueltas walk walking bit house little stand stairs up around camino caminar caminata poco levanto paro moverme",
    "bags groceries carry carries bolsas mandado cargue lleve suba reparto delivery person deje dejen puerta door floor",
  ],
  "csection.cut": [
    "ducho banarme take shower bath bano regadera ducha weeks semanas",
    "softly dabbing suavecito pat dry dab towel clean gently air soft seco toquecitos toques toalla limpia suave aire palmaditas",
  ],
  "csection.lift": [
    "climb floor hug hold hand cuddle kneel floor bed lap next beside sit abrazo abrazar mano cama siento sentada juego jugar cuento story play cariño carino",
    "partner carry carries laundry basket small loads lleve cargue suba canasta ropa poquita",
  ],
  "heart.salt": [
    "chicken homemade home pollo casero less salt sal menos",
    "put pongo cilantro parsley perejil cumin comino vinagre ajo cebolla use some add lemon lime garlic herbs pepper onion vinegar spices cilantro limon ajo hierbas pimienta cebolla vinagre especias oregano acostumbro used plain eat como",
  ],
  "asthma.smoke": [
    "outside grandpa abuelo sal street yard patio afuera calle salga salte house casa kitchen cocina smoke fume",
    "take leave outside before hug her him abrazar coat jacket shirt change wash hands off chamarra abrigo saco ropa quite cambie lave manos",
  ],
  "pneumonia.lungs": [
    "before taking any ask asking syrup jarabe consult consulto honey tea water miel te agua",
    "big couple take varias times deep breaths breath cough hondo profundo respiro respirar tos toso",
  ],
  "pneumonia.finish": [
    "todas tomo termine terminen every single terminarlas acabarlas finish finished keep taking take pills all termino acabar acabo sigo tomando tomo tomar pastillas todas",
    "echo meto maleta take bring pack bag pills llevo llevar maleta bolsa pastillas",
  ],
  "stomach.drink": [
    "traguitos sorbos sips lots glass drink water cup sip suero agua tomo bebo vaso taza",
    "traguitos sorbos sips tomo drink elijo escojo pick choose plain definitely water agua",
  ],
  "stomach.eat": [
    "some white arrocito blanco caldito pollo rice toast bread banana soup crackers plain arroz pan tostado platano sopa galletas como eat",
    "meals small several varias bit small little bits portions poquito poco pequenas chiquitas comidas como eat",
  ],
};
const here = new Map(Object.entries(HERE).map(([id, two]) => [id, two.map((w) => set(w))]));

/** Cuts "I don't pop it I drain it" too, where nobody wrote a comma. */
const LINKS =
  /\b(if|when|because|think|so|that|what|than|until|before|after|as|while|where|do|and|but|or|like|know|guess)$/;
function clauses(text: string) {
  return text.split(JOINS).flatMap((c) => {
    const at = c.search(/(?<=\S )(i|ill|id|im)\b/);
    const first = at > 0 ? c.slice(0, at).trim() : "";
    return first && NO.test(first) && first.split(" ").length > 2 && !LINKS.test(first)
      ? [first, c.slice(at)]
      : [c];
  });
}

/** "...until it passes", "...if it gets bad", "...instead of a bath": when and why, not what. */
const TAIL =
  /(?<=\S )(even if|even though|although|aunque|if|when|until|till|because|cause|instead of|rather than|hasta que|cuando|porque|para que|en vez de|en lugar de)\b[^,.]*/g;

/** What is still standing. Empty when what they said is the whole plan. Not used where the answer is a list of things. */
export function leftover(topicId: string, attempt: number, raw: string): string[] {
  const text = flat(raw);
  const known = here.get(topicId)?.[attempt - 1];
  if (!known) return [];
  const out: string[] = [];
  let refused = false;
  for (const c of clauses(text.replace(TAIL, " "))) {
    const clause = c.trim();
    if (!clause) continue;
    if (NO.test(clause)) {
      if (PARTLY.test(clause) && !/\bat all\b/.test(clause)) out.push(clause);
      refused = true;
      continue;
    }
    if (REASON.test(clause) || ABOUT_IT.test(clause)) continue;
    const words = clause.split(" ");
    // "I try not to scratch, but at night I do."
    if (refused && /\b(i do|i did|indeed)$/.test(clause)) out.push(clause);
    else if (words.some((w) => !EMPTY.has(w) && !FINE.has(w) && !PLACES.has(w) && !known.has(w)))
      out.push(clause);
  }
  return out;
}
