# Dinosaurios chilenos nuevos (8-dic)
Modelos subidos por el usuario (arackar, chilesaurio, gonkoken, atacama titán, stegouros) con esqueleto
completo hecho aquí (cola, columna, cuello, cabeza, 4 patas o 2 patas + brazos) y animaciones propias:
Idle, Neck_Look, Run, Duck (agachado corriendo) y Jump (despegue y encogido).

- `n_*.glb`: modelos finales (texturas WebP color 2048 / normales y rugosidad 1024, mallas cuantizadas, ~1 MB c/u, sin KTX2).
  patch.py (paso 13b) los pone en drChi_tripo/stego/meshy/atacamatitan/gonkoken.
- `arte/`: Mi Perfil (Mis Dinosaurios), Bitácora, miniaturas de fichas y respaldo 2,5D (paso 13d).
- `herramientas/`: prep.mjs (orienta, alto 1, atlas del Atacama) → rig.mjs (esqueleto, pesos, animaciones; puntos en configs.mjs)
  → opt.mjs (WebP + cuantización). perfil*.py y cards.py arman las imágenes.
- En carrera: dinos_step.js mezcla Correr/Agacharse/Saltar.

## Alan montado en el Chilesaurio (22-dic)
`n_chile_alan.glb` = Chilesaurio + Alan protagonista en UN solo GLB (texturas de cada uno intactas). Alan va sentado cerca del cuello,
con las piernas por fuera del lomo y los brazos hacia el cuello; cuelga del hueso `Spine1`, así que sigue Idle/Run/Duck/Jump del dino.
Al agacharse (`Duck`) Alan se inclina. Lleva silla de cuero (rollo trasero y pomo), cabezada y riendas como el Alan del dinosaurio azul (`heroes/raptor.glb`, que es un solo modelo fusionado y no se puede reutilizar tal cual); las riendas son un tubo con piel de 2 huesos (mano en `Spine1` -> anillo en `Head`). Se regenera con `herramientas/montura/` (place.html mide choques con el cuerpo en 9 poses;
dump.cjs guarda `pose.json`; bake.cjs une los dos GLB con @gltf-transform). Corredor del juego: clave `tripoM`.
