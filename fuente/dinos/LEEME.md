# Dinosaurios chilenos nuevos (8-dic)
Modelos subidos por el usuario (arackar, chilesaurio, gonkoken, atacama titán, stegouros) con esqueleto
completo hecho aquí (cola, columna, cuello, cabeza, 4 patas o 2 patas + brazos) y animaciones propias:
Idle, Neck_Look, Run, Duck (agachado corriendo) y Jump (despegue y encogido).

- `n_*.glb`: modelos finales (texturas WebP color 2048 / normales y rugosidad 1024, mallas cuantizadas, ~1 MB c/u, sin KTX2).
  patch.py (paso 13b) los pone en drChi_tripo/stego/meshy/atacamatitan/gonkoken.
- `arte/`: Mi Perfil (Mis Dinosaurios), Bitácora, miniaturas de fichas y respaldo 2,5D (paso 13d).
- `herramientas/`: prep.mjs (orienta, alto 1, atlas del Atacama) → rig.mjs (esqueleto, pesos, animaciones; puntos en configs.mjs)
  → opt.mjs (WebP + cuantización). perfil*.py y cards.py arman las imágenes.
- `herramientas/unir_ata/`: el Atacamatitán venía en 46 piezas que se separaban al moverse; malla.py + pinta.py lo unen en una sola
  malla cerrada (25-dic). `n_ata.glb` sale de ahí. Si se vuelve a correr rig.mjs sobre las piezas, hay que repetir la unión.
- `n_chile.glb`: después de opt.mjs se corre una vez `herramientas/brazos_chile.py` (26-dic): los brazos ya no arrastran la panza al levantar las manos.
- En carrera: dinos_step.js mezcla Correr/Agacharse/Saltar.

## Alan montado en los 5 dinos (24-dic)
`monturas_kit.glb` trae solo las monturas y las riendas (hechas en Blender, ver `montura3d/LEEME.md`) y la pose de Alan en cada dino.
`monturas.js` las une en el teléfono con el GLB de Alan y el del dino, que el juego ya trae: Alan no se repite.
Corredores del juego: claves `M_chile`, `M_atacama`, `M_arackar`, `M_stego`, `M_gonkoken`. Dibujos del menú: `montas/`.
