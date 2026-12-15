# PROGRESO de "Toqui 2.0" (Mundo 3 en Blender)

> **ChatGPT: lee este archivo y `PROMPT_CHATGPT.md` COMPLETOS al empezar cada sesión.**
> Haz solo la **primera casilla sin marcar**. Márcala `- [x]` solo si se cumplió su "Listo cuando"
> y lo comprobaste. Después agrega tu entrada en la **Bitácora** (al final) y haz commit + push
> en la rama `chatgpt/toqui-2-0`. Nunca borres entradas viejas de la bitácora.

## Casillas

### 0. Preparación
- [x] **0.1 Leer.** Lee los 7 archivos de la lista de `PROMPT_CHATGPT.md`.
  Listo cuando: escribiste en la bitácora un resumen de 10 líneas de cómo funciona Atacama 2.0
  (kit → GLB → módulo → patch → tarjeta) y de la regla anti-pegado.
- [ ] **0.2 Rama y entorno.** Crea la rama `chatgpt/toqui-2-0` desde `main`. Instala `bpy==5.0.1`
  y Playwright. Arma el juego (comandos de `PROMPT_CHATGPT.md`).
  Listo cuando: `patch.py` termina en `ok` y `jugar.js` con `WORLD=2` saca capturas en estado `play`.

### 1. Inventario del Mundo 3 clásico
- [ ] **1.1 Capturas.** Juega el Mundo 3 clásico (`drM4:"0"`), 6 capturas.
  Listo cuando: están en `fuente/mundo4/referencia/` y anotaste `calls` y `tri` en la bitácora.
- [ ] **1.2 Inventario.** En la consola, con el Mundo 3 activo, recorre `drGet().sc` (tipo, geometría,
  color, cuántas instancias). Escribe `fuente/mundo4/INVENTARIO.md` con la tabla
  "en el original → nombre en el kit" (como la del paso 1 de la guía de Atacama) y los colores
  medidos en píxeles de las capturas (pista, pasto, cerros, nieve, pinos, árbol seco, rocas).
  Listo cuando: cada cosa visible en las capturas tiene su fila y su modelo con nombre.

### 2. Kit en Blender (`fuente/mundo4/blender/`)
- [ ] **2.1 Copia que funciona.** Copia `kit_atacama2.py`, `tex_atacama.py` y `preview.py` a
  `kit_toqui2.py`, `tex_toqui.py`, `preview.py`; cambia nombres de salida a `toqui2_kit`.
  Listo cuando: corre sin errores y sale `/tmp/m4/toqui2_kit.glb`.
- [ ] **2.2 Suelo y pista.** Tramo de 24 m: pista de piedra clara con huellas/adoquines, pasto a los
  lados, texturas horneadas en `tex_toqui.py`. `ground_h()` definido.
  Listo cuando: la lámina de `preview.py` muestra la pista parecida a `referencia/`.
- [ ] **2.3 Cerros.** Cerros verdes cónicos con franjas y gorro de nieve, pradera verde al pie.
  Listo cuando: se ven en la lámina y se parecen a los del clásico.
- [ ] **2.4 Árboles, rocas y plantas.** Pinos, árbol seco sin hojas, rocas gris azuladas, matas de pasto
  y lo demás del inventario. Listo cuando: cada fila del inventario tiene su modelo en la lámina.
- [ ] **2.5 Obstáculos y monedas.** `obst_tronco`, `obst_roca`, `obst_tocon` (= fósil real, reusar
  `fosil()` de `kit_aysen2.py`) y `moneda_dino` (reusar el de Aysén 2.0).
  Listo cuando: están en la lámina y el GLB pesa menos de 2,5 MB.
- [ ] **2.6 Entregar kit.** Copia el GLB a `fuente/mundo4/toqui2_kit.glb` y la lámina a
  `fuente/mundo4/referencia/lamina_kit.jpg`. Listo cuando: ambos están en el commit.

### 3. Módulo del juego (`fuente/mundo4/toqui2.js`)
- [ ] **3.1 Copia adaptada.** Copia `atacama2.js` y cambia: `drM3`→`drM4`, `WIN:1`→`WIN:2`,
  `localStorage drM3`→`drM4`, `drM3Step`→`drM4Step`, `drMundo3Kit`→`drMundo4Kit`, materiales y nombres
  del kit. Se activa solo si `want`, `WIN===2` y Aysén 2.0 y Atacama 2.0 están apagados.
  Listo cuando: el juego carga sin errores en consola.
- [ ] **3.2 Reparto.** `RULES` con los modelos del kit; `gH()` idéntica a `ground_h()` del kit.
  Listo cuando: en una captura no hay objetos flotando ni enterrados.
- [ ] **3.3 Obstáculos y monedas.** Modelos de Blender como hijos de los originales (misma colisión).
  Listo cuando: captura con obstáculo y moneda dino visibles, y chocar sigue funcionando igual.
- [ ] **3.4 Anti-pegado.** Aplica el paso 6 de la guía de Atacama: apagar lo clásico solo durante
  `R.render` y restaurar en `finally`; grupo con `sc.add`/`remove`; instancias sin usar con escala 0 y
  `count` 0. Listo cuando: el código lo hace así (sin guardar `visible` entre cuadros).

### 4. Integración
- [ ] **4.1 patch.py paso 47.** Al final: `drM4Step(ds)` junto a `drM3Step`, embeber kit y módulo.
  Listo cuando: `patch.py` termina en `ok` y `window.drM4` existe en el juego.
- [ ] **4.2 Tarjeta.** En `interfaz.js` tarjeta "MUNDO 3 · 2.0 / Toqui 2.0" bajo la de Atacama 2.0.
  Las tarjetas clásicas, la de Aysén 2.0 y la de Atacama 2.0 también apagan `drM4`; la de Toqui 2.0
  apaga `drM2` y `drM3`. Listo cuando: tocando la tarjeta real en Mundos entras a Toqui 2.0.

### 5. Calibrar y probar
- [ ] **5.1 Color.** Ajusta los multiplicadores `CAL` por material midiendo píxeles contra el clásico
  (paso 4 de la guía). No toques la niebla. Listo cuando: imagen lado a lado clásico vs 2.0 en
  `fuente/mundo4/referencia/comparacion.jpg` y los colores se parecen.
- [ ] **5.2 Rendimiento.** Listo cuando: en todas las capturas `calls` ≤ 72 y `tri` ≤ 390 000.
- [ ] **5.3 Nada pegado.** Juega Toqui 2.0, apágalo a mitad de carrera, entra al Mundo 3 clásico y luego
  a los Mundos 1, 2, 4 y 5. Prueba también Aysén 2.0 y Atacama 2.0.
  Listo cuando: ninguna captura muestra objetos de otro mundo y los clásicos se ven igual que antes.
- [ ] **5.4 Revisión final.** Repasa las 9 reglas de `PROMPT_CHATGPT.md` una por una.
  Listo cuando: escribiste en la bitácora "regla N: cumple porque…" para las 9.

### 6. Publicar
- [ ] **6.1 www.** `python3 /tmp/dr/build/split.py /tmp/dr/out.html /tmp/www` y copia a `www/`.
  Si aparece `js/drLogo3D.js` y su etiqueta en `index.html`, quítalos.
  Listo cuando: `git diff --stat www/` solo cambia lo esperado.
- [ ] **6.2 PR.** PR de `chatgpt/toqui-2-0` a `main` con capturas y medidas. **No lo fusiones.**
  Listo cuando: el PR existe y el enlace está en la bitácora. La dueña lo prueba en su teléfono.


### Resumen técnico de Atacama 2.0 (lectura 0.1)
1. Blender genera la geometría procedural con `bpy`; los modelos se nombran para que el juego los encuentre por clave.
2. La iluminación se hornea en colores de vértice mediante oclusión ambiental y sombras propias.
3. `tex_atacama.py` crea las texturas procedurales de arena y dunas con nodos y las hornea en Cycles.
4. `kit_atacama2.py` reúne suelo, pista, cerros, vegetación, rocas, obstáculos y moneda en un GLB.
5. `atacama2.js` carga el GLB embebido, crea materiales e instancias y repite tramos de 24 m.
6. La función `gH()` del módulo debe reproducir exactamente `ground_h()` del kit para apoyar correctamente los objetos.
7. Las reglas `RULES` distribuyen modelos; obstáculos y moneda cambian solo su representación, conservando las colisiones y lógica originales.
8. El paso 46 de `patch.py` conecta `drM3Step(ds)` al avance del escenario e inserta el GLB y el módulo en el HTML.
9. `interfaz.js` agrega la tarjeta Atacama 2.0 y desactiva Aysén 2.0 al seleccionarla; las tarjetas clásicas apagan ambos modos.
10. Regla anti-pegado: nunca guardar `visible` entre cuadros; ocultar lo clásico solo dentro de `R.render`, restaurar en `finally`, agregar/quitar el grupo de la escena y dejar instancias vacías con escala 0 y `count=0`.

## Bitácora

- 2026-12-14 · (Claude) Se creó este plan. Capturas del Mundo 3 clásico en `referencia/`
  (medido: 49-65 llamadas, ~275 mil triángulos). El original del juego quedó en `fuente/original/`
  para poder armarlo sin los archivos del proyecto.

- 2026-12-14 · Casilla 0.1 · Leídos los 7 archivos indicados: guía, módulo Atacama, kit Blender, texturas, kit Aysén (fósil y moneda), pasos 45–46 de `patch.py` y tarjetas de `interfaz.js`. Documentado arriba el flujo kit → GLB → módulo → patch → tarjeta y la protección anti-pegado. Archivos tocados: solo `fuente/mundo4/PROGRESO.md`. Comprobación: inspección de los archivos del repositorio en GitHub y contraste de nombres/rutas/funciones entre ellos; no se ejecutó Blender ni el juego en esta casilla. Siguiente: 0.2 (rama y entorno, armado y prueba).
- 2026-12-14 · Casilla 0.2 · Confirmé que existe `chatgpt/toqui-2-0` creada desde `main` y que el plan apunta al commit base actual. No pude completar la instalación de `bpy==5.0.1` ni Playwright, ni ejecutar `patch.py` o `jugar.js`: esta sesión dispone de acceso al repositorio GitHub, pero no de un entorno de ejecución conectado a ese checkout para correr Python/Blender/Node/Chromium. Por la regla del prompt no invento resultados ni marco la casilla. Archivos tocados: solo `fuente/mundo4/PROGRESO.md`. Comprobación: lectura del estado de la rama y revisión de los comandos/rutas requeridos; no hay build ni capturas verificadas. Falta ejecutar los comandos del prompt en Codex/entorno de desarrollo con acceso al repo. Siguiente: completar 0.2 allí y continuar solo cuando `patch.py` termine en `ok` y `jugar.js` confirme `state=play`.
