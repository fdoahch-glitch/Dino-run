# Golem de Agua (jefe de Loma Koken)
Original: frost-giant-light.glb del usuario (400 mil triángulos, 2 texturas 1024, sin huesos). No va en el repo; está en los archivos del proyecto (jefes/golem-agua/).
Con bpy 5.1.2 (python3 -m venv /tmp/bv && /tmp/bv/bin/pip install bpy==5.1.2). Rutas /tmp/fg/{in,w,s}:
- recolor.py: textura de color azul mar/espuma + emisión (a partir de la textura del original).
- a1.py N (decimar a ~N tris; MERGE=distancia de soldado, SUF=_mini para el pequeño) -> a2.py (mazo de agua translúcido, amonites, conchas, gotas, remolino) -> a3.py (20 huesos, pesos, cortes brazo-cuerpo, 7 clips) -> a4_export.py (GLB).
- a4_mini.py 10000: golem pequeño (textura 512, más claro, ojos grandes). SUF=_mini MERGE=0.002 a1.py 26000 antes.
Clips: Quieto, Avanzar, Golpear (golpe a 0,7 s), Lanzar (suelta a 0,5 s), Golpe, Furia, Caer.
