# Meta: ganar el premio grande

**Meta:** que un juez que abre Vuelta sin conocernos la entienda en 10 segundos, la use con su propia voz, la recuerde al día siguiente y quiera defenderla frente a los demás.

Lo pidió Aleks el 23 de diciembre: "es Shark Tank, pero más difícil". Los datos de abajo son de ese día. Lo que no está publicado lo digo.

## El concurso, con números

| Pregunta | Dato |
|---|---|
| ¿Contra cuántos? | 62 entregas en la semana 1. 23 en la semana 2 hasta hoy. No son mil, pero los de arriba son muy buenos |
| ¿Cuántos ganaron la semana 1? | Uno: Aloud |
| ¿Quién juzga? | 19 personas. Casi todas trabajan en uno de los partners |
| ¿Hasta cuándo? | La semana 2 cierra el domingo 27. El concurso termina el **15 de enero**, y los ganadores salen el **22 de enero** |
| ¿Se puede volver a entrar? | **Sí.** La misma app puede entrar en otra semana. Quien gana una semana todavía puede ganar el premio grande |
| ¿Cómo califican? | No está publicado. Solo dicen que personas y agentes revisan que el código use a los partners |
| ¿Cómo se entra al premio grande, y qué es? | No está publicado. **Hay que preguntarlo en el Discord** |

**Lo que cambia:** el 27 no es el final. Es la primera entrega. Quedan tres semanas más para mejorar con lo que diga la gente.

## Qué sabe hacer cada rival, y qué aprendemos

Se mira su trabajo público: su app y su código. No se investiga a las personas, y no se copia código ni diseño.

| Rival | Lo que hace mejor que nosotros | Lo que aprendemos |
|---|---|---|
| **[Aloud](https://github.com/HamdanEsmail/aloud)**, ganó la semana 1 | Sus tres partners funcionan de verdad. Se entiende en una frase | Primero que funcione, luego lo demás |
| **[First Day](https://github.com/StephenSook/first-day)** | **El rival más fuerte de Hedra:** 31 clips reales, y una página que dice cuánto costó cada uno. Seis partners. Una historia que llega: un papá que ya casi no habla | Nuestro Hedra tiene que hacer algo que el suyo no: hablar con la voz de *tu* enfermera |
| **[Talk Me Down](https://github.com/lufutu/talk-me-down)** | Un personaje en 3D que mueve la boca con tu voz. Da risa en 3 segundos | Alma tiene que reaccionar mientras hablas, no después |
| **[Case Closed](https://github.com/rdeepakpro/case-closed)** | Un corto en Blender con música propia. Al final de la demo enseña qué corrió de verdad y cuánto tardó | Enseñar la prueba dentro de la demo |
| **[Waspada](https://github.com/PugarHuda/waspada)** | Una página solo para jueces con un botón | Un juez no debe buscar por dónde empezar |
| **[Breach Room](https://github.com/kaymercxtech/breach-room)** | Un botón y ya estás jugando 90 segundos | Lo mismo |
| **[Snowglobe Village](https://github.com/StarKnightt/snowglobe-village)** | Usa cuatro piezas oficiales de Convex, y cada una hace algo que se ve | Usar mejor Convex, no solo guardar datos |

## Dónde estamos

| | Vuelta | Aloud | First Day |
|---|---|---|---|
| Líneas de código, contadas igual | 27,500 | 12,600 | 17,300 |
| Partners funcionando, además de Convex | **0** | 3 | 6 |
| Clips reales de Hedra | **0** | no usa | 31 |
| Personas ajenas que lo usaron, según su bitácora | 0 | ninguna anotada | ninguna anotada |

**Lo que dice esta tabla:** ya tenemos más código que el ganador. Más pantallas no nos hacen ganar. Nos faltan dos cosas: un partner que funcione y gente de verdad. La segunda **no la tiene ninguno de los que revisé**, y ahí podemos sacar ventaja.

## Lo que solo Vuelta tiene

1. Si no entendiste, te lo explica **de otra forma** y te pregunta algo nuevo.
2. El hilo completo: paciente, familia, enfermera y doctor.
3. Un examen público de qué tan bien escucha, con sus errores a la vista.
4. Lo que falta para rematar: **tu enfermera te habla con su propia voz, en un idioma que ella no habla.**

El número 4 es la escena por la que un juez pelearía. Todo lo demás la apoya.

## El cerebro: seis sillas

Antes de publicar algo grande, se revisa desde seis lugares. Cada uno tiene una sola pregunta. Si dos dicen que no, no sale.

| Silla | Su pregunta |
|---|---|
| Juez cansado | ¿Lo entendí en 10 segundos sin leer? |
| Partner | ¿Aquí mi producto hace algo que sin él no se puede? |
| Artista | ¿Hay una imagen que recordaré mañana? |
| Ingeniero | ¿Se cae si lo trato mal? |
| Enfermera y paciente | ¿Esto me ayuda, o me puede hacer daño? |
| Rival | ¿Qué parte puedo copiar en una tarde? |

Estas sillas ya tienen una skill propia, `cerebro-de-expertos`: doce oficios, sus fuentes gratis y cómo ponerlos al día en cada concurso.

### Primera revisión, 23 de diciembre

| Oficio | Lo que vio | Fuente | Qué hicimos |
|---|---|---|---|
| Contarlo | Un juez tenía que elegir por dónde empezar | [Jueces de hackathon](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/): un solo recorrido, unos 90 segundos | `#/judge`: un paso a la vez, y al final qué corrió |
| Voz | Alma se quedaba igual mientras hablabas | [Guía de voz](https://picovoice.ai/guide/voice-agents/voice-ux-latency-turn-taking/): avisar solo cuando de verdad pasa algo, y nunca hablar encima | Asiente cada pocas palabras. No dice si vas bien o mal |
| Medir la IA | Nuestras respuestas de prueba las escribimos nosotros | [Hamel Husain](https://hamel.dev/blog/posts/evals-faq/): leer fallas reales, al menos 30 | **Falta.** Solo se arregla con gente real |
| Seguridad | El modelo nunca habla con el paciente sin pasar por código y por una persona | [OWASP 2026](https://www.helpnetsecurity.com/2026/08/06/owasp-2026-llm-top-10-released/): limitar el daño | Bien |
| Servidor | Entradas validadas, con índices | [Convex](https://docs.convex.dev/understanding/best-practices/) | Bien. No se revisó todo |
| IA local | La voz podría quedarse en el teléfono | Un modelo de voz pesa de 77 a 206 MB | No ahora: pesa mucho para un teléfono con mala señal |

## El plan

### Primera entrega: domingo 27

| # | Qué | Quién | Listo cuando |
|---|---|---|---|
| 1 | **AssemblyAI funcionando.** $50 gratis, sin tarjeta | Aleks pone la llave, Claude prueba | Alma oye una voz real en un iPhone |
| 2 | Alma reacciona mientras hablas | Claude | **Hecho.** Falta verlo con una voz real |
| 3 | Página para jueces: 90 segundos, y al final qué corrió de verdad | Claude | **Hecha.** Falta que alguien ajeno la termine solo |
| 4 | Sentry para enterarnos si algo se rompe, sin mandar palabras de pacientes. Plan gratis | Aleks crea la cuenta, Claude conecta | Llega un error de prueba, sin texto del paciente |
| 5 | De 5 a 10 personas ajenas, en voz alta | Aleks y Héctor | Se anotó dónde se atoró cada una |
| 6 | Video nuevo con el hilo y una voz real | Claude lo hace, Aleks lo sube | Se ve sin iniciar sesión |
| 7 | Entregar antes de las 6 p. m. PT | Aleks | Confirmación en buildbreak.sh |

24 y 25: descanso.

### Después: del 28 de diciembre al 15 de enero

| # | Qué | Quién | Listo cuando |
|---|---|---|---|
| 8 | Preguntar en Discord cómo se entra al premio grande | Aleks | Respuesta anotada aquí |
| 9 | **La voz de una persona real, con su permiso, en un idioma que no habla** | Créditos de Hedra y una persona que quiera | La persona se oye y dice "soy yo" |
| 10 | Una enfermera de verdad revisa las frases y nos dice qué está mal | Aleks la busca | Sus cambios están hechos |
| 11 | Corregir lo que falló con la gente, y volver a probar | Los dos | Menos personas se atoran que la primera vez |
| 12 | Reportar a cada partner lo que encontramos | Aleks lo manda, Claude lo escribe | Enviado |

## Lo que no haremos

- Agregar partners de adorno. Si lo quitas y nada cambia, no entra.
- Agregar pantallas antes de tener 1 y 5.
- Cambiar de estilo para parecernos a un juego en 3D. El fieltro es nuestro y nadie más lo tiene.
- Inventar usuarios, cifras o comentarios.
- Pagar por algo.
