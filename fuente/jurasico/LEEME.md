# Diseño jurásico (26-dic, aprobado por el dueño)

Inicio con portal y todas las pantallas nuevas, hechas con piezas de Blender. `split.py` copia esta carpeta a `www/jur/` y
`patch.py` (paso 79) agrega el marco (`marco.html`), los estilos y `arranque.js` al juego.

- `arranque.js`: espera a que el juego cargue y enciende el diseño. Si algo falla llama a `drJur.falla()` y vuelven las pantallas anteriores.
- `escena.js`: el inicio en 3D (paisaje, roca, portal, Alan o el dino elegido, ropero, ficha y cofres). Su dibujante solo existe en los menús: se libera al cruzar el portal.
- `puente.js`: mira en qué está el juego (carga, carrera, pausa, derrota, récord, premio, duelo) y abre la pantalla que toca. También el botón Atrás.
- `carrera.js`: marcador y carteles durante la carrera (copian lo que el juego escribe en sus carteles antiguos, que quedan ocultos).
- `pantallas.js`, `pantallas2.js`, `pantallas3.js`: las pantallas. `datos.js` lee la partida; nada se guarda aquí. `iconos.js` cambia emojis por dibujos.
- `estilo.css` viene del prototipo; `juego.css` une el diseño con el juego (capas, toques y pantallas antiguas ocultas).

Reglas: no borrar las pantallas antiguas (sus botones y textos se usan por dentro). El logo va solo en el inicio, sobre el portal.
Al rescatar un dinosaurio se abren juntos correr con él y montarlo (`rescatado()` en `datos.js`).
