# Efectos de sonido (28-dic, pedido del dueño)

Saltos, golpes, premios, agua, rugidos de los dinosaurios y voces de los guardianes. **Sin aplausos**: el dueño los descartó.

- `hacer.py` los fabrica mezclando grabaciones con notas propias: `python3 hacer.py CARPETA`, con los packs de abajo descomprimidos en CARPETA. Pide numpy y ffmpeg.
- `sonidos_inmodule.js` los carga y los toca (`drSon.toca`). La tabla `PITO` cambia cada pitido antiguo por su sonido; si un archivo falta, suena el pitido.
- `split.py` copia los `.ogg` a `www/sonidos/`.

Voces de dinosaurio: `d_tripo` Chilesaurio, `d_meshy` Arackar, `d_atacamatitan`, `d_gonkoken`, `d_stego`. Guardianes: `j_lava`, `j_ptero`, `j_arbol`, `j_agua`, `j_roca`.
T-Rex: `rugido`, `grunido`, `mordida`. Nadie sabe cómo sonaban de verdad: son voces de juego.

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
