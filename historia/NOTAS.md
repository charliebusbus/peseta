# Historias de Peseta para @carlosai_ (12-11-2026)

Maqueta: `historia-1.png` y `historia-2.png` (1080×1920). Se regeneran con `node gen.mjs`. Mismo estilo que `carlosai-videos/historias/fable-no-es-oro`. Nada publicado.

## Las cifras: qué hay y qué no
- **No hay ahorro medido.** Lo que hay es una simulación sobre los 30 días de uso de Carlos: un 25 % con el tope de 300 k y un 10 % con los subagentes en Sonnet. Sale un 30-35 % menos de gasto semanal (pasaría del 96 % del límite a un 62-67 %). Fuente: `ESTADO.md`.
- No es una cifra en tokens: el medidor pondera con precios de API. «Tokens por semana» no se puede decir.
- **Cómo sacar la cifra real:** a partir del 18-11, desde `Escritorio\peseta`, ejecutar `node skills/medir/medir.mjs 7` (o decir «mide mis tokens») y comparar con la línea base. Ojo: el tope solo cuenta en las sesiones abiertas después del 11-11.
- En la historia pone «−30 %*» con la letra pequeña «estimación con 30 días de mi uso». Es la parte baja del rango. Si el 18-11 sale otra cifra, se cambia.

## Lo que se ha suavizado de su texto
- «Nunca hace a Claude menos útil»: no hay evaluación de calidad (ESTADO: «no afirmar en público que no pierde calidad»). Además, los subagentes van en Sonnet y Haiku. Lo que sí es cierto: Peseta no acorta las respuestas, y eso se descartó a propósito. Por eso pone «No acorta sus respuestas. Tapa las fugas de tokens.».
- «Buenas técnicas»: aparece como lo que hace de verdad (mide, se ajusta, avisa), no como adjetivo.

## Acceso exclusivo: el problema
**El repo ya es público** desde el 11-11 (github.com/charliebusbus/peseta, comprobado el 12-11). Hoy cualquiera lo puede encontrar, así que prometer exclusividad sería falso. Opciones:

| Opción | A favor | En contra |
|---|---|---|
| **A. Palabra por DM («PESETA») y se manda el enlace del repo público** (la de la maqueta) | Los DM le dicen a Instagram que la cuenta interesa. Habla uno a uno con cada probador y recoge opiniones. El repo sigue sumando estrellas. | Hay que contestar a mano (Composio no puede responder DM). No es exclusivo de verdad: se dice «está en pruebas», no «solo para ti». |
| B. Volver a hacerlo privado e invitar a cada uno por su usuario de GitHub | Exclusivo de verdad. Se controla quién entra. | Hay que pedir el usuario de GitHub e invitar uno a uno. Se pierden las estrellas públicas. Cambia algo ya publicado (necesita su OK). |
| C. Pegatina de enlace directa al repo | Sin trabajo y se miden los toques. | Sin conversación ni opiniones. Para quien no programa, un repo en inglés técnico asusta. |
| D. Historia solo para Mejores amigos + A | Da sensación de club. | Primero hay que meter a la gente en la lista. Llega a menos. |

Recomendación: **A**, con el lenguaje de «en pruebas». Si quiere exclusividad real, **B**, sabiendo lo que cuesta.

## Para rebatir
- Su audiencia no programa e instalar Peseta pide terminal y Node. Antes de mandar el enlace, conviene una respuesta preparada con los dos comandos y la frase «ajusta Peseta» (está en el README). Si no, la opinión que llegue será «no supe instalarlo».
- Quizá sea mejor esperar al 18-11 y salir con la cifra medida, que da más autoridad que una estimación con asterisco.
- `historia/` está dentro del repo y no está en `.gitignore`. No hacer `git add .` sin quitarla o ignorarla.
