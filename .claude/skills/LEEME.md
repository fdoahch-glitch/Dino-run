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

## Skills añadidas el 23-dic-2026

Copiadas sin modificar su contenido; se leyeron enteras antes de instalarlas. No piden cuentas ni claves.

| Guía | Para qué | Origen (commit) |
|---|---|---|
| `skill-optimizer` | Achicar guías largas para que gasten menos tokens | [jnlei/claude-tools](https://github.com/jnlei/claude-tools) (`423fb2d`) |
| `context-compression` | Resumir sesiones largas sin perder archivos ni decisiones | [Agent-Skills-for-Context-Engineering](https://github.com/muratcankoylan/Agent-Skills-for-Context-Engineering) (`9f062ca`) |
| `threejs-debug-profiler` | Pantalla negra, errores de render y medir qué hace lento al juego | [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) (`def2d5b`) |
| `threejs-qa-release` | Probar el juego y revisar capturas antes de publicar | mismo repo |
| `threejs-aaa-graphics-builder` | Materiales, luces, cielos y nota visual de 10 categorías | mismo repo |
| `threejs-aaa-vfx-builder` | Efectos: explosiones, escudos, estelas, rayos | mismo repo |
| `game-bosses` | Jefes con ataques que se entienden y se pueden esquivar, y cambios de fase | [MengTo/Skills](https://github.com/MengTo/Skills) (`e822e1e`) |
| `threejs-asset-pipeline` | Achicar modelos GLB con gltf-transform | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills) (`9dd1234`) |
| `blender-pbr-materials` | Materiales en Blender: roca, metal, óxido, desgaste, polvo y calcomanías | [el4cteo/blender-skills](https://github.com/el4cteo/blender-skills) (`04fbfe6`) |
| `blender-core` | Base que necesita la anterior: ejecutar Blender y cambios de su API | mismo repo |
| `texture-3d-game-landscapes` | Suelos con transiciones naturales y sin repetición visible | [MengTo/Skills](https://github.com/MengTo/Skills) (`e822e1e`) |
| `threejs-gameplay-systems` | Ritmo y dificultad (ver "Endless runner" en `references/genre-design.md`) y sensación de juego | [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) (`def2d5b`) |

Licencia MIT en todas. El `LICENSE` está en cada carpeta, salvo en `skill-optimizer`: su repo
declara MIT en `plugin.json` (autor "ClaudeSmith"), pero no trae el texto de la licencia.

**Al usarlas en Dino Run:**
- Mandan las leyes de `AGENTS.md`. Estas guías aconsejan bajar DPR, sombras, MSAA o efectos en
  celular (hasta 1,25×): **no se aplica aquí**. La resolución nunca baja de 1,5×.
- Las de gráficos apuntan a three `^0.184`. El kit `vfx-kit/` compila con los tipos de r186, pero está en
  TypeScript: hay que pasarlo a JavaScript para usarlo en `fuente/`.
- Nombran skills hermanas que no se instalaron (`threejs-game-director`,
  `threejs-game-ui-designer` y los generadores 3D, de imagen y de audio). Usa `game-feel`,
  `game-ui-ux` y `create-game-assets` en su lugar, y no busques claves de API.
- El inspector de `threejs-qa-release` necesita `@playwright/test` y `pngjs`, instalados fuera del repo.
  Úsalo sin `--manifest`, porque ese formato lo explica una skill no instalada.
- `threejs-asset-pipeline` apunta a three r188 y su comando `optimize` recorta texturas y simplifica mallas
  por defecto. Aquí no se baja la calidad: usa `--simplify false`, no achiques texturas, guarda el original
  y compara capturas. Antes de comprimir, comprueba que el juego cargue ese formato.
- `game-bosses` usa un duelo cuerpo a cuerpo como ejemplo: toma el método, no sus números.
- `skill-optimizer` aconseja descripciones largas, pero la descripción se carga siempre: mantenlas cortas.
- De `context-compression` no se copió el script de ejemplo: solo simula una evaluación.
- `blender-pbr-materials` y `blender-core` declaran Blender 5.2/5.3 y aquí se usa el módulo `bpy` 5.0.1 o 5.1.2.
  Con `bpy` 5.1.2 se probaron `build_pbr_material`, `smart_material`, `decal` y `env_report`, y funcionan.
  Su lanzador `run_in_blender.py` necesita el programa Blender instalado; con el módulo `bpy`, importa el
  script y llama a `run(...)`. Lo marcado como 5.2 o 5.3 en sus guías no sirve en 5.1.
- El desgaste de `smart_material` es procedural y no viaja al GLB: hay que hornearlo (textura o color de vértice).
- `blender-core` nombra muchas skills `blender-*` que no se instalaron (hornear, exportar, clima…).
- `texture-3d-game-landscapes`: no cambies el estilo del suelo ya aprobado por el dueño sin mostrarle antes.
- De `threejs-gameplay-systems` no se copió la plantilla de juego nuevo (`scripts/` y `assets/`): ignora su sección
  "Start here". No agregues motor de física: para un corredor, la propia guía recomienda colisión propia.

Para actualizarlas: volver a copiar las mismas carpetas desde el repo de origen y anotar aquí el
commit nuevo.
