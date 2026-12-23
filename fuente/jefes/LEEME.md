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
