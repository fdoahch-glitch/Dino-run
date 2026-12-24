# dibujo de "Alan solo" para el menú: python3 ficha_alan.py salida
import sys, bpy, montar, ver
bpy.ops.wm.read_factory_settings(use_empty=True); A, M = montar.importar(f'{montar.RAIZ}/heroes/alan.glb'); ac = next(a for a in bpy.data.actions if a.name.startswith('cheer'))
d = A.animation_data_create(); d.action = ac; d.action_slot = ac.action_suitable_slots[0] if hasattr(ac, 'action_suitable_slots') else d.action_suitable_slots[0]
bpy.context.scene.frame_set(0); ver.luces(); bpy.context.scene.render.film_transparent = True
ver.foto_auto(f'{sys.argv[1]}/alan.png', -110, 7, ver.puntos((M,)), (420, 420), 24, 1.03)
