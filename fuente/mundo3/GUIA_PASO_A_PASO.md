# Guía paso a paso: hacer un mundo "2.0" de Dino Run en Blender

Esta guía es para cualquier IA (ChatGPT, Claude u otra) o persona que tenga que rehacer uno de los
mundos clásicos de Dino Run con **todo el escenario modelado en Blender**. Está escrita con el
ejemplo real de **Atacama 2.0** (Mundo 2, desierto), que ya está hecho y probado en esta carpeta.
Síguela en orden y no te saltes pasos: la dueña del juego no quiere prototipos ni cosas a medias.

## Reglas que no se rompen

1. **Fiel al original.** Un mundo 2.0 es el MISMO mundo clásico (colores, estilo, objetos, cerros,
   cielo, sol), rehecho con modelos 3D de mejor calidad. No inventes otro estilo ni cambies lo que la
   dueña ya aprobó. Si quieres agregar algo nuevo, pregúntale antes.
2. **Aparte.** Los 5 mundos clásicos no se tocan. El mundo 2.0 se activa solo desde su propia tarjeta
   en la pantalla Mundos y usa las mismas reglas, obstáculos, jefe y premios del mundo clásico.
3. **Sin imágenes de fondo.** Todo es geometría 3D hecha por código en Blender (bpy) y exportada a GLB.
   Las texturas se hornean en Blender desde nodos procedurales.
4. **60 FPS y sin bajar calidad.** No bajes resolución, sombras ni antialias del juego para ganar
   rendimiento. Usa InstancedMesh (1 llamada de dibujo por modelo) y pocos triángulos por objeto.
   Referencia medida: clásico 30-54 llamadas y ~150 mil triángulos; Atacama 2.0 35-70 y ~240 mil;
   Aysén 2.0 53-72 y ~390 mil. No pases de lo de Aysén 2.0.
5. **Nada pegado en pantalla.** Ver el paso 6: es el error del "árbol en medio de la pista".
6. **Monedas legibles** (moneda dorada con dinosaurio de cuello largo) y **fósiles reales**
   (costillas, columna, amonite), como en Aysén 2.0.
7. **Terminado y probado** con capturas jugando antes de pedir aprobación. Luego PR, y se fusiona
   cuando la dueña aprueba; así la app lo baja con el botón ⟳ Actualización.

## Paso 1. Mirar el mundo original y hacer el inventario

Arma el juego (paso 8) y juega el mundo clásico con `pruebas/jugar.js` sacando varias capturas.
Anota todo lo que se ve y sus colores. Para el Mundo 2 salió esto:

| En el original | En Atacama 2.0 (nombre en el kit) |
|---|---|
| Pista de arena con grietas rojizas | `pista_arena` + textura `arena` |
| Arena clara a los lados con manchas | `pista_dunas`, `pista_dunas_far` + textura `duna` |
| Hileras de matas de pasto seco en los bordes | `pista_deco` (va con el tramo) y `mata_seca` |
| Cerros puntiagudos con franjas café y gorro de arena | `cerro_1`, `cerro_2`, `cerro_3` |
| Pradera verde al pie de los cerros | pie verde de los cerros + `vega` |
| Rocas cafés redondas y lajas | `roca_1`, `roca_2`, `roca_3`, `roca_laja` |
| Matorral seco rojizo, brotes verdes, florcitas | `matorral`, `brote`, `flores_1`, `flores_2` |
| Obstáculos tronco / roca / tocón | `obst_tronco` (seco), `obst_roca`, `obst_tocon` (= fósil real) |
| Monedas | `moneda_dino` |
| Cielo, sol y bruma | se dejan los del juego (no se reemplazan) |

Para saber qué objetos tiene la escena clásica, en la consola del juego recorre `drGet().sc`
(tipo, geometría, color, cuántas instancias). Así se ve qué hay que esconder y qué no.

## Paso 2. El kit en Blender (`blender/kit_atacama2.py`)

- Instala Blender como módulo de Python: `python3.11 -m venv /tmp/bv && /tmp/bv/bin/pip install bpy==5.0.1`.
- Corre: `/tmp/bv/bin/python blender/kit_atacama2.py /tmp/m3` (unos 12 s; `--fast` para probar).
  Sale `atacama2_kit.glb` (≈2 MB, con las 3 texturas de cerros) y `atacama2_kit.blend`. Copia el `.glb` a `fuente/mundo3/`.
- Cada modelo es una función que devuelve piezas (`tube`, `blob`, `lathe`...) con una función de color
  por vértice. La luz se hornea en los colores de vértice (`bake`: oclusión ambiental + sombra del sol).
- El nombre del objeto en Blender es el nombre que usa el juego (`K.roca_1`, `K.cerro_2`...).
- El suelo es un tramo de 24 m que se repite. Su altura sale de `ground_h(x, y)` y **debe ser igual**
  a `gH()` en `atacama2.js` (si cambias una, cambia la otra).
- Vista previa: `/tmp/bv/bin/python blender/preview.py /tmp/m3/atacama2_kit.blend lamina.png`.

## Paso 3. Texturas horneadas (`blender/tex_atacama.py`)

Arena agrietada (`arena`, 16 × 24 m, se repite a lo largo) y arena de dunas (`duna`, 8 × 8 m, se repite
en los dos sentidos). Se hacen con nodos (ruido, Voronoi) y se hornean con Cycles. Reutiliza el
ayudante de nodos de Aysén 2.0 (`mundo2/blender/kit_texturas.py`) sin modificarlo.

## Paso 4. Colores: calibrar contra la luz del juego (muy importante)

El juego ilumina con luz cálida y su post-proceso sube contraste y saturación: **se come el azul**.
Un color que en Blender se ve bien sale amarillo chillón en el juego. Por eso:

1. Mide píxeles del mundo clásico en una captura (pista, cerros) — son el objetivo.
2. En `atacama2.js` cada material tiene un multiplicador `CAL` (rojo, verde, azul). Se ajusta
   probando valores en vivo (`drM3.mats.arena.color.setRGB(...)`) hasta que los píxeles se parezcan
   al clásico. Valores finales de Atacama: arena `[1.12,1.08,2.0]`, dunas `[1.08,1.02,1.7]`,
   cerros `[1.05,1.0,2.0]`, pradera `[.92,.86,1.5]`, objetos `[1.0,1.08,1.45]`.
3. No cambies la niebla del juego: la bruma es parte del estilo del original.

## Paso 5. El módulo del juego (`atacama2.js`)

- `window.drM3` = estado del mundo: `want` (guardado en `localStorage.drM3`), `on`, `ready`, `WIN:1`.
- Carga el GLB embebido (`<script id="drMundo3Kit">`), arma un `InstancedMesh` por modelo y reparte al
  azar con las reglas de `RULES` (modelo, cantidad por vuelta de 192 m, franja x, escala, sombra).
- `drM3Step(ds)` lo llama el juego en cada avance (lo agrega `patch.py`, paso 46) y mueve tramos y objetos.
- Obstáculos y monedas: se les agrega como hijo el modelo de Blender (misma colisión); el original solo
  se esconde al dibujar.
- Se activa solo si `want` y el juego está en el Mundo 2 (`WIN===1`) y Aysén 2.0 está apagado.

## Paso 6. Regla anti "objeto pegado en pantalla" (el árbol en medio)

El árbol con raíces y mancha rosada que salía en medio de la pista era un objeto del Humedal: el modo
2.0 guardaba "estaba visible" de los objetos clásicos y al salir los volvía a prender todos, aunque el
juego los hubiera apagado entretanto (por ejemplo al cambiar de mundo). Cómo se evita:

1. **Nunca** guardes ni restaures `visible` de objetos del juego entre cuadros.
2. Apaga lo clásico **solo durante el dibujo**: en el envoltorio de `R.render`, `enforce()` apaga y anota
   en una lista; en el `finally` después de dibujar se vuelven a prender exactamente esos.
3. El grupo del mundo 2.0 se **agrega y se quita de la escena** (`sc.add` / `remove`), no solo se oculta.
4. Toda instancia sin colocar tiene matriz de escala 0 y `count` 0.
5. Prueba: corre en el 2.0, apágalo a mitad de carrera (`drM3.setWant(false)` y elegir el mundo clásico)
   y luego entra al Humedal: no debe aparecer nada pegado.

## Paso 7. Tarjeta en Mundos y armado

- `interfaz.js`: tarjeta morada "Atacama 2.0" (clase `wM3`) debajo de la de Aysén 2.0. Las tarjetas
  clásicas apagan los dos modos 2.0; la de Aysén apaga Atacama y la de Atacama apaga Aysén.
- `patch.py` paso 46: avisa a `drM3Step` desde `scenery()` y embebe el kit y el módulo.

## Paso 8. Armar el juego y probar jugando

```
mkdir -p /tmp/dr/src /tmp/dr/glb
cp Elgrandinorun_pista_HD.html /tmp/dr/src/          # original (archivos del proyecto)
cp modelos-optimizados/Alan_Principal_liviano.glb /tmp/dr/glb/f_alan_principal.glb
cp modelos-optimizados/Pterodactilo_liviano.glb /tmp/dr/glb/f_ptero.glb
rm -rf /tmp/dr/build && cp -r fuente /tmp/dr/build
cd /tmp/dr && python3 build/patch.py /tmp/dr/out.html build/ajustes_usuario.json
LS='{"drM2":"0","drM3":"1"}' WORLD=1 N=6 DT=2500 OUT=/tmp/a node fuente/mundo3/pruebas/jugar.js
```

Revisa en las capturas: que se parezca al clásico (ponlas lado a lado), monedas, obstáculos, que no haya
nada pegado, y anota `calls` y `tri`. Prueba también la tarjeta real en Mundos y los cambios de mundo.

## Paso 9. Publicar

1. `python3 build/split.py /tmp/dr/out.html /tmp/www` y copia a `www/` del repo. Si aparece
   `js/drLogo3D.js` y su etiqueta en `index.html`, quítalos (main no los lleva).
2. Rama nueva, commit con `fuente/` y `www/`, PR con capturas, y espera la aprobación de la dueña.
3. Al fusionar a `main`, GitHub Actions compila (`apk.yml`) y publica la versión; en el teléfono se
   actualiza con ⟳ Actualización (inicio o ⚙).
