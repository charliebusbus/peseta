# Peseta

Claude Code que mira la peseta: mide a dónde se van tus tokens y recorta solo lo que sobra.

> Versión temprana. La ha probado una sola persona y las cifras de ahorro salen de una simulación, no de un resultado medido.

## Qué hace

- **Mide.** Lee las sesiones guardadas en tu ordenador y te dice qué parte del gasto es releer contexto, cuál es salida y cuánto pesan los subagentes y en qué modelo.
- **Se ajusta a ti.** Simula distintos topes de contexto con tus propios datos, te recomienda el tuyo y lo aplica solo si dices que sí.
- **Reparte el trabajo.** Cuatro agentes con el modelo fijado: `buscador` (Haiku), `programador` (Sonnet), `recadero` (Sonnet) y `segunda-opinion` (Fable, para cuando algo ya ha fallado una vez).
- **Avisa.** Te dice cuándo la sesión pesa, cuándo empiezas una tarea distinta en una sesión cargada y cuándo vuelves a una sesión que llevaba más de una hora parada.
- **Hace el relevo.** Deja un trabajo a medias en un archivo, comprueba con un lector sin contexto que se entiende solo y te da la frase para seguir en una sesión nueva.

## Por qué

En el uso que dio origen a Peseta, el 83 % del gasto era releer y guardar el contexto de sesiones enormes, y solo el 17 % era salida. Acortar las respuestas apenas cambiaba nada; el tamaño de la sesión, sí.

La simulación sobre 30 días de ese uso daba un 25 % de ahorro con un tope de contexto bien elegido. Tu reparto será distinto: por eso Peseta mide antes de tocar nada.

Aquí ponía también que pasar los subagentes a Sonnet ahorraba otro 10 %. Se ha quitado porque la cuenta lo inflaba: sumaba también los subagentes a los que el ajuste no les cambia el modelo.

## Instalar

Hace falta Claude Code al día y Node.

```bash
claude plugin marketplace add charliebusbus/peseta
```

```bash
claude plugin install peseta@peseta
```

Después abre una sesión nueva y di «ajusta Peseta».

## Quitar

Desinstalar el plugin **no deshace** los cambios que hizo en tu `settings.json`: el tope de contexto y el modelo de los subagentes seguirían puestos. Por eso son dos pasos, en este orden:

1. En una sesión de Claude Code, di «quita los ajustes de Peseta». Vuelve a dejar los valores que tenías antes. Si has cambiado alguno después por tu cuenta, ese no lo toca.
2. Desinstala:

```bash
claude plugin uninstall peseta@peseta
```

Si ya la desinstalaste, abre `settings.json` (está en la carpeta `.claude` de tu usuario) y borra `autoCompactWindow` y, dentro de `env`, `CLAUDE_CODE_SUBAGENT_MODEL`. Si antes tenías otros valores, están en la copia `settings.json.bak-peseta`.

## Cómo se usa

| Dices | Qué pasa |
|---|---|
| «ajusta Peseta» | Mide tu uso, recomienda tu configuración y la aplica con tu permiso |
| «mide mis tokens» | Saca el reparto de tu gasto del último mes |
| «quita los ajustes de Peseta» | Deja tu configuración como estaba antes de aplicarla |
| «relevo» | Guarda el estado en un archivo y te da la frase para la sesión nueva |

Los agentes y los avisos funcionan solos.

## Si el tope no hace efecto

En Claude Code hay otros dos sitios donde poner el tope, y los dos mandan sobre el de Peseta:

- **El que guardas con `/autocompact`.** Vale solo para el modelo con el que lo escribiste. `/autocompact auto` no lo borra: deja puesto «automático», que también manda sobre el de Peseta. Para que ese modelo use el mismo tope, escribe `/autocompact` y la cifra, por ejemplo `/autocompact 300k`.
- **La variable `CLAUDE_CODE_AUTO_COMPACT_WINDOW`.** Vale para todos los modelos.

Al aplicar el tope, Peseta te avisa si tienes alguno de los dos, y no los cambia. Lo que no mira son los ajustes propios de un proyecto ni los que ponga tu empresa.

## Lo que no está probado

- No hay evaluación de calidad: no puedo afirmar que el resultado sea igual de bueno con los subagentes en modelos más baratos.
- Los porcentajes usan los precios de la API como peso. Anthropic no publica cuánto cuenta cada modelo en el límite de una suscripción.
- La simulación supone lo que cuesta cada resumen de sesión y no cuenta lo que haya que releer después.
- Si ya tienes un tope puesto, tus sesiones se resumen al llegar a él y no queda rastro de lo que gastarían sin él. Por eso Peseta te dice que ya lo tienes y solo prueba topes más bajos; no puede calcular cuánto te está ahorrando.
- El ahorro de los subagentes es un máximo: supone que Sonnet haría el mismo trabajo con los mismos tokens. Descarta los que ya tenían un modelo fijado, porque el ajuste no les afecta, pero no siempre puede saberlo: si creaste agentes propios con su modelo, los cuenta.

## Privacidad

Los programas de Peseta (medir, ajustar y el aviso) corren en tu ordenador, no se conectan a internet y no mandan nada a quien la hizo. Leen los archivos de sesión de Claude Code y tu `settings.json`.

Lo que sí sale es lo que ve Claude, igual que en cualquier conversación de Claude Code:

- El resultado de medir entra en la conversación y, con ella, llega a Anthropic. Son cifras, fechas, modelos y los nombres de las carpetas de tus proyectos; no el texto de tus conversaciones.
- Los agentes son Claude trabajando: lo que leen también va a Anthropic, y algunos, como `recadero` y `segunda-opinion`, pueden consultar páginas web.

Al cambiar tus ajustes, Peseta deja dos archivos al lado de `settings.json`: `settings.json.bak-peseta`, la copia entera de antes, y `settings.json.antes-peseta`, con los valores que devuelve al quitarla. Si tu `settings.json` tiene claves, la copia también las tiene.

## Licencia

MIT.
