# Auditoría: ¿lo entregaría el mejor developer?

23 de diciembre de 2026. Primero se midió, luego se cambió, luego se volvió a medir.

## Rápido en un teléfono lento

Prueba de laboratorio (Lighthouse) con teléfono lento y la red frenada de verdad, sobre la versión de producción. Tres vueltas por página. No es gente real.

| Aparece lo principal | Antes | Después |
|---|---|---|
| Portada | 5.6 a 5.9 s | 2.6 a 2.8 s |
| Demo | 5.5 a 5.7 s | 4.7 a 5.3 s |

En los dos casos «antes» es la versión publicada a mediodía del 23, medida igual. Una primera medición de este mismo día decía 8.1 → 4.8 y 7.7 → 2.7; era una simulación que contaba mal las animaciones, así que esta tabla la reemplaza. Lo recomendado es menos de 2.5 s: la portada casi llega, la demo no, porque espera a que el servidor cree un paciente nuevo.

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
