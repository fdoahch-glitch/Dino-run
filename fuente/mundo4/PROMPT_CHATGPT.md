> **19-dic: Toqui 2.0 ya está hecho** (no lo rehagas con ChatGPT). Lo construyó Claude con el diseño que aprobó la dueña
> (concepto con base científica de la Formación Toqui: pista de arenisca con huellas, río a la izquierda, mesetas de estratos,
> volcán lejano con ceniza, pinos/araucarias/cicadáceas). Archivos: `fuente/mundo4/blender/kit_toqui2.py` + `tex_toqui.py` →
> `toqui2_kit.glb`, `toqui2.js` (`window.drM4`), patch paso 47 y tarjeta `wM4`. Este archivo queda solo como historial.

# Prompt para ChatGPT: "Toqui 2.0" (Mundo 3 de Dino Run rehecho en Blender)

> **ChatGPT: lee este archivo y `fuente/mundo4/PROGRESO.md` COMPLETOS al empezar CADA sesión,
> y cada vez que la dueña te diga "sigue". Tu memoria es corta: lo que no esté escrito en
> PROGRESO.md, no lo recuerdas.**

## El prompt (la dueña lo pega en ChatGPT)

```
Eres el programador de Dino Run. Repo: github.com/fdoahch-glitch/dino-run (rama main).
Tarea: hacer "Toqui 2.0", la versión 2.0 del Mundo 3 (Valle del Toqui), con todo el escenario
modelado en Blender, igual que ya se hizo Aysén 2.0 (Mundo 1) y Atacama 2.0 (Mundo 2).

Tu memoria es corta, así que la memoria del trabajo vive en el repo. Cada vez que empieces
o que yo te diga "sigue":
1. Lee COMPLETOS fuente/mundo4/PROMPT_CHATGPT.md y fuente/mundo4/PROGRESO.md.
2. Haz SOLO la primera casilla sin marcar (- [ ]) de PROGRESO.md. Una por vez.
3. Comprueba su "Listo cuando". Si se cumple, cámbiala a - [x]. Si no, déjala sin marcar.
4. Agrega AL FINAL de PROGRESO.md una entrada de bitácora: fecha, casilla, qué hiciste,
   archivos tocados, cómo lo comprobaste, qué falló o falta.
5. Haz commit y push en la rama chatgpt/toqui-2-0 (nunca en main).
6. Respóndeme en español, corto: qué hiciste, cómo lo comprobaste y cuál es la siguiente casilla.
Cumple siempre las reglas de PROMPT_CHATGPT.md. Si una regla choca con lo que harías, gana la regla.
Si no puedes ejecutar código (Blender, Python, Node), dímelo al tiro en vez de inventar resultados.
```

Para trabajar de verdad ChatGPT necesita poder **correr código y escribir en el repo**: usar
**Codex** (chatgpt.com/codex) conectado a GitHub, con acceso a internet en el entorno para instalar
`bpy` y Playwright. En un chat normal de ChatGPT solo puede leer y proponer.

## Reglas que no se rompen

1. **Fiel al original.** Toqui 2.0 es el MISMO Mundo 3 clásico (colores, cerros, árboles, pista,
   cielo), rehecho con modelos 3D mejores. No inventes otro estilo. Nada nuevo sin preguntarle antes
   a la dueña. Ojo: la tarjeta dice "Volcanes, ceniza y un río jurásico", pero el mundo clásico NO
   muestra volcanes: si quieres agregarlos, primero pregunta.
2. **Los mundos clásicos no se tocan**, ni Aysén 2.0 ni Atacama 2.0. Toqui 2.0 va aparte, con su
   tarjeta en Mundos, y usa las mismas reglas, obstáculos, jefe y premios del Mundo 3 clásico.
3. **Todo en Blender.** Geometría por código (bpy) exportada a GLB. Sin imágenes de fondo ni
   panoramas. Texturas horneadas en Blender desde nodos.
4. **60 FPS sin bajar calidad.** Prohibido bajar resolución, sombras, antialias o el tope de 60.
   InstancedMesh (1 llamada por modelo), pocos triángulos. Tope: **72 llamadas y 390 mil triángulos**
   (el Mundo 3 clásico mide 49-65 llamadas y ~275 mil triángulos).
5. **Nada pegado en pantalla.** Seguir el paso 6 de `fuente/mundo3/GUIA_PASO_A_PASO.md` al pie de la letra.
6. **Monedas con dinosaurio** (moneda dorada con dino de cuello largo, como Aysén 2.0) y
   **fósiles reales** (costillas, columna, amonite) en el obstáculo tocón.
7. **Nada de prototipos a medias.** No se entrega hasta que todo PROGRESO.md esté marcado y probado
   con capturas jugando.
8. **No fusiones a main.** Abres el PR; la dueña lo prueba y decide.
9. **No toques** `android/`, `.github/`, `fuente/original/` ni `ajustes_usuario.json`.

## Datos fijos (para no adivinar)

| Cosa | Valor |
|---|---|
| Nombre | Toqui 2.0 |
| Mundo clásico | índice `WIN = 2` (Mundo 3, "Valle del Toqui") |
| Carpeta | `fuente/mundo4/` (mundo2 = Aysén 2.0, mundo3 = Atacama 2.0) |
| Kit Blender | `fuente/mundo4/blender/kit_toqui2.py` (+ `tex_toqui.py`, `preview.py`) → `fuente/mundo4/toqui2_kit.glb` |
| Módulo del juego | `fuente/mundo4/toqui2.js` → `window.drM4`, `localStorage.drM4`, `WIN:2`, `window.drM4Step(ds)` |
| GLB embebido | `<script id="drMundo4Kit">`, módulo `<script id="drMundo4JS">` |
| patch.py | nuevo **paso 47**, al final, copiando el estilo del paso 46 |
| Tarjeta | en `fuente/interfaz.js`, clase `kWd2 w3 wM4`, texto "MUNDO 3 · 2.0" / "Toqui 2.0" / "El valle rehecho en Blender." |
| Original del juego | `fuente/original/Elgrandinorun_pista_HD.html` + `Alan_Principal_liviano.glb` + `Pterodactilo_liviano.glb` |
| Capturas del clásico | `fuente/mundo4/referencia/clasico_toqui_*.jpg` |
| Colores del clásico (`WD[2]`) | cielo día `#9fcbe2`, noche `#16222c`, pasto `#5f7d3e` (`#74964c #4a6630 #688a44 #3c5527`), objetos `#9a9484`, tronco `#6a5238`, clima `wx:[1,2]` |

Lo que se ve en el clásico (capturas en `referencia/`): pista clara de piedra con huellas/adoquines,
cerros verdes cónicos con franjas y **gorro de nieve**, pradera verde brillante al fondo, pinos
azulados por la bruma, árboles secos sin hojas, rocas gris azuladas, matas de pasto. Confirmar todo
en la casilla 1.2 recorriendo `drGet().sc`.

## Archivos que tienes que leer (en este orden)

1. `fuente/mundo4/PROGRESO.md` (qué sigue).
2. `fuente/mundo3/GUIA_PASO_A_PASO.md` (cómo se hizo Atacama 2.0, pasos 1 a 9).
3. `fuente/mundo3/atacama2.js` (el módulo que vas a copiar y adaptar).
4. `fuente/mundo3/blender/kit_atacama2.py` y `tex_atacama.py` (el kit que vas a copiar y adaptar).
5. `fuente/mundo2/blender/kit_aysen2.py`: función `fosil()` y el modelo `moneda_dino` (reutilizar).
6. `fuente/patch.py`: pasos 45 y 46 (al final del archivo).
7. `fuente/interfaz.js`: busca `wM2` y `wM3` (las tarjetas de los mundos 2.0).

## Comandos

```
# Blender como módulo (una vez)
python3.11 -m venv /tmp/bv && /tmp/bv/bin/pip install bpy==5.0.1
# Playwright (una vez)
npm i -g playwright && npx playwright install chromium

# Armar el juego (cada vez que cambies algo)
mkdir -p /tmp/dr/src /tmp/dr/glb
cp fuente/original/Elgrandinorun_pista_HD.html /tmp/dr/src/
cp fuente/original/Alan_Principal_liviano.glb /tmp/dr/glb/f_alan_principal.glb
cp fuente/original/Pterodactilo_liviano.glb /tmp/dr/glb/f_ptero.glb
rm -rf /tmp/dr/build && cp -r fuente /tmp/dr/build
(cd /tmp/dr && python3 build/patch.py /tmp/dr/out.html build/ajustes_usuario.json)   # ~40 s, termina en "ok"

# Jugar y sacar capturas (WORLD=2 es el Mundo 3)
NODE_PATH=$(npm root -g) LS='{"drM2":"0","drM3":"0","drM4":"1"}' WORLD=2 N=6 DT=2500 OUT=/tmp/t4 node fuente/mundo3/pruebas/jugar.js
# Para el clásico: drM4 = "0". Cada línea "shot" muestra calls y tri.

# Kit
/tmp/bv/bin/python fuente/mundo4/blender/kit_toqui2.py /tmp/m4
/tmp/bv/bin/python fuente/mundo4/blender/preview.py /tmp/m4/toqui2_kit.blend /tmp/m4/lamina.png
```
