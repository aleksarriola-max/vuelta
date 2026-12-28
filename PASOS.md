# Pasos para ponerlo en línea

> **Histórico (27 de diciembre de 2026): no ejecutar.** Estos pasos ya se
> hicieron: Hedra generó 5 clips por $3.873 y la generación quedó apagada.
> No cargues dinero, no crees llaves y no generes clips siguiendo esta
> página. El registro vigente está en `docs/HEDRA.md`.

## 1. Probarlo ya, sin cuentas

```bash
npm install
npm run preview:local
```

Abre http://localhost:5199. El estudio está en `/#/admin`, con la clave `preview-admin-key`. Hedra está simulado: no se gasta nada.

## 2. Convex: hecho

El sitio está en https://rare-lion-544.convex.site. Cada push a `main` que pasa las pruebas se publica solo.

## 3. Claves, solo en producción

Cada comando te pide el valor, así no queda en el historial de la terminal.

```bash
npx convex env set --prod HEDRA_API_KEY
npx convex env set --prod ADMIN_KEY
npx convex env set --prod HEDRA_GENERATION
```

- `HEDRA_API_KEY`: `<key_id>:<secret>`, de la consola de desarrollador de Hedra.
- `ADMIN_KEY`: 16 caracteres o más, al azar.
- `HEDRA_GENERATION`: `on`.

## 4. Precios, antes de cargar dinero

En `/#/admin`, pulsa **Get prices and voices**. No cuesta nada. Si el total cabe, carga el mínimo de $20 (así fue el 27 de diciembre) y deja **apagada** la recarga automática.

## 5. Generar, en este orden

1. Lee los 12 guiones de la tabla. Se cambian en `convex/content.ts`.
2. Escucha y guarda una voz por idioma.
2b. **Lo que hace única a la app:** en *A nurse's own voice*, sube un minuto de grabación de una persona real que haya dicho que sí (tú o tu compañero). Un cuarto silencioso, una sola voz, hablando natural. Alma hablará con esa voz en los dos idiomas, y ya no hace falta elegir voces. Escucha un clip en el idioma que esa persona **no** habla antes de hacer los demás: si no se parece a ella, usa una voz de la lista.
3. Pulsa **Use Alma, our own character (free)**. No generes otro retrato: ese botón sí cuesta.
4. Genera **un solo clip** a 540p. Revisa labios, voz, tiempo y costo final.
5. Míralo en la tabla y pulsa **Show to patients**. Hasta entonces nadie más lo ve. Si salió mal: **Remake video**, o **Remake voice too** si falla la voz. Rehacer cuesta de nuevo.
6. Si convence: `All EN at 540p` y `All ES at 540p`.
7. Mira y aprueba cada clip.
8. En **Run the crew with a model**, corre 2 o 3 clips con un modelo real y publica los que apruebes. Es la evidencia que llena la página de agentes.
9. Al final, si queda presupuesto: `All EN at 720p`. Los jueces probablemente lo verán en inglés.

Si un job dice **uncertain**, Hedra no respondió. `Resend safely` no cobra dos veces.

## 6. Prueba con personas (26 dic)

En el estudio, **Create a test link**. Envíalo a 5–10 conocidos. No pide nombres. Pídeles que contesten **en voz alta**, y busca variedad: alguien que hable rápido, alguien con acento, alguien mayor, un cuarto con ruido. Con su permiso, apunta tú cada frase que la app no entendió: la app no guarda lo que dicen. El resultado aparece solo en la portada.

## 6b. Antes de eso: lee lo que dice la app

Abre `convex/voice/lines.ts`. Son las preguntas y frases que oye el paciente. Cambia lo que no te suene natural. Luego prueba una respuesta con micrófono en Chrome y en un iPhone.

## 7. Entrega (27 dic)

- Actualiza `hackathon.md` con la skill `/buildbreak`: agrega el trabajo nuevo.
- Prueba la URL en otro teléfono.
- Entrega en buildbreak.sh/submit y publica en X o LinkedIn, etiquetando a @convex y a Hedra.
