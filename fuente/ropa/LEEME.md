# Ropa de Alan (Ropero)

Prendas hechas en Blender que Alan usa de verdad: en el inicio, en el Ropero y al correr, saltar y agacharse.
**No se ven** en los modelos donde Alan viene fundido con su dinosaurio (Alan montado): ahí Alan es parte de la misma malla.

- `ropa.js`: catálogo, Ropero (`drOpenRop(id, volver)`), compra y vestuario (`drRopa`, `drViste(raíz)`).
- `ropa_kit.glb` / `iconos.js`: generados por `blender/`. No editar a mano.
- `blender/alan_base.py`: separa la malla de Alan por regiones (casco, torso, zapatos…).
- `blender/kit_ropa.py`: modela las prendas. `blender/empaca.py`: íconos a `iconos.js`.

## Cómo funciona
Las prendas puestas se juntan en una sola malla atada al esqueleto de Alan (un dibujo más por cuadro) y se quitan
las caras que quedan tapadas. Sin ropa puesta no se carga nada. El kit solo calza con la malla de Alan actual: si
cambia `alan.glb` hay que volver a generarlo (si no, avisa en consola y Alan queda con su ropa de siempre).

## Precios
Están en `fuente/cfg.js` → `tienda` (`precio`, `moneda`: `c` monedas, `g` huevos dorados). Lo de explorador
(sombrero, botas, pantalón, mochila) no se compra: sale en la temporada y los cofres.

## Regenerar
    python kit_ropa.py alan.glb ropa_kit.glb carpeta prenda1,prenda2   # se puede repartir en varios procesos
    python kit_ropa.py alan.glb ropa_kit.glb carpeta une
    python empaca.py
Requiere bpy 5.0.1, numpy y pillow.
