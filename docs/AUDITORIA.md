# Auditoría: ¿lo entregaría el mejor developer?

23 de diciembre de 2026. Primero se midió, luego se cambió, luego se volvió a medir.

## Rápido en un teléfono lento

Prueba de Lighthouse con teléfono y red lentos, sobre la versión de producción con un servidor de prueba. Es una prueba de laboratorio, no gente real.

| | Antes | Después |
|---|---|---|
| Portada: aparece lo principal | 8.1 s | 4.8 s |
| Demo: aparece lo principal | 7.7 s | 2.7 s |
| Portada: peso total | 1.9 MB | 1.4 MB |
| Nota de velocidad, portada y demo | 76 y 76 | 83 y 96 |

El 4.8 cuenta cuando llega la animación completa de Alma. Con la red limitada de verdad, lo más grande de la portada ya estaba en pantalla a los 2.8 segundos.

**La causa:** los dibujos no aparecían hasta que bajaba la animación entera. **El arreglo:** primero una imagen ligera de Alma y de la costura; la animación llega después (`src/felt.ts`, `blender/stills.py`). Quien ahorra datos o pide menos movimiento se queda con la ligera. Cada página baja solo su código. Una prueba en cada cambio evita que vuelva a engordar (`scripts/check-weight.mjs`).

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
