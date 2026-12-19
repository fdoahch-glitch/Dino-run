"""Poses de Alan atrapado (hecho en Blender): 'Cruzado' (brazos cruzados, enojado, colgando) y
'Mareado' (brazos caídos, cabeza que se bambolea). Solo exporta animación (rotaciones de huesos) y se
aplica en el juego sobre el Alan que ya está cargado (los huesos se llaman igual).

Uso: python alan_poses.py <salida.glb>   (bpy 5.x)
"""
import sys, os, math
import bpy
from mathutils import Vector, Matrix, Quaternion

AQUI = os.path.dirname(os.path.abspath(__file__))
ALAN = os.path.join(AQUI, '..', '..', 'original', 'Alan_Principal_liviano.glb')


def cargar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=ALAN)
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    if arm.animation_data:
        arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return arm


def reset(arm):
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()


def aim(arm, nombre, dirw):
    bpy.context.view_layer.update()
    pb = arm.pose.bones[nombre]
    M = arm.matrix_world @ pb.matrix
    cur = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = cur.rotation_difference(Vector(dirw).normalized())
    Mw = Matrix.Translation(M.translation) @ q.to_matrix().to_4x4() @ Matrix.Translation(-M.translation) @ M
    pb.matrix = arm.matrix_world.inverted() @ Mw
    bpy.context.view_layer.update()


def rotw(arm, nombre, eje, ang):
    bpy.context.view_layer.update()
    pb = arm.pose.bones[nombre]
    M = arm.matrix_world @ pb.matrix
    q = Matrix.Rotation(ang, 4, eje)
    Mw = Matrix.Translation(M.translation) @ q @ Matrix.Translation(-M.translation) @ M
    pb.matrix = arm.matrix_world.inverted() @ Mw
    bpy.context.view_layer.update()


def pose_cruzado(arm, s):
    aim(arm, 'L_Upperarm', (0.25, -0.35, -1)); aim(arm, 'R_Upperarm', (-0.25, -0.35, -1))
    aim(arm, 'L_Forearm', (-1, -0.45, 0.25)); aim(arm, 'R_Forearm', (1, -0.6, 0.15))
    aim(arm, 'L_Hand', (-1, -0.1, 0.2)); aim(arm, 'R_Hand', (1, 0.0, 0.2))
    aim(arm, 'L_Thigh', (0.08, -0.25 + .06 * s, -1)); aim(arm, 'R_Thigh', (-0.08, -0.15 - .06 * s, -1))
    aim(arm, 'L_Calf', (0.05, 0.3, -1)); aim(arm, 'R_Calf', (-0.05, 0.25, -1))
    rotw(arm, 'Head', (1, 0, 0), 0.18)           # mira un poco hacia abajo, enojado
    rotw(arm, 'Spine02', (0, 1, 0), .05 * s)     # se menea bravo


def pose_mareado(arm, s):
    aim(arm, 'L_Upperarm', (0.45, -0.1 + .1 * s, -1)); aim(arm, 'R_Upperarm', (-0.45, -0.1 - .1 * s, -1))
    aim(arm, 'L_Forearm', (0.2, -0.25, -1)); aim(arm, 'R_Forearm', (-0.2, -0.25, -1))
    aim(arm, 'L_Thigh', (0.1, -0.2 + .25 * s, -1)); aim(arm, 'R_Thigh', (-0.1, -0.2 - .25 * s, -1))
    aim(arm, 'L_Calf', (0.05, 0.35, -1)); aim(arm, 'R_Calf', (-0.05, 0.35, -1))
    rotw(arm, 'Head', (0, 1, 0), 0.35 * s)       # cabeza bamboleando
    rotw(arm, 'Head', (1, 0, 0), 0.12 + .06 * math.cos(s))
    rotw(arm, 'Spine02', (0, 1, 0), -.08 * s)


def accion(arm, nombre, fn, n=24):
    a = bpy.data.actions.new(nombre)
    arm.animation_data_create()
    arm.animation_data.action = a
    for f in (0, 6, 12, 18, 24):
        s = math.sin(2 * math.pi * f / n)
        reset(arm)
        fn(arm, s)
        for pb in arm.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=f, group=pb.name)
    a.use_fake_user = True
    return a


if __name__ == '__main__':
    salida = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else sys.argv[1]
    arm = cargar()
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    accion(arm, 'Reposo', lambda a, s: None)
    accion(arm, 'Cruzado', pose_cruzado)
    accion(arm, 'Mareado', pose_mareado)
    bpy.ops.object.mode_set(mode='OBJECT')
    reset(arm)
    arm.animation_data.action = None
    for a in list(bpy.data.actions):
        if a.name not in ('Cruzado', 'Mareado'):
            bpy.data.actions.remove(a)
    for o in bpy.data.objects:
        o.select_set(o == arm)
    bpy.ops.export_scene.gltf(filepath=salida, export_format='GLB', use_selection=True,
                              export_animations=True, export_animation_mode='ACTIONS',
                              export_force_sampling=True, export_optimize_animation_size=False,
                              export_anim_single_armature=True)
    print('listo', salida)
