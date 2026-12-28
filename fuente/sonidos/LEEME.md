# Rugidos de los dinosaurios y música del baile (28-dic, pedido del dueño)

El dueño eligió quedarse **solo con los rugidos de los dinosaurios** y la música del baile: saltos, monedas, golpes, premios y guardianes
suenan como siempre. **Sin aplausos.** Las recetas de los otros efectos siguen en `hacer.py`, sin usarse.

- `hacer.py` los fabrica mezclando grabaciones con notas propias: `python3 hacer.py CARPETA`, con los packs de abajo descomprimidos en CARPETA. Pide numpy y ffmpeg.
- `sonidos_inmodule.js` los carga y los toca (`drSon.toca`). La tabla `PITO` cambia los pitidos del T-Rex y del raptor por su rugido; si un archivo falta, suena el pitido.
- `split.py` copia los `.ogg` a `www/sonidos/`.

Voces de dinosaurio: `d_tripo` Chilesaurio, `d_meshy` Arackar, `d_atacamatitan`, `d_gonkoken`, `d_stego`. Suenan en el baile.
T-Rex: `rugido` y `grunido`; suenan cuando persigue o atrapa, y al cruzar el portal del inicio. Nadie sabe cómo sonaban de verdad: son voces de juego.

## De dónde salen
Todas las grabaciones son **CC0** (dominio público, uso comercial permitido, sin obligación de nombrar al autor), revisado en cada página el 28-dic:

| Pack | Página en opengameart.org/content/ | Se usó para |
|---|---|---|
| 100 CC0 SFX | `100-cc0-sfx` | golpes, gong, monedas, crujidos |
| 100 CC0 SFX #2 | `100-cc0-sfx-2` | aire, vidrio, piedras, madera |
| 80 CC0 creature SFX | `80-cc0-creature-sfx` | rugidos, gruñidos, mordidas, voces |
| 40 CC0 water / splash / slime SFX | `40-cc0-water-splash-slime-sfx` | agua |
| 50 RPG sound effects (Kenney) | `50-rpg-sound-effects` | tela, cuero, pasos |

La música del baile está hecha entera en `hacer.py`, con las voces de los mismos packs.
