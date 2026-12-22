# Vuelta: meta de la IA que escucha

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

## Estado y siguiente paso

| # | Resultado | Cómo se comprueba | Estado |
|---|---|---|---|
| 1 | Entiende habla rápida, con acento, nerviosa y en dos idiomas | `npm run eval`: 0 respuestas peligrosas aceptadas | Hecho con frases escritas por nosotros |
| 2 | No castiga lo que no oye | Pruebas en `tests/talk.test.ts` | Hecho |
| 3 | Enfermera ve palabras reales, preguntas y urgencias | Demo | Hecho |
| 4 | **Voces reales.** 5 a 10 personas, con acentos y ruido distintos | Anotar cada frase que falló y calificarla antes de tocar las reglas | **Falta. Depende de Aleks** |
| 5 | Micrófono probado en Chrome, Safari de iPhone y Android | Una respuesta completa en cada uno | Falta |
| 6 | Aleks aprueba las preguntas y frases | Lectura de `voice/lines.ts` | Falta |
| 7 | Voz y avatar de Hedra para los clips | Primer job real | Bloqueado: créditos |
| 8 | Un modelo ayuda con frases que el código no entiende | Solo propone; el código decide y el examen sigue en 0 | Después del 7 |

## Lo que no haremos

- Un chat que improvise consejos médicos.
- Decidir con una respuesta que el paciente no confirmó.
- Guardar audio.
- Presentar las frases de examen como si fueran de pacientes reales.
