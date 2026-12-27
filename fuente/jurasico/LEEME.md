# Diseño jurásico (26-dic, aprobado por el dueño)

Inicio con portal y todas las pantallas nuevas, hechas con piezas de Blender. `split.py` copia esta carpeta a `www/jur/` y
`patch.py` (paso 79) agrega el marco (`marco.html`), los estilos y `arranque.js` al juego.

- `arranque.js`: espera a que el juego cargue y enciende el diseño. Si algo falla llama a `drJur.falla()` y la pantalla del logo lo dice y ofrece «Reintentar».
- `escena.js`: el inicio en 3D (paisaje, roca, portal, Alan o el dino elegido, ropero, ficha y cofres). Su dibujante solo existe en los menús: se libera al cruzar el portal.
- `puente.js`: mira en qué está el juego (carga, carrera, pausa, derrota, récord, premio, duelo) y abre la pantalla que toca. También el botón Atrás.
- `carrera.js`: marcador y carteles durante la carrera (leen lo que el juego escribe en sus carteles internos, que no se dibujan).
- `pantallas.js`, `pantallas2.js`, `pantallas3.js`: las pantallas. `datos.js` lee la partida; nada se guarda aquí. `iconos.js` cambia emojis por dibujos.
- `cuento.js` y `cuento/`: la historia animada (apertura, un dinosaurio liberado por mundo y final), con música y sin narración. Dice cuándo sale cada parte y cómo agregar la voz: basta reemplazar los .mp4 con el mismo nombre.
- `estilo.css` viene del prototipo; `juego.css` une el diseño con el juego (capas, toques y qué se ve en cada momento).

Las pantallas antiguas se eliminaron el 27-dic. Quedan solo paneles internos sin estilo (`#pz` pausa, `#drDefeat` derrota, `#drRecord` récord,
`#drDifficultyPanel`, salas y avisos): son datos y botones que lee `puente.js`; `juego.css` no los deja verse ni tocarse. Toda capa nueva que sí deba verse
fuera de `#jur` tiene que ir en las dos listas `:not(…)` de `juego.css`.

Pantalla de carga: `#drBoot`, al principio de `../original/Elgrandinorun_pista_HD.html` (logo oficial sobre verde). Es la única. El logo va solo en el inicio, sobre el portal.
Al rescatar un dinosaurio se abren juntos correr con él y montarlo (`rescatado()` en `datos.js`).

## Notas del 26-dic (arreglos después de build-175)
- `escena.js` dibuja una vez el portal, su reflejo, las lajas y el logo al encender (`calienta`), para no preparar nada en plena animación. Si se agrega algo que aparece al tocar JUGAR, debe quedar visible ahí (segundo 3,9 de la secuencia).
- El ruido sale de una textura (`uN`) y cada capa del paisaje se recorta a lo pintado (`recorta`). No se bajó resolución, texturas ni efectos.
- `img/mo_alan.webp` es Alan del juego (gesto de saludo, de frente y derecho).
- `datos.js`: `alJuego`/`deJuego` traducen «ata» y «gonk» a los nombres de montura del juego («atacama» y «gonkoken»).
- La cámara de la derrota está en `../derrota_inmodule.js`: mide el cartel y la tabla y deja al T-Rex y al corredor centrados entre los dos.
