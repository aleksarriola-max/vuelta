# Meta: un solo hilo por paciente

**Meta:** que Vuelta no termine en la puerta del hospital. El hilo sale del hospital, llega a la casa y regresa a la enfermera, y cada persona ve solo lo que necesita.

Lo pidió Aleks el 23 de diciembre: "conectarlo todo como una telaraña".

## Quién está en el hilo

| Quién | Su pregunta | Qué ve | Qué puede mover |
|---|---|---|---|
| **Paciente** | ¿Qué hago hoy? | Un enlace: su día, su cuidado y lo que ya entendió | Dice cómo se siente y si todavía sabe cuándo llamar |
| **Familia** | ¿Cómo ayudo? | El mismo cuidado, si el paciente lo comparte | "Estoy preocupado" |
| **Enfermera** | ¿A quién llamo primero? | Las altas de hoy y quién necesita algo en casa | "Ya hablamos" |
| **Doctor** | ¿Qué no se está entendiendo? | Las partes que más fallan, sin nombres | Qué explicación va primero |

El doctor cierra la vuelta: si la segunda explicación funciona mejor, la pone primero, y el siguiente paciente empieza con ella.

## Reglas

- **Con permiso.** Nada de lo que pasa en casa llega a la enfermera si el paciente no dice que sí. Lo puede quitar cuando quiera, y se borra.
- **Nunca sus palabras.** Desde casa solo se manda el resultado: cómo se siente y si todavía sabe cuándo llamar. La respuesta se juzga en su teléfono.
- **Nunca "espera a la enfermera".** Si se siente peor, primero ve cuándo llamar. Que ella lo vea es extra.
- **La familia entra solo con el enlace del paciente**, y él lo puede apagar.
- **El doctor no ve nombres ni palabras.** Con pocos pacientes, los números se enseñan como lo que son: pocos.
- **Lo de casa se borra a los 30 días.**
- Las frases médicas salen de `convex/care/`. Aquí no se escribe ninguna nueva.

## Pasos

| # | Qué | Listo cuando | Estado |
|---|---|---|---|
| 1 | El paciente se lleva su enlace a casa y lo que pasa regresa al panel | En la demo, dos días después, la enfermera ve quién olvidó algo | Hecho |
| 2 | Enlace para la familia | Un familiar avisa y la enfermera lo ve | Hecho |
| 3 | Vista del doctor | Cambia qué explicación va primero y el siguiente paciente la recibe | Hecho |
| 4 | El hilo en la portada | Alguien nuevo entiende en 10 segundos quiénes están conectados | Hecho |

## Lo que esto no resuelve

Ninguna persona real ha usado esto. Los cuatro puntos de vista salen de estudios y de ponernos en su lugar. El sábado 26 hay que preguntarle a gente de verdad. Y el concurso sigue pidiendo que un partner funcione (`docs/SUBMISSION.md`).

## Frases nuevas para que Aleks revise

**Cambió el 23 a las 10 a. m.:** cuando alguien falla, antes decía "Vamos a verlo de otra forma". Ahora dice "Te lo explico de otra forma" ("I'll explain it another way"). La guía de AHRQ pide que quien explica se haga cargo, porque [no es un examen del paciente](https://www.ahrq.gov/health-literacy/improve/precautions/tool5.html).

Todas están en `src/threadText.ts`, en los dos idiomas. Las que más pesan:

| Dónde | Español | Inglés |
|---|---|---|
| Permiso | ¿Tu enfermera puede ver cómo vas en casa? | Can your nurse see how you're doing at home? |
| Permiso | Ella ve cómo te sientes y si todavía sabes cuándo llamar. Nunca ve tus palabras. Lo puedes quitar cuando quieras. | She sees how you feel and if you still know when to call. She never sees your words. You can stop at any time. |
| Peor | Si te sientes peor, llama. No esperes a que te llame tu enfermera. Estas señales no pueden esperar: | If you feel worse, call. Don't wait for your nurse to call you. These signs can't wait: |
| Familia | Si ves una de las señales de arriba, llama ya. No esperes a la enfermera. | If you see one of the signs above, call now. Don't wait for the nurse. |
| Familia | Pregúntale con calma. No es un examen. | Ask about it with calm. It isn't a test. |
| Familia | La enfermera no puede ver esto. Llama a la clínica. | The nurse can't see this. Call the clinic. |
| Doctor | Son muy pocos para estar seguros. Tú decides. | Too few to be sure. You decide. |
