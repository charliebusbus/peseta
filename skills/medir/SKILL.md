---
name: medir
description: Mide a dónde se van los tokens de Claude Code leyendo las sesiones guardadas en este ordenador.
argument-hint: "[días]"
---
Lo que ha pedido el usuario: «$ARGUMENTS».

Saca de ahí cuántos días medir, como número entero («la última semana» son 7). Si está vacío o no habla de días, son 30. Ejecuta `node "${CLAUDE_SKILL_DIR}/medir.mjs" <días>` poniendo solo ese número: nunca pegues el texto del usuario en el comando. El programa solo lee archivos de este ordenador y no se conecta a internet. Puede tardar un par de minutos.

Después cuenta al usuario, en lenguaje llano y sin copiar la tabla entera:

1. Qué parte del gasto es contexto (releer y guardar) y qué parte es salida.
2. Qué parte se va en llamadas con más de 200 k de contexto y en volver a sesiones con la caché caducada.
3. Qué parte hacen los subagentes y en qué modelo.
4. La medida que más ahorraría con esos datos, con su cifra. Si ya hay un tope de contexto puesto, dilo; que bajarlo no ahorre más no quiere decir que sobre.

Los dólares son precio de API usado como peso para comparar; en una suscripción no se pagan.
