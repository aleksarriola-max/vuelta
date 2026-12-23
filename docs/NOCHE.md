# Noche del 22 al 23 de diciembre

**Meta:** que alguien que nunca vio Vuelta la entienda en 10 segundos, la use sin ayuda en su teléfono y no encuentre nada roto, en español y en inglés.

Aleks está dormido. Claude trabaja por rondas, sin preguntarle. Cada ronda termina publicada y anotada aquí abajo.

## Reglas de la noche

- **Frases simples.** Lo pidió Aleks: "lo más básicas posibles", para cualquier persona. Una idea por frase, palabras de todos los días, sin términos médicos si hay una palabra común.
- **Al simplificar no cambia lo médico.** Cada cambio se compara con su página de MedlinePlus y queda en la lista "Para que Aleks revise", con el antes y el después.
- **Nada de esto se hace mientras duerme:** gastar, generar en Hedra, tocar llaves, inscribir o entregar el proyecto, publicar en redes, escribirle a alguien, borrar datos.
- **No agregar por agregar.** Una ronda sirve si arregla algo que un jurado o un paciente notaría.
- **Antes de publicar:** typecheck, pruebas, exámenes en 0 peligrosas, y verlo en el sitio real.
- **Los errores también se anotan.**

## Rondas

| # | Hora (NY) | Qué | Listo cuando | Estado |
|---|---|---|---|---|
| 0 | 23:00 | Video nuevo con el muñeco, un caso completo y el turno de la noche | Se ve en `/film.html` | Hecho |
| 1 | 00:15 | Lenguaje: cada frase que ve o escucha un paciente, en los dos idiomas | Medido con índice de lectura, antes y después | Hecho |
| 2 | 01:45 | Investigación: qué dice la evidencia, quién más hace esto, qué entregaron hoy los rivales | Cifras con fuente en el README; ideas ordenadas por valor | Hecho |
| 3 | 03:15 | Auditoría como jurado cansado: cada página, teléfono y compu, sin instrucciones | Lista de fallas y sus arreglos | Hecho |
| 4 | 04:45 | Auditoría técnica: abuso, límites, sin conexión, lentitud, accesibilidad | Hallazgos arreglados, con prueba | |
| 5 | 06:15 | Entrega: README más corto, texto del formulario, guía para jueces | Alguien ajeno la lee en 2 minutos | |
| 6 | 07:45 | Repaso final en el sitio real y reporte de la mañana | Reporte escrito para Aleks | |

## Bitácora

### Ronda 0, 23:00
- Video nuevo de 85 segundos: el muñeco en el segundo 5, un caso completo, una paciente en voz alta, el turno de la noche y la llamada. Filmado en la app real con micrófono simulado.
- Al filmar apareció un error: el botón "Hablamos, ya quedó claro" no se leía al pasar el mouse. Arreglado.
- Un letrero del video decía "cualquier idioma". Son dos. Corregido antes de publicar.
- Aleks aprobó las cuatro frases nuevas de Alma.
- En el sitio real, un navegador que ya había visto el video seguía mostrando el viejo hasta por 4 horas. El enlace ahora lleva versión (`?v=2`); hay que subirla cada vez que cambie el video.

### Ronda 1, 00:15
- Las frases ya eran fáciles en promedio. Lo difícil eran las listas largas de "cuándo llamar" y palabras como "limb", "stools", "supura" o "flácido". Eso fue lo que cambió. Números en `eval/READING.md`.
- Una prueba nueva detiene la publicación si una frase para pacientes se vuelve difícil.
- Al partir una frase, la respuesta de un examen quedó a la vista en la página de cuidado. Una prueba lo detectó y se corrigió.
- Hueco médico encontrado: el plan de cesárea no decía cuándo el sangrado es demasiado. Ahora sí, tomado de su página de MedlinePlus.
- La página "Pruebas" y el README decían que solo había un caso. Son doce. Corregido.
- Comparé con MedlinePlus ocho de los doce planes. En los otros cuatro (tobillo, corazón, azúcar y estómago) solo se partieron frases o se cambiaron palabras.

### Ronda 2, 01:45
- Leí cinco estudios y cuatro proyectos parecidos. Todo en [`docs/MERCADO.md`](MERCADO.md), con enlaces y con lo que cada estudio no prueba.
- **Lo incómodo:** Say It Back y Vita, de otros hackathons, ya hacen que el paciente lo cuente en voz alta. La idea no es solo nuestra. El README ahora lo dice.
- **Portada nueva:** cien casas de noche. 49 quedan a oscuras si solo se lo dicen a la gente; 12 si alguien les pide que lo cuenten.
- **Función nueva:** desde el día 2, el historial vuelve a preguntar cuándo llamar, porque el estudio muestra que se olvida. Lo juzga el mismo código y no sale del dispositivo.
- **Error viejo encontrado:** si las palabras cosidas se partían en dos renglones, la segunda parte desaparecía. En teléfonos pasaba seguido. Arreglado.
- La semana 2 lleva 21 entregas y solo dos dicen usar Hedra.

### Ronda 3, 03:15
Recorrí todas las páginas en teléfono y compu, en español en una y en inglés en la otra, con capturas.
- **A los 10 segundos:** en el teléfono, la portada no decía qué es Vuelta. Ahora: "¿Sales del hospital? Alma te explica, te pregunta y te escucha."
- **Menú:** seis páginas, y en el teléfono se cortaba. Quedan tres: Demo, Cuidados y Cómo sabemos. Las otras tres se abren desde ahí y desde la portada; sus enlaces no cambiaron.
- **Repetido:** "Un video no basta" y "Te presento a Alma" decían casi lo mismo. Ahora son una sola sección.
- **No era cierto:** la portada ofrecía "el recibo de un job real" de Hedra, y que "un avatar de Hedra explica". Todavía no hay ninguno. Quitado hasta que exista.
- **Palabra rara:** "guardrails" en español ahora es "filtros".
- En Cuidados, en el teléfono, el cuadro para escribir y los ejemplos se cortaban. Arreglado.
- Cada página tiene su propio nombre en la pestaña.

## Para que Aleks revise

Lista completa, antes y después: [`docs/FRASES.md`](FRASES.md). Estas son las que más importan:

1. **Nueva, cesárea:** "Llama de inmediato si después de 4 días sigues sangrando mucho, o si te salen coágulos grandes."
2. **Quemadura:** la lista de lugares del cuerpo ahora incluye las nalgas.
3. **Neumonía:** "Toma toda tu receta" podía entenderse como tomarla toda de una vez. Ahora: "Sigue tomando la medicina que te recetaron hasta terminarla."
4. **Neumonía:** "respirar corto" ahora es "no puedes respirar hondo".
5. **Alma, cuando no oye:** "Perdón, no te oí bien. ¿Me lo repites?"
6. **Pantalla nueva en el historial:** "Ya pasaron unos días. ¿Todavía sabes cuándo llamar?"
7. **Portada más corta:** la sección "Te presento a Alma" se unió con "Un video no basta". Si la extrañas, se puede regresar.
