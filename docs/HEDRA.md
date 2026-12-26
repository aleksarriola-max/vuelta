# Hedra: qué falta para un clip real

**Al 25 de diciembre: cero clips.** Visto ese día:

| Qué | Dónde se ve | Resultado |
|---|---|---|
| Saldo de la API | hedra.com/develop/billing | Sin saldo y sin gasto |
| Créditos de Studio | hedra.com/app/settings/billing | Ninguno |
| Clips hechos en Hedra | hedra.com/app/library | Ninguno |
| Llave en Convex | Variables de producción | No está. Solo está `ASSEMBLYAI_API_KEY` |
| Videos en nuestra base | Consulta pública `results:hedraBench` | 0 hechos, 0 fallidos |

El código está escrito y probado contra un Hedra falso. **Nunca ha corrido con el real.** Por eso no se marca en el formulario.

**Recomendación: no hacerlo para esta entrega.** Convex y AssemblyAI ya cumplen la regla. La misma app puede entrar en otra semana, hasta el 15 de enero.

## Si Aleks decide pagar

**Costo:** un clip en inglés de unos 9 segundos a 540p sale en unos **$0.23** de video (2.5 centavos por segundo), más la voz, que son centavos. El estudio enseña el precio exacto antes de cobrar. La recarga mínima no está publicada donde miramos; se ve al pulsar «Añadir fondos». El código se detiene solo a los $8.

1. En https://www.hedra.com/develop/billing, pestaña **Wallet**, pulsa **Añadir fondos**. Pon lo mínimo y deja apagada la recarga automática.
2. En **Claves API**, crea una llave.
3. En Convex, producción, **Settings → Environment Variables → Add**, pega tres valores. O desde una terminal en el proyecto, con tu sesión de Convex abierta:

   ```bash
   npx convex env set --prod HEDRA_API_KEY      # te pide el valor: <key_id>:<secret>
   npx convex env set --prod ADMIN_KEY          # 16 letras o más, inventadas
   npx convex env set --prod HEDRA_GENERATION   # on
   ```

4. Abre https://rare-lion-544.convex.site/#/admin y pon tu `ADMIN_KEY`.
5. **Get prices and voices** (gratis). Mira el total.
6. Elige una voz en inglés. Pulsa **Use Alma, our own character (free)**.
7. Genera **un solo clip**: inglés, *Keep it dry*, 540p. La copia a Convex es automática: nunca se usa la dirección de Hedra.
8. Míralo completo. Si los labios o la voz no convencen, no lo publiques. Si convence, **Show to patients**.
9. Al terminar, borra `HEDRA_GENERATION` en Convex.

Después se cambia el README, `hackathon.md` y el formulario. Antes no.
