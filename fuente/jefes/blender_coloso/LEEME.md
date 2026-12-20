# Coloso de Lava (jefe de Hornitos) · Blender
Original: `magma-elemental.glb` que subió la usuaria (800 mil triángulos, 3 texturas 4096, sin huesos). No va en el repo (29 MB):
está en los archivos del proyecto (`jefes/coloso-lava/`).

Con bpy 5.0.1 (`python3.11 -m venv /tmp/bv && /tmp/bv/bin/pip install bpy==5.0.1`):

    # texturas: color 4096 → color.png 2048, normal 2048 y emis.png (solo la lava naranja, sale del color) en /tmp/mg/w/
    /tmp/bv/bin/python 1_aligerar.py 46000          # decimado (mantiene las UV del original) → /tmp/mg/w/bajo.blend
    /tmp/bv/bin/python 2_huesos_y_animaciones.py    # 19 huesos, pesos, 7 clips → coloso_rig.blend + coloso_lava.glb
    /tmp/bv/bin/python lamina_poses.py "Respirar:0,Lanzar:16,..."   # capturas en /tmp/mg/p/

Notas del esqueleto:
- El modelo viene con el puño izquierdo pegado a la rodilla y la malla fundida entre brazo y pierna. Para que no se estire:
  pesos casi rígidos (potencia 7), un vértice del brazo no mezcla con piernas/cadera, se cortan las caras que unen brazo con
  pierna o cadera, se borran los flecos de pierna que quedaban dentro del puño (a < 0,13 del brazo) y se tapan los huecos
  con un gris de roca de la textura (UV 0,275 / 0,326).
- Clips: Respirar (bucle 2 s), Avanzar (bucle 1,2 s), Pisoton (1,2 s, golpe a 0,5 s), Lanzar (1,2 s, suelta a 0,53 s),
  Golpe (0,7 s), Furia (1,8 s), Derrumbe (2 s, queda tirado).

Colosos pequeños (atacantes de las 3 rondas): `3_mini.py 9000` decima la malla ya con huesos a ~9 mil triángulos, baja las
texturas a 1024 y exporta `coloso_mini.glb` (1 MB) con los mismos clips. En el juego se le agranda la cabeza (×1,45), se
achican los puños (×0,8) y la lava se tiñe dorada para que se vea más amigable.
