# Mensaje automático del privado (palabra: PESETA)

**Decidido (12-11):** lo manda Carlos a mano, copiando este texto. Sin ManyChat ni Composio.

**Descartado:** ManyChat, la misma que ya está activa en @carlosai_ para «LÍMITE». Composio no sirve aquí: el permiso de mensajes se dejó apagado y, sobre todo, Claude solo funciona con una sesión abierta. No puede estar escuchando los mensajes las 24 horas. ManyChat sí.

**Disparador:** en ManyChat, una automatización nueva con el disparador de **respuesta a historia** (Story Reply), solo para las historias de Peseta. Palabra clave: «PESETA», que valga en mayúsculas o en minúsculas. Hay que comprobar en el panel que el plan gratis incluye ese disparador; si no, se avisa antes de pagar nada.

**Mensaje privado:**

> ¡Gracias por querer probarla! 🙌
>
> Peseta es un plugin para Claude Code: mide a dónde se van tus tokens y ajusta Claude Code a tu caso para que gaste menos.
>
> Está aquí:
> github.com/charliebusbus/peseta
>
> Para instalarla necesitas Claude Code al día y Node. Escribe estos dos comandos en la terminal, uno detrás de otro:
>
> claude plugin marketplace add charliebusbus/peseta
>
> claude plugin install peseta@peseta
>
> Después abre una sesión nueva de Claude Code y dile: «ajusta Peseta». Medirá tu uso y no cambiará nada sin que le digas que sí.
>
> Está en pruebas: en unos días cuéntame qué tal te ha ido, aquí mismo. Lo bueno y lo malo, que de eso va. 🙏

**Por qué así:**
- Los comandos van tal cual del README, comprobados con el repositorio público.
- La frase «no cambiará nada sin que le digas que sí» es cierta: `ajustar` pregunta antes de aplicar. Quita el miedo de quien no programa.
- No se repite el «−30 %»: ese dato ya lo leyó en la historia y es una estimación.
- La opinión se pide en el mismo chat, así las respuestas le llegan a Carlos sin montar nada más.

**Pendiente del OK de Carlos:** el texto y que se dé de alta en ManyChat. Lo configura él en el panel, porque Claude no tiene acceso a ManyChat.
