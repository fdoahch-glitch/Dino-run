# Imágenes de la Tienda hechas en Blender

Las 12 mascotas y las 10 piezas especiales: se ven en la Tienda, el Almacén, Mis mascotas y Piezas especiales.
Las mascotas son versiones de retrato (más finas que `mascotas/`, que es la que corre en la pista).

- `blender/dinos.py`, `blender/piezas.py`: retratos con fondo transparente. `blender/marco.py`: marco de madera.
- `blender/estudio.py`: materiales, luces y cámara. `blender/empaca.py`: arma las tarjetas en `tarjetas.js` (no editar a mano).

Regenerar (bpy 5.0.1, numpy, pillow; desde `blender/`):

    python dinos.py carpeta && python piezas.py carpeta && python marco.py marco.png
    python empaca.py carpeta marco.png

El editor de Windows puede seguir reemplazando cualquier imagen (`tiendaImg`).
