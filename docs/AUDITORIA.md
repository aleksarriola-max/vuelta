# Auditoría: ¿lo entregaría el mejor developer?

23 de diciembre de 2026. Primero se midió, luego se cambió, luego se volvió a medir.

## Rápido en un teléfono lento

Prueba de laboratorio (Lighthouse) con teléfono lento y la red frenada de verdad, sobre la versión de producción. Tres vueltas por página. No es gente real.

| Aparece lo principal | Antes | Después |
|---|---|---|
| Portada | 5.6 a 5.9 s | 2.4 a 2.6 s casi siempre, hasta 5.1 s |
| Demo | 5.5 a 5.7 s | 4.6 a 5.1 s |

En los dos casos «antes» es la versión publicada a mediodía del 23, medida igual. Una primera medición de este mismo día decía 8.1 → 4.8 y 7.7 → 2.7; era una simulación que contaba mal las animaciones, así que esta tabla la reemplaza. Lo recomendado es menos de 2.5 s: la portada llega algunas veces, la demo no, porque espera a que el servidor cree un paciente nuevo.

**Qué se hizo:** la portada ya viene escrita en la página (`src/first/`, `vite.config.ts`), así que se ve antes de que baje el código, en inglés o español. Primero salen dibujos ligeros y la animación llega después (`src/felt.ts`, `blender/stills.py`). Cada página baja solo su código. Una prueba en cada cambio evita que vuelva a engordar (`scripts/check-weight.mjs`).

## Cómo se ve

Diez áreas, del 1 al 5. La nota es nuestra, viendo las pantallas en teléfono, tableta y computadora. No es de un jurado. Mínimo que nos pusimos: 4 en todas.

| Área | Antes | Después | Qué se vio |
|---|---|---|---|
| Idea propia | 5 | 5 | Todo es fieltro e hilo, y significa algo |
| Letras | 4 | 4 | Títulos claros, texto fácil de leer |
| Color | 4 | 4 | Rojo solo para peligro |
| Orden y espacio | 3 | 4 | Se quitó una franja vacía; los cuidados van en dos columnas parejas |
| Dibujos | 3 | 5 | Las 100 casas eran planas; ahora son de fieltro (`blender/homes.py`) |
| Movimiento | 4 | 4 | Alma asiente al oír; se respeta a quien pide menos |
| Frases | 4 | 4 | Cortas y simples; faltan las que Aleks aprueba |
| Para todos | 4 | 4 | Sin errores en la prueba automática; nadie con lector de pantalla lo ha usado |
| Velocidad | 3 | 4 | La tabla de arriba |
| Teléfono y tableta | 3 | 4 | En tableta se cortaba un letrero y el menú se partía en dos |

No tocar: la luna, Alma, el muñeco con cruces y el hilo morado.

## Las tres puertas del juez

Con la skill `visual-quality-hackathon`, mirando pantallas de 1440×900 y 390×844. Lo primero es una simulación: ningún extraño lo ha leído todavía.

| Puerta | Antes | Después |
|---|---|---|
| Se entiende en 10 segundos | A medias: en computadora no decía «hospital» | «Sales del hospital con una lista. Alma revisa que la entendiste.» |
| La imagen es lo que hace el producto | A medias: el corte sí, la enfermera solo en palabras | Un hilo va del corte a «Tu enfermera ve», y cambia con cada respuesta. Dos fallas: «Necesita una llamada» |
| El juez causa algo en 60 segundos | Pasa, con demasiadas salidas y en teléfono el resultado quedaba fuera de la pantalla | Todo cabe en 390×844. «Probar la demo» abre el camino guiado, con su botón siempre a la vista |

- **Lo que fallaba de verdad:** si el servidor no contesta, la demo decía «Empezando…» para siempre. Ahora, a los 6 segundos, lo dice y enseña una grabación.
- **Lo que se quitó:** la opción de repetir el video, que en la portada no se entendía (ahí no hay video), y del camino guiado los botones para cambiar de paciente y usar otro teléfono.
- **Sin comprobar:** con una persona ajena, con cronómetro, y en un teléfono real de gama media.

## Las cuatro skills, 23 de diciembre en la tarde

Notas nuestras, con guía. No predicen premios.

| Skill | Resultado | Qué falta |
|---|---|---|
| `hackathon-winner` | **78 de 100** (75 antes de tener la voz) | Ver la tabla de abajo |
| `sponsor-stress-test` | Convex **18 de 21** (en la mañana, 8; los ganadores leídos promedian 14.8). AssemblyAI **18 de 21** desde la noche (`ear/README.md`). Hedra queda fuera: no hay créditos | Mandarles los comentarios, si Aleks dice que sí |
| `visual-quality-hackathon` | Tres puertas arregladas | Un extraño que la lea en 10 segundos |
| `cerebro-de-expertos` | Servidor: medido bajo carga. Seguridad y medición: bien | Voces reales |

| Área | Nota | Qué la sube |
|---|---|---|
| Diseño, servidor, guardrails | 5 de 5 | Nada. No tocar |
| Momento clave | 4 | Ya se contesta en voz alta. Falta verlo con alguien de fuera |
| Idea | 4 | La voz de tu enfermera en otro idioma (AssemblyAI; falta quien preste su voz) |
| IA, interfaz, entrega | 4 | Frases de personas reales; teléfono real; enviar |
| Problema y persona | 3 | Una enfermera que lo pruebe y cambie algo |
| Patrocinadores | 4 | Que una empresa acepte uno de nuestros comentarios |
| Uso real | 2 | Cinco personas ajenas |
| Agentes | 2 | Una corrida con un modelo real |

**Lo que dice esta tabla:** lo que depende de código ya está arriba. Lo que falta son personas.

Convex: real 3, distintivo 2, presión 3, quiebre 3, medición 3, devuelto 2, visible 2. La prueba y los comentarios para su equipo están en [`load/README.md`](../load/README.md). Todavía no se les ha mandado nada.

## Abogado del diablo, 23 de diciembre en la noche

**La promesa:** Alma sabe si entendiste. **No aguantó.**

> Una paciente contesta «no la reviento, nomás le saco el agüita». Alma la felicita, cose la herida y la enfermera ve «Entendido».

| Ataque | Frente | Etiqueta | Salida |
|---|---|---|---|
| «No, pero…» y «sí, y además…»: 64 de 86 respuestas peligrosas aceptadas | A | Comprobado | Arreglado y volteado: ahora Alma pregunta «¿Y qué harías exactamente?» y la enfermera lee las dos respuestas (`eval/INSTEAD.md`) |
| «Cerveza no, gracias» se marcaba como error | A | Comprobado | Arreglado |
| Un juez que corre Vuelta en su computadora: se caía al contestar | A | Comprobado | Arreglado, y se revisa solo en cada cambio (`npm run check:preview`) |
| La bitácora ponía a Hedra como socio y no a AssemblyAI | C | Comprobado | Arreglado |
| La enfermera aprueba sin leer porque sale verde | B | Suposición | Falta verlo con una enfermera |

**Lo que aguantó:** los avisos de urgencia, repetir el video, y las 142 respuestas buenas de los doce planes.

**Lo que haría cambiar de opinión:** respuestas de personas reales. Todas estas frases las escribió una IA.

## Lo que se intentó romper

| Intento | Resultado |
|---|---|
| Tocar dos veces rápido | **Fallaba.** El segundo toque caía en el botón que acababa de salir: borraba la respuesta, y en el panel podía cerrar la llamada de otro paciente. Arreglado con prueba (`src/steady.ts`) |
| Emojis, código, 400 letras, chino, espacios | Alma dice que no oyó bien. Nunca cuenta como error |
| El mismo paciente en dos pestañas | Van juntas |
| Recargar a media respuesta | Regresa a la misma pregunta |
| Quedarse sin internet | Avisa, y la respuesta espera |
| 13 enlaces rotos o inventados | Siempre hay un mensaje claro |
| Pantalla de 320 píxeles | Nada se sale |
| Solo con teclado, y con lector (axe) | Sin errores. El único aviso es falso: no ve la foto oscura detrás del menú |

## Seguridad

- El navegador ahora solo deja que la página hable con nuestro servidor y con AssemblyAI (`vite.config.ts`).
- Las funciones públicas revisadas validan lo que entra y tienen límites. No se hizo prueba con mucha gente a la vez.

## Lo que un gran developer todavía diría

1. **Ningún partner funciona.** Es lo primero que arreglaría.
2. **Nadie de fuera lo ha usado.** Las pruebas dicen que funciona, no que ayuda.
3. **Los textos médicos no los ha leído una enfermera.**
4. Los paneles viejos de la demo se quedan, sin palabras de nadie. Falta que Aleks decida si se borran.
