# Razones para volver: misiones, racha, cofres y temporadas
- `regreso.js`: calendario, premios y la pantalla **Misiones** (Hoy, Semana, Temporada). `patch.py` paso 75.
- `explorador.js`: **Objetos especiales** (Mi Colección), los cofres que se abren en 3D y la **libreta de campo** donde el jugador escribe.
- `regreso_inmodule.js`: lo que pasa en la carrera (estela, metros sin perder corazones y el objeto de los eventos con fecha).
- **Temporada 1, El Explorador**: 20 niveles, 9 objetos en la pista de premios y 7 que solo salen en cofres. Termina en la fecha `economia.regreso.temporada1` de `cfg.js`; después siguen las estaciones de Chile, de unos tres meses. **Si el lanzamiento cambia de fecha, hay que mover ese día.**
- **Eventos con fecha**: apagados (`economia.regreso.eventos: 0`). Con `1` se encienden.
- Blender: `python blender/kit_explorador.py explorador_kit.glb /tmp/ico` (cofres y objetos), `python blender/kit_regreso.py regreso_kit.glb /tmp/ico` (eventos) y `python blender/empaca.py /tmp/ico iconos.js`.
- Reglas: ningún premio da vidas ni corazones, todo es gratis y nada necesita servidor (usa la fecha del teléfono). Los cofres ganados se guardan sin abrir; su contenido sale de una semilla fija.
- En el modo prueba todos los objetos se ven abiertos y «Probar» muestra cómo se abre un cofre sin entregar premios.
- Para probar otra fecha en la consola: `window.drAhora=()=>new Date(2027,8,15)` y después `drOpenMis("t")`. Ganchos: `window.drRegreso`, `window.drExp`.

## Fósiles y piezas especiales: cómo se ganan
- **Fósiles 🦴**: en la pista, en los cofres (Arenisca 1, Ammonites 3, Depredador 6) y venciendo guardianes (3 la primera vez, 1 después: `jefeFosiles`).
- **Piezas**: con fragmentos 🧩 (las 3 misiones del día dan 1, el cofre de la semana 2; 6 arman una: `fragmentos`), con puntaje, en los cofres, en la pista o compradas con fósiles. Con las 10 completas, cada pieza armada da 2 🌟.
- La explicación para el jugador está en `interfaz.js` (`comoFosil`, `comoPieza`).
