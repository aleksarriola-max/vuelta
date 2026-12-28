# Vuelta: meta de la IA que escucha

> **Histórico (diciembre de 2026): no ejecutar como plan vigente.** Es la
> meta original del equipo. El estado actual está en `README.md`,
> `hackathon.md` y `docs/HEDRA.md` (5 clips Hedra el 27 de diciembre,
> generación apagada).

**Meta:** que un paciente nervioso, con acento, que habla muy rápido o mezcla idiomas pueda explicar su cuidado con sus palabras, y que Vuelta lo entienda, lo corrija o llame a una persona, sin inventar nada y sin culparlo de un mal micrófono.

Cierre: domingo 27 de diciembre de 2026, 11:59 p. m. PT. El 24 y 25 no se trabaja.

## Cómo piensa

1. **Escucha.** El navegador convierte la voz en texto y ofrece varias versiones. Si se calla antes de tiempo, la app lo reanuda. (`src/useListener.ts`)
2. **Repara.** Separa palabras pegadas, quita tartamudeos y muletillas, corrige lo escrito de oído y acepta dos idiomas. (`convex/voice/listen.ts`)
3. **Confirma.** Repite lo que oyó. Si dos versiones cambian el sentido, el paciente elige.
4. **Decide.** Busca las ideas que cada respuesta necesita y las que son peligrosas. Es código: la misma frase da siempre el mismo resultado. (`convex/voice/understand.ts`)
5. **Responde.** Solo con frases escritas y revisadas antes. (`convex/voice/lines.ts`)
6. **Recuerda.** Guarda el resultado. El texto se borra al día siguiente y el audio nunca llega a nosotros. (`convex/voice/talk.ts`)

## Qué sabe

| Tabla o archivo | Qué guarda | Quién lo cambia |
|---|---|---|
| `crew/sheet.ts` | Las 9 líneas aprobadas, con su fuente | Aleks, tras revisar la fuente |
| `content.ts` | Los 12 guiones y las preguntas con opciones | Aleks |
| `voice/lines.ts` | 6 preguntas abiertas, 8 repreguntas y 12 frases por defecto, en dos idiomas | Aleks |
| `voice/understand.ts` | Qué debe contener cada respuesta y qué la hace peligrosa | Código, con examen |
| `turns` (base de datos) | Lo que dijo el paciente y cómo se interpretó. Dura un día | La app |
| `nurseNotes` (base de datos) | Preguntas que la hoja no responde. Duran un día | La app |
| `answers`, `sessions` | Resultado por tema y avisos urgentes | La app |

## Qué responde en cada caso

| El paciente… | Vuelta… | ¿Cuenta en su contra? |
|---|---|---|
| Lo explica bien | Lo confirma y sigue | No |
| Dice la mitad | Pregunta por lo que falta, sin dar la solución | No |
| Dice algo peligroso | Vuelve a explicar de otra forma y avisa al panel | Sí, es lo que buscamos |
| Dice "no sé" | Le agradece y vuelve a explicar | Sí, sin reproche |
| No se oye o no se entiende | Repite la pregunta, luego pide una idea corta, luego ofrece opciones | **Nunca** |
| Pregunta algo de la hoja | Lee la línea aprobada, palabra por palabra | No |
| Pregunta algo que no está, como una crema | No adivina: la pregunta llega a la enfermera | No |
| Cuenta una emergencia o que está en peligro | Detiene las preguntas, da el paso urgente y alerta en el panel | No |

## Meta del cerebro: que sirva para cualquier alta

**Meta:** que cualquier persona que sale del hospital encuentre su cuidado, lo practique con Alma y sepa qué toca cada día, sin que la app invente nada.

| Nivel | Qué responde | De dónde sale | Estado |
|---|---|---|---|
| 1. Plan propio | 12 motivos de alta: puntos, quemadura, golpe en la cabeza, yeso, esguince, vesícula, cesárea, corazón, asma infantil, azúcar baja, neumonía, diarrea | La página de MedlinePlus que nombra cada plan | Hecho |
| 2. Lo tuyo | Qué cambia con diabetes, anticoagulante o si vives solo | MedlinePlus | Hecho |
| 3. Biblioteca | Cualquier otra enfermedad, en español e inglés | Búsqueda en vivo en MedlinePlus | Hecho |
| 4. Persona | Medicinas, dosis y lo que nadie encontró | Tu enfermera | Hecho |
| 5. Historial | Qué te pasó, en qué día vas, cómo sigues | Se queda en tu dispositivo | Hecho |

**Aprobado por Aleks el 22 de diciembre.** Falta que una persona de salud lea los 12 planes (`convex/care/guides.ts`). Si solo puede leer uno, que sea el del golpe en la cabeza.

**Para agregar un motivo más:** página oficial, líneas en `guides.ts`, tres partes en `checks.ts`, reglas en `rules.ts`, y respuestas escritas **antes** de correr las reglas en `careSamples.ts`.

## Lo que aprendimos del rival (22 dic, noche)

| Toolbox Talk lo hacía mejor | Nuestra versión | Estado |
|---|---|---|
| Un "tal vez" no cuenta como sí | Alma pregunta "¿seguro, o solo a veces?" y no castiga | Hecho |
| La cuadrilla de práctica habla palabra por palabra | Los siete pacientes simulados hablan, y los juzga el código real | Hecho |
| El supervisor cierra el caso | "Ya quedó claro", o Alma repasa solo esa parte | Hecho |
| Registro para imprimir y descargar | Registro del turno, con borrado inmediato | Hecho |
| El supervisor entiende otro idioma | Cada respuesta se resume en el idioma de la enfermera | Hecho |
| Fila de espera para el micrófono, sonido sin filtrar | Escrito y probado con un servicio falso | Falta la prueba real |
| AssemblyAI funcionando, nueve idiomas | Dos idiomas | La llave se pone en la fase de pruebas |

## Quién habla: Alma

Alma es una muñeca de lana, hecha por nosotros en Blender (`blender/nurse.py`).

- **Su rasgo:** un chongo de estambre atravesado por una aguja con hilo morado, el mismo hilo que cose cada idea entendida.
- **Cómo es:** tranquila, paciente, nunca regaña. Si no oyó bien, dice que es cosa suya.
- **Qué no hace:** nunca finge ser una persona ni la enfermera del paciente. No improvisa consejos.
- **Sus ánimos:** explica, escucha, acompaña cuando algo no quedó claro y se alegra cuando el paciente entiende.
- **En Hedra:** se usa su retrato (`public/felt/alma.png`), sin pagar por generar otro.

## Diagnóstico como jurado (22 dic, tarde)

**58 de 100 esa tarde. 77 si se cumple la lista.** Es un juicio con guía, no una probabilidad de ganar. Pesos ajustados a lo que mide el código público del concurso: 35% Convex y patrocinadores, 25% idea, 25% calidad, 15% entrega.

**Lo que cambió:** la semana 1 tuvo **un solo ganador** entre 62: [Aloud](https://github.com/HamdanEsmail/aloud), un examen oral que marca tus palabras exactas. Usa 4 servicios, todos probados en vivo, tiene un video de 91 segundos y se compara contra un método simple. En la semana 2, ninguna de las primeras 17 entregas usa Hedra. No está publicado que la Mac mini sea para el mejor uso de Hedra: puede ser para el ganador general.

**Actualización, 22 dic, noche: hay un rival casi igual.** [Toolbox Talk](https://github.com/chinesepowered/hack-buildbreak2) ya entregó: avatar explica, el trabajador contesta en voz alta y el supervisor lo ve en vivo. Tiene AssemblyAI corriendo, video, nueve idiomas y 160 respuestas escritas a ciegas. Lo que no tiene, según su propio código y README: ningún trabajo real de Hedra, y cuando alguien falla repite el mismo clip con la misma pregunta. Ahí se gana: Hedra de verdad, otra explicación con otra pregunta, y que no baste repetir de memoria.

| # | Qué falta | Quién | Puntos | Listo cuando |
|---|---|---|---|---|
| 1 | Un clip real de Hedra con Alma | Aleks, con guía | +8 junto con el 2 | Se ve en el sitio |
| 2 | AssemblyAI como oído. $50 gratis, sin tarjeta. Funciona donde el navegador no | Aleks crea la cuenta; Claude lo conecta | | Una respuesta real en iPhone |
| 3 | El hilo cose las palabras exactas del paciente que contaron | Claude | +2.8 | Se entiende sin explicación |
| 4 | La acción en la primera pantalla: una respuesta que se cose sola | Claude | +2.6 | Alguien ajeno la explica en 60 segundos |
| 5 | Video de 90 segundos con una sola escena | Aleks; Claude da guion y tomas | +2.8 con el 7 | Está en el README |
| 6 | Cinco personas ajenas. Mejor si alguna tuvo puntos | Aleks | +0.8 | Se anotó qué falló |
| 7 | Comparación con y sin: nuestro oído contra buscar palabras clave | Claude | | Cifra publicada con su método |

**No agregar:** más agentes, más guardrails, más páginas. Esas áreas ya tienen su nivel.

## Plan para terminar (al 23 de diciembre, 8 a. m.)

**Lo primero:** el formulario pide Convex **y al menos un partner**. El código de AssemblyAI y de Hedra está hecho, pero ninguno ha corrido de verdad. Sin uno, la entrega puede no contar.

| Cuándo | Qué | Quién | Listo cuando |
|---|---|---|---|
| Hecho, noche del 22 al 23 | Seis rondas de mejora ([bitácora](docs/NOCHE.md)) y video de 85 segundos ([verlo](https://rare-lion-544.convex.site/film.html)) | Claude | |
| Mié 23 | Revisar la lista corta de frases en `docs/NOCHE.md` | Aleks | Cambios anotados |
| Mié 23 | Volver a pedir créditos de Hedra en el Discord de Convex | Aleks | Hay respuesta |
| Antes del sáb 26 | Clave de AssemblyAI en Convex | Aleks | Alma oye una respuesta real en un teléfono |
| 24 y 25 | Descanso | | |
| Sáb 26 | Si hay créditos: **un** clip a 540p | Aleks, con guía de Claude | Los labios y la voz convencen |
| Sáb 26 | Prueba con 5 a 10 personas, en voz alta | Aleks | Los resultados salen en el sitio |
| Sáb 26 | Corregir lo que falló | Claude | Los exámenes no bajan |
| Dom 27 | Subir el video a YouTube, Vimeo, Loom o Drive | Aleks | Se ve sin iniciar sesión |
| Dom 27 | Entregar antes de las 6 p. m. PT, con [`docs/SUBMISSION.md`](docs/SUBMISSION.md) | Aleks | Confirmación en buildbreak.sh |

**Regla de estos días:** no se agregan más funciones. Lo que falta para ganar ya no es código:

1. **Hedra trabajando de verdad.** Hoy está programado pero nunca ha corrido. Sin un clip real no competimos por su premio.
2. **Personas reales.** Cinco personas que lo usen valen más que otra pantalla.
3. **Lo que aprendimos de Hedra.** Desde el primer clip se anota qué funcionó, qué falló y cómo repetirlo, en `docs/HEDRA_FEEDBACK.md`. Con una muñeca de lana hay algo que contarles: si su avatar funciona con una cara que no es humana.

**Riesgo principal:** Hedra puede no animar bien una cara de lana. Por eso el primer clip es uno solo. Si no convence, probamos otro retrato de Alma antes de hacer más.

**Si no llegan los créditos:** se entrega con Alma animada en Blender y la voz del navegador, y la página lo dice. Compite por el premio general solo si AssemblyAI ya funciona, porque hace falta un partner.

## Estado y siguiente paso

**La meta de aquí al 15 de enero está en [`docs/GANAR.md`](docs/GANAR.md).** La misma app puede entrar en más de una semana.

**23 dic, 9 a. m.:** el hilo entre paciente, familia, enfermera y doctor está publicado y probado en el sitio real (`docs/HILO.md`). Falta que Aleks apruebe sus frases, que el video lo enseñe y que lo use gente de verdad.

| # | Resultado | Cómo se comprueba | Estado |
|---|---|---|---|
| 1 | Entiende habla rápida, con acento, nerviosa y en dos idiomas | `npm run eval`: 0 respuestas peligrosas aceptadas | Hecho con frases escritas por nosotros |
| 2 | No castiga lo que no oye | Pruebas en `tests/talk.test.ts` | Hecho |
| 3 | Enfermera ve palabras reales, preguntas y urgencias | Demo | Hecho |
| 4 | **Voces reales.** 5 a 10 personas, con acentos y ruido distintos | Anotar cada frase que falló y calificarla antes de tocar las reglas | **Falta. Depende de Aleks** |
| 5 | Micrófono probado en Chrome, Safari de iPhone y Android | Una respuesta completa en cada uno | Falta |
| 6 | Aleks aprueba las preguntas y frases | Lectura de `voice/lines.ts` | Aprobadas el 22. Faltan las que cambiaron esa noche (`docs/FRASES.md`) |
| 7 | Voz de Hedra y Alma como avatar en los clips | Primer job real | Retrato listo. Bloqueado: créditos |
| 9 | No se deja engañar sobre a quién llamar | `eval/who.ts` | **A medias.** 1 de 66 conocidas, pero la mitad o más de las nuevas pasa a la primera |
| 8 | Un modelo ayuda con frases que el código no entiende | Solo propone; el código decide y el examen sigue en 0 | Después del 7 |

## Lo que no haremos

- Un chat que improvise consejos médicos.
- Decidir con una respuesta que el paciente no confirmó.
- Guardar audio.
- Presentar las frases de examen como si fueran de pacientes reales.
