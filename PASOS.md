# Pasos para ponerlo en línea

## 1. Probarlo ya, sin cuentas

```bash
npm install
npm run preview:local
```

Abre http://localhost:5199. El estudio está en `/#/admin`, con la clave `preview-admin-key`. Hedra está simulado: no se gasta nada.

## 2. Convex

```bash
npx convex login
npx convex dev --once
npm run typecheck && npm test
npm run deploy
```

`convex dev` regenera `convex/_generated`; guarda ese cambio en git. `deploy` muestra la URL pública. Ábrela en una ventana de incógnito: la demo ya funciona, con dibujo en lugar de video.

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

En `/#/admin`, pulsa **Get prices and voices**. No cuesta nada. Si el total cabe, carga $10 y deja **apagada** la recarga automática.

## 5. Generar, en este orden

1. Lee los 12 guiones de la tabla. Se cambian en `convex/content.ts`.
2. Escucha y guarda una voz por idioma.
3. Genera el retrato y míralo bien. Si no convence, **Make a different presenter** antes de hacer clips: los ya hechos conservan la cara anterior.
4. Genera **un solo clip** a 540p. Revisa labios, voz, tiempo y costo final.
5. Míralo en la tabla y pulsa **Show to patients**. Hasta entonces nadie más lo ve. Si salió mal: **Remake video**, o **Remake voice too** si falla la voz. Rehacer cuesta de nuevo.
6. Si convence: `All EN at 540p` y `All ES at 540p`.
7. Mira y aprueba cada clip.
8. En **Run the crew with a model**, corre 2 o 3 clips con un modelo real y publica los que apruebes. Es la evidencia que llena la página de agentes.
9. Al final, si queda presupuesto: `All EN at 720p`. Los jueces probablemente lo verán en inglés.

Si un job dice **uncertain**, Hedra no respondió. `Resend safely` no cobra dos veces.

## 6. Publicación automática

En el panel de Convex, crea una "Production deploy key". En GitHub: Settings, Secrets and variables, Actions, New repository secret, con el nombre `CONVEX_DEPLOY_KEY`. Desde entonces cada push a `main` que pase las pruebas publica el sitio. La clave la pegas tú en GitHub, no en un chat.

## 7. Prueba con personas (26 dic)

En el estudio, **Create a test link**. Envíalo a 5–10 conocidos. No pide nombres. El resultado aparece solo en la portada.

## 8. Entrega (27 dic)

- Actualiza `hackathon.md` con la skill `/buildbreak`: agrega la URL y el repo.
- Prueba la URL en otro teléfono.
- Entrega en buildbreak.sh/submit y publica en X o LinkedIn, etiquetando a @convex y a Hedra.
