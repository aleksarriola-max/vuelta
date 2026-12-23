# Evidencia y mercado

Revisado el 23 de diciembre de 2026. Todo lo de aquí sale de la página enlazada. Lo que no pude leer completo lo digo.

## Qué dice la evidencia

| Hallazgo | Fuente | Ojo |
|---|---|---|
| Sin pedirles que lo contaran, 49.0% (117 de 239) se fue sin tener clara una parte. Pidiéndolo, 11.9% (29 de 244). Lo que más faltó fue saber cuándo volver: 41.3% contra 8.1%. A los 2 a 4 días: 53.1% contra 34.1%. Preguntar tomó 1:39 min en promedio. | [EM-TeBa, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7513274/) | Un hospital de Países Bajos. Sin sorteo ni ciego. Dejó fuera a quien no hablaba bien neerlandés. |
| Con sorteo, pedir que lo cuenten mejoró lo que entendieron de sus medicinas, cuidado y citas. No mejoró de forma clara las señales para volver, ni la satisfacción. | [Griffey y otros, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4659395) | Pacientes con dificultad para entender textos de salud. |
| Cuando alguien no entendía, lo notó solo 20% de las veces. | [Engel y otros, 2009](https://researchconnect.stonybrook.edu/en/publications/patient-comprehension-of-emergency-department-care-and-instructio/) | 140 personas, en inglés. Leí el resumen, no el artículo. |
| En 47 visitas de familias que hablan español, nadie les pidió que lo contaran. En 31% de las conversaciones de alta no hubo intérprete profesional. | [Gutman y otros, 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6855246) | Un hospital infantil. |
| Mejor comunicación al alta se asoció con menos reingresos: 9.1% contra 13.5% (19 estudios, 3,953 personas). | [Becker y otros, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8397933) | Junta muchos métodos, no solo este. No se puede usar para prometer nada de Vuelta. |

**No usamos** la frase "40 a 80% se olvida de inmediato": se repite en todos lados, pero no llegué al estudio original.

## Quién hace algo parecido

| Proyecto | Qué hace bien | Qué hace distinto Vuelta |
|---|---|---|
| [Say It Back](https://github.com/badma025/SayItBack) (ForgeHacks, oct 2026) | Lee la carta de alta en PDF. El cuidador la cuenta en voz alta y un código marca en rojo lo que faltó, junto a la línea exacta. | Vuelta explica de otra forma y hace una pregunta nueva; Say It Back repite la línea de la carta. Vuelta trabaja en dos idiomas y la enfermera lo ve en vivo. |
| [Vita](https://github.com/Anurag-S1ngh/vita) (SLAY HACKS, dic 2026) | Lee una foto de los papeles, 25 idiomas, tarjeta para el refrigerador. | En Vita un modelo califica la respuesta. En Vuelta lo hace un código fijo, con su examen publicado. |
| [ContextCare](https://clinicaltrials.gov/study/NCT07890532) (hospital en Canadá) | Prueba clínica en curso con resúmenes simplificados por IA. | Simplifica el texto. No es la misma idea, pero ellos prueban con pacientes y nosotros no. |
| [Toolbox Talk](https://github.com/chinesepowered/hack-buildbreak2) (Build Break, semana 2) | Seguridad en obras, respuestas en voz alta, nueve idiomas. | Repite el mismo clip si fallas. |

**Conclusión honesta:** pedir que el paciente lo cuente en voz alta no es idea nuestra, y otros ya lo hicieron con código. Lo que no encontré junto en otro lado: una segunda explicación distinta con otra pregunta, la voz de su propia enfermera, el turno completo en vivo y un examen público de qué tan bien escucha. **Nos faltan:** leer los papeles de cada quien y más idiomas.

## Build Break, semana 2

Revisado otra vez el 23 a las 9 a. m.: 23 entregas. Tres dicen usar Hedra, y el análisis completo está en [`GANAR.md`](GANAR.md).

- **[First Day](https://github.com/StephenSook/first-day):** el rival más fuerte. Su página dice que hizo 65 trabajos en Hedra por $8.18, con 31 clips. Los clips son de un personaje dibujado; su voz es de AssemblyAI.
- **Toolbox Talk:** el que más se parece a Vuelta en la idea.
- **[Cutroom](https://github.com/aliiqbal24/cutroom):** calcula cuánto costaría un video en Hedra. Su README dice que no manda trabajos.

**Qué significa:** el premio de Hedra ya tiene un rival serio. Un clip cualquiera no basta. Lo que no vi en ninguno es una persona real hablando con su propia voz en un idioma que no sabe.

## Ideas, por valor

1. **Un clip real de Hedra.** Necesita los créditos de Aleks.
2. **Volver a preguntar días después.** Lo pide el estudio: a los pocos días se olvida una parte. *Hecha esta noche.*
3. **Enseñar la evidencia en la portada.** *Hecha esta noche: cien casas.*
4. Leer la hoja de alta de cada quien. Grande y riesgosa: no antes del 27.
5. Más idiomas. Cada uno necesita su propio examen de escucha: no antes del 27.
