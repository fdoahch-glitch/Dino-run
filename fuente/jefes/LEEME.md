# Proyecto de jefes · Jefe final del Mundo 1: "Pterodáctilo de Fuego"

Rama aparte: todavía **no** se incorpora al juego principal.

- `ptero_jefe_final.glb` (v3): el modelo que Meshy generó desde la imagen del usuario (`jefe_meshy_original.glb`, solo geometría, 20 mil triángulos), pintado, horneado a una textura 2048 con Blender, con 25 huesos y las 5 animaciones. Scripts en `blender_meshy/`.
  (Las versiones 1 y 2, armadas con piezas propias, quedaron en `blender/`, ya no se usan.) Descripción de la v1:
- v1: modelo hecho en Blender a partir del diseño del usuario (pterodáctilo naranja, cresta, boca abierta con dientes, garras).
  25 huesos (raíz, pecho, cuello, cabeza, mandíbula, cola; por lado: hombro, brazo, antebrazo, mano, dedo1, dedo2, muslo, pierna, pie),
  piel horneada en una sola textura 2048 (color + normal, WebP), ~50 mil triángulos, 1 malla = 1 llamada de dibujo.
  Animaciones: `Aleteo` (bucle 0,8 s), `Planear` (bucle 1,6 s), `Rugido` (1,5 s), `Lanzar` (1 s, el fuego sale a los 0,43 s), `Golpe` (0,6 s).
- `bola_fuego.glb`: bola de fuego de Blender (núcleo, llama y halo con colores de vértice).
- `ptero_final.js`: lógica en el juego (patch.py paso 48). El jefe de los huesos no cambia; con 3 victorias sobre él
  (localStorage `drJefeHuesosWins`) el siguiente jefe del Mundo 1 es este, en la misma posición (a ras de pista, z≈22).
  Pruebas: `drJefeFinal.prueba()` (pone el contador en 3), `localStorage.drJefeFinalSiempre="1"`, `drJefeFinal.disparo()`.

## Regenerar con Blender (bpy 5.0.1 en Python 3.11)
    python modelo.py        # piezas → /tmp/ptb/ptero_final_partes.blend
    python horneado.py 2048 # une, UV, hornea color/AO/normal → ptero_final_tex.blend
    python esqueleto.py     # huesos, pesos, animaciones → ptero_final.blend + ptero_jefe_final.glb
    python fuego.py         # bola_fuego.glb
Las rutas de trabajo están en /tmp/ptb (cámbialas si hace falta).

## Orden en el Mundo 1 (19-dic, ya incorporado en la partida)
1. Jefe de los huesos (pequeño) ×3 seguidos, corriendo entre uno y otro (16-22 s).
2. Tras el tercero, tras ~7 s aparece el Pterodáctilo de Fuego (jefe supremo). Solo al vencerlo se da el premio y se desbloquea el Mundo 2.
3. Sube y baja, lanza bolas de fuego; al enfurecerse (mitad de vida) aletea fuerte, vuela un viento de hojas y lanza dos bolas.
Pruebas: `drJefeFinalSiempre="1"` (solo el gigante), `drJefeFinal.disparo()`, `.estado()`, `.acelerar(t)`.

## Estructura uniforme de jefes (21-dic, todos los mundos)
1. **Atacantes de cada mundo** (`vanguardia.js`, `window.drVanguardia`): los secuaces del jefe (su modelo pequeño, con esqueleto) vienen DE FRENTE corriendo hacia el jugador; en Atacama son pterodáctilos que vuelan bajo. Primero salen sueltos durante la carrera (desde el 22 % del camino al jefe) y, en los metros del jefe, en una oleada: Fácil 6, Medio 8, Difícil 10, Extremo 12. No se vencen: los que corren se saltan o se esquivan cambiando de carril; los pterodáctilos se pasan agachado o por otro carril. Siempre queda un carril libre. La oleada la lanza `mejoras_inmodule.js` (`drVanguardia.run(pos, arranca)`) y al terminar llama a los 3 desafíos (mini jefes) y al jefe. Orden de un mundo: elementos de la pista → atacantes → 3 desafíos → jefe.
2. Los 3 mini jefes de cada mundo (sin cambios).
3. El jefe real, ~1,5× más grande que antes y un poco más lejos para que quepa en pantalla.
- Objetos que se recogen para atacar (huevos de agua, arpones, huesos, cristales): 1,8× en la pista (`drBossAPI.put2` en patch.py) y 2-3× al lanzarlos.
- Fácil: durante todo el encuentro con el jefe, filas de obstáculos 2,4× más separadas (`drBossRelax`, patch.py paso 58b).
- El T-Rex que persigue no sale mientras dura el encuentro con los jefes.
- Pruebas: `drVanguardia.prueba()`, `drVanguardia.estado()`, `drVanguardiaOff=true` la apaga.

## Encuentro completo (23-dic): atacantes → 3 mini jefes → jefe máximo con entrada propia
- **Atacantes** (`vanguardia.js`): desde el 12 % del camino al jefe, en la oleada y también **entre un jefe y otro** (cada jefe expone `entre()`). Son los modelos `*_mini.glb`/`arbol_chico.glb`. **24-dic:** miden 4,4-4,5 m (los pterodáctilos, 5 m de envergadura), llevan contorno y borde de luz (`contorno`, `drBorde`) y nunca superan los arcos (5,1 m): se barren por debajo (`drBajoArco`) y siguen corriendo. Ya no se saltan: hay que cambiar de carril, y el de al lado siempre está libre. El Guardián de Roca menor corre agazapado (4,9 m) y también se barre.
- **Metas antes del guardián** (`metas_inmodule.js`, `cfg.js` → `economia.metasJefe`): metros, huevos, saltos y esquives en la misma carrera. Reemplazan a `jefeMetros`, que queda para los duelos.
- **Mini jefes**: ya no usan el modelo de los atacantes. Son una copia del jefe (`window.drCopiaJefe(escena, tinte)`: misma geometría y texturas, material propio) de ~7 m, a 22 m de Alan. En Atacama, el pterodáctilo del bosque 2,2× más grande.
- Entre mini jefes se corre 14-22 s; antes del jefe máximo, 24 s.
- **Jefe máximo** (14,6-16 m; pterodáctilo 17 m de ala a ala): `entrada_inmodule.js` (`window.drEntrada`, patch.py paso 71): temblor 1,7 s → pausa con cámara cercana, rugido y nombre 3,6 s (se salta con un toque desde 0,8 s) → vuelve la cámara, pista despejada e invencible 1,6 s.
- **Derrota del jefe máximo**: `drEntrada.derrota({g,h,ancho,foco,nombre,color,mundo})`, llamada desde el `win()` de cada gigante: juego en pausa y cámara cercana 4,6 s mientras el jefe se deshace en 150 piezas de su mundo (Hornitos rocas y brasas, Atacama brasas, Toqui hojas, Loma Koken agua, Cerro Guido piedras; una sola llamada de dibujo, preparadas durante la entrada) → `window.drVictoria` (`progreso_ui.js`): pantalla "¡VICTORIA!" con el dino liberado y los premios, espera el botón → sigue la carrera. Las piezas van dentro de un `Group`: cada mundo oculta los `InstancedMesh` ajenos que cuelgan directo de la escena. La pelea final del T-Rex todavía no usa esta entrada ni esta derrota.
- Sonido: definir `window.drRugido(nombre)` reemplaza el rugido provisional hecho con código.
- `mejoras_inmodule.js` (`guardian`): el T-Rex que persigue ya no aparece durante el encuentro; antes, al irse, daba al jefe por escapado y se perdía el premio.
