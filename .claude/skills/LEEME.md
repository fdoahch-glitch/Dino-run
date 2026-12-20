# Guías de desarrollo de juegos para IA

Estas carpetas son **guías ("skills") que leen las IA** (Claude, ChatGPT, Codex, Gemini, Cursor…)
antes de ayudar con Dino Run. No son parte del juego: no entran en `www/`, ni en el APK, ni en
`sitio.zip`, y cambiarlas no compila nada.

Origen: [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)
(commit `88cd631`, 13-dic-2026; las 10 guías de jefes, comportamiento y progresión, commit `4a1a306`, 20-dic-2026), © 2026 Abhishek Barali y colaboradores, licencia **Apache-2.0**
(ver `LICENSE` y `NOTICE` en esta carpeta). Se copiaron sin modificar; solo se eligieron las que
sirven para un juego three.js con modelos de Blender en celular. Están en inglés.

| Guía | Para qué |
|---|---|
| `threejs-scene-setup` | Escena, cámara, renderer, bucle, resize |
| `threejs-gltf-loading` | Cargar GLB de Blender, animaciones, compresión |
| `threejs-materials-lighting` | Materiales, luces, sombras, color |
| `shader-programming` | Shaders y efectos de post-proceso |
| `performance-optimization` | Medir y quitar cuellos de botella (CPU/GPU/memoria) |
| `camera-systems` | Cámara que sigue al corredor, sacudidas, encuadre |
| `input-systems` | Toques, deslizar, buffer de salto, accesibilidad |
| `game-feel` | "Jugo": impactos, pausas, partículas, respuesta |
| `game-ui-ux` | Menús, HUD, botones táctiles, flujo de pantallas |
| `procedural-gen` | Generar pista, obstáculos y escenario con semillas y ruido |
| `create-game-assets` | Dirección de arte y producción de modelos/imágenes coherentes |
| `save-systems` | Guardar progreso, versiones y migración de datos |
| `game-ai` | Comportamiento de enemigos y jefes: máquinas de estados, percepción, fases |
| `ai-behavior-trees-utility-ai` | Árboles de comportamiento y IA por utilidad: qué ataque usa el jefe y cuándo |
| `level-design` | Ritmo y dificultad de cada mundo; que siempre quede un carril libre |
| `physics-tuning` | Trayectorias de proyectiles, colisiones y golpes que se sienten justos |
| `audio-design` | Rugidos, avisos de ataque y sonidos de golpe |
| `dialogue-systems` | Escenas cortas de cada guardián (motivo, prisioneros, calma final) |
| `platformer` | Peligros, saltos y puntos de control |
| `roguelike` | Estructura de cada carrera y progreso entre carreras |
| `tower-defense` | Oleadas: cuántos atacantes por ronda y su curva |
| `rpg` | Fórmulas de daño y vida de los jefes, curvas de progreso |

Para actualizarlas: volver a copiar las mismas carpetas desde el repo de origen y anotar aquí el
commit nuevo.
