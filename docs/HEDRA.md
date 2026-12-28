# Hedra: registro del 27 de diciembre de 2026

**Hedra sí corrió, una sola vez, el 27 de diciembre de 2026.** Se fondeó la
billetera de la API con el mínimo de **$20** (no hubo créditos de
participante), se generaron **5 clips reales de Alma** desde el estudio del
equipo, uno por uno, y **la generación quedó apagada** al terminar
(`HEDRA_GENERATION` borrada en Convex producción). Nadie debe volver a
encenderla ni generar nada sin que Aleks lo diga.

| Clip | Dónde se ve | Formato | Duración | Costo |
|---|---|---|---|---|
| "Keep it dry first" (paciente) | Demo, instrucción al paciente | 540p | — | $0.278 |
| "Who it is for" | Portada, "Alma explica Vuelta" | 720p | 17.08 s | $0.879 |
| "How you use it" | Portada, "Alma explica Vuelta" | 720p | 16.84 s | $0.866 |
| "What the clinic sees" | Portada, "Alma explica Vuelta" | 720p | 17.56 s | $0.903 |
| "Why it matters" | Portada, "Alma explica Vuelta" | 720p | 18.36 s | $0.947 |

**Gasto total: $3.873.** Saldo restante en la billetera: **$16.127**
($20 − $3.873). Ningún job falló y quedó $0 reservado, dentro del límite de
$8 que impone el código (`convex/pipeline.ts`).

## Cómo quedaron publicados

- Cada clip se copió a Convex storage apenas terminó; **nunca se sirve una
  dirección de Hedra**, que caduca.
- Cada clip se miró completo y se aprobó con *Show to patients* antes de
  aparecer en público. Sin esa aprobación, un clip no se ve.
- Los 4 clips de portada están solo en inglés. La Alma interactiva, la que
  escucha y responde en inglés y español, sigue siendo AssemblyAI y código
  fijo; Hedra no participa en esa conversación.
- La llave vive solo en variables de entorno de Convex producción. Rotarla
  es tarea de Aleks; no se toca desde aquí.

## Si algún día se genera otro clip

Solo con el sí explícito de Aleks, un clip a la vez, mirándolo completo
antes de aprobarlo, y apagando `HEDRA_GENERATION` al terminar. El paso a
paso viejo está en `PASOS.md`, marcado como histórico: no se ejecuta tal
cual.
