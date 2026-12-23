---
name: ajustar
description: Ajusta Peseta al uso real de quien la instala. Mide sus sesiones, simula los topes con sus datos, recomienda su configuración y la aplica si dice que sí. Úsalo al instalar Peseta y cuando el usuario pida ajustarla, revisarla o quitar sus ajustes, y antes de desinstalarla.
---
Peseta trae las mismas reglas para todos; el tope de contexto y el modelo de los subagentes dependen de cómo trabaja cada persona. Aquí se eligen con sus datos.

Si lo que pide es quitar los ajustes o desinstalar Peseta, ve directo al apartado «Quitar».

1. Ejecuta `node "${CLAUDE_PLUGIN_ROOT}/skills/medir/medir.mjs" 30`. Solo lee archivos locales; con muchas sesiones tarda un par de minutos.
2. Lee el bloque «AJUSTE» y la línea `RECOMENDACION`. Cuéntale al usuario en lenguaje llano y con sus cifras: dónde se le va el gasto, qué tope le conviene y cada cuántas llamadas se resumiría la sesión, y si le conviene pasar los subagentes a Sonnet. Si sale «pocos datos», díselo: la recomendación vale poco hasta que tenga un par de semanas de uso.
   - Si `yaHayTope` es `true`, dile qué tope tiene ya. Los ahorros de la lista son lo que ganaría de más bajándolo. Si además `tope` es `null`, lo que toca es dejarlo como está: no le digas que sobra ni que no compensa tenerlo, y no pases `--tope`.
3. Di también lo que cuesta cada cosa:
   - Con el tope, la sesión se resume sola al llegar y puede perder algún detalle. Para dejar trabajo a medias de un día para otro está «relevo».
   - Con los subagentes en Sonnet, los que necesiten criterio hay que pedirlos «con Opus». Su ahorro es un máximo: supone que Sonnet haría lo mismo con los mismos tokens.
   - Los porcentajes son una simulación que usa precios de API como peso. No son una promesa.
4. Pregunta si lo aplicas. Solo con su sí, ejecuta `node "${CLAUDE_SKILL_DIR}/aplicar.mjs" --tope <tokens> --subagentes sonnet`. Las dos opciones son independientes: omite la que no haya aceptado o no se recomiende. El programa apunta lo que había antes y enseña cómo queda. Si saca un «OJO» porque otro tope manda sobre el de Peseta, cuéntale cuál es, con qué modelo y qué tendría que hacer él. No lo cambies tú: lo puso él.
5. Recuérdale que los cambios solo valen para las sesiones que abra a partir de ahora, y que se deshacen diciendo «quita los ajustes de Peseta». Desinstalar el plugin no los deshace: hay que quitarlos antes.

## Quitar

1. Ejecuta `node "${CLAUDE_SKILL_DIR}/aplicar.mjs" --quitar`. Devuelve los valores que el usuario tenía antes de Peseta y respeta los que haya cambiado después.
2. Cuéntale cómo ha quedado cada uno. Si el programa dice que no tiene apuntado qué había antes, enséñale los valores que hay y bórralos solo si te dice que sí.
3. Si quería desinstalarla, ya puede: `claude plugin uninstall peseta@peseta`.
