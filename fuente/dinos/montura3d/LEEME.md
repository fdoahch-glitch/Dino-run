# Alan montado en los 5 dinos (Blender, 24-dic)
`montar.py` abre en Blender (`pip install bpy==5.3.1`) el GLB de Alan (`heroes/alan.glb`) y el del dino (`dinos/n_*.glb`),
fabrica la montura a la medida del lomo (manta, silla, cinchas, pechera, estribos, cabezada y riendas, en una sola malla con un
solo material) y sienta a Alan con los pies en los estribos y las manos en las riendas. Las medidas de cada dino están en `medidas.py`.

    python3 montar.py chile salida pose                      # 6 vistas de revisión
    python3 montar.py chile salida mov                       # corriendo, saltando y agachado
    python3 montar.py chile salida final Run:3 solo_frente   # captura para mostrar (acción:cuadro)
    python3 montar.py chile salida final Idle:0 saludo       # Alan saluda con la mano izquierda

Dinos: `chile stego arackar ata gonk`. 

Para pasarlo al juego: `python3 exportar.py` escribe `../monturas_kit.glb` (unos 30 s). Los dibujos del menú salen con
`montar.py <dino> salida ficha` y `ficha_alan.py`; van a `../../jurasico/img/mo_*.webp` (320 px, fondo transparente).
El juego lo une en `../monturas.js`; ahí están también el tamaño en la carrera y el lugar en el inicio de cada dino.
