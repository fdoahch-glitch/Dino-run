# Pruebas de vida de la app, batería y red (no entran en el juego)
- `node fuente/pruebas/vida-y-red.js www [caso,caso]`: salir y volver, pausa, revivir, sonido, botón Atrás, memoria, LAN (dos teléfonos simulados con `mock.js`) y online por código. Necesita Playwright (`NODE_PATH=$(npm root -g)`).
- `node fuente/pruebas/largo.js www`: los 5 mundos con salidas al azar; `node fuente/pruebas/cpu.js www 8130`: trabajo por segundo en menú, carrera, pausa y segundo plano.
- `red-android/`: ejecuta el `Lan.java` real con sockets de verdad y las clases de Android simuladas:
  `javac -d /tmp/o -cp json.jar $(find fuente/pruebas/red-android -name '*.java') android/app/src/main/java/cl/atrapacuentos/dinorun/Lan.java && java -cp /tmp/o:json.jar cl.atrapacuentos.dinorun.Prueba` (json.jar = org.json de Maven).

El duelo se prueba con los casos `lanPista…` (misma pista en los 5 mundos), `lanSalida`, `lanVersion`, `lanVuelve` y `lanColado`.

No miden consumo de batería, temperatura ni FPS: eso solo se ve en un teléfono.
