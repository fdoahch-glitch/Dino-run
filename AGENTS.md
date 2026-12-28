# Instrucciones para asistentes de IA (Claude, ChatGPT, Codex, Gemini, Cursor…)

Dino Run es un juego de carreras en 3D (three.js r186, modelos GLB hechos en Blender) que corre
dentro de una app Android propia (WebView a pantalla completa). Solo versión móvil. Habla en
**español** con el dueño del proyecto.

## Guías de gamedev
En [`.claude/skills/`](.claude/skills/LEEME.md) hay guías de desarrollo de juegos (Apache-2.0,
de awesome-gamedev-agent-skills). **Antes de cambiar el juego, abre la tabla de
`.claude/skills/LEEME.md`, elige las 1-3 guías que tocan la tarea y lee su `SKILL.md`** (y sus
`references/` si hace falta). Claude Code las carga solo; ChatGPT u otras IA deben abrirlas a mano
desde el repositorio. Las guías apuntan a three.js r187: el juego usa r186, así que comprueba
cada API antes de usarla.
También hay skills de ahorro de tokens (`skill-optimizer`, `context-compression`) y de three.js
(`threejs-debug-profiler`, `threejs-qa-release`, `threejs-aaa-graphics-builder`,
`threejs-aaa-vfx-builder`, `threejs-asset-pipeline`) y de jefes (`game-bosses`),
de Blender (`blender-pbr-materials`, `blender-core`), de suelos (`texture-3d-game-landscapes`) y de
jugabilidad (`threejs-gameplay-systems`), con licencia MIT. Lee sus advertencias en `LEEME.md`: algunas aconsejan
bajar la calidad en celular y eso aquí está prohibido.

## Leyes del proyecto (ganan sobre cualquier guía)
- **60 FPS fijos** en el celular. El tope lo pone `fuente/medidor.js`.
  Única excepción: «Desbloquear FPS» (Ajustes > Avanzado), apagado de fábrica, que sigue los Hz de cada pantalla.
- **Prohibido bajar la calidad visual** para ganar rendimiento. Nada de resolución dinámica;
  la resolución interna nunca baja de 1,5×. Si una guía recomienda bajar `pixelRatio`,
  sombras o texturas, no lo apliques: busca otra optimización.
- Antes de un cambio grande, entrega primero un **informe** y espera la aprobación del dueño.
- No edites `www/` a mano: se genera con `fuente/split.py` desde el HTML armado con
  `fuente/patch.py`. Cada cambio en `www/` o `android/` que llega a `main` compila un APK y
  publica una actualización (ver `.github/workflows/apk.yml`).

## Mapa del repo
- `fuente/` – código y scripts con que se arma el juego.
- `fuente/jurasico/` – el diseño jurásico (inicio con portal y todas las pantallas); ver su `LEEME.md`.
- `www/` – el juego listo (generado).
- `android/` – la app nativa (`Juego.java`).
- `.claude/skills/` – guías para IA (no forman parte del juego).
