"""Pajaritos prehistóricos (tipo Archaeopteryx de caricatura) y estrella para el Alan aturdido.
Nodos: Ave0..Ave2 (Cuerpo, AlaL, AlaR) y Estrella. Las alas giran desde el hombro: en el juego solo se
les mueve la rotación. Uso: python pajaritos.py <salida.glb>  (bpy 5.x)"""
import sys, math
import bpy, bmesh
from mathutils import Vector


def mat(n, c, r=.5, emi=0):
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = r
    if emi:
        b.inputs['Emission Color'].default_value = c
        b.inputs['Emission Strength'].default_value = emi
    m.use_backface_culling = True
    return m


def unir(objs, nombre, origen=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.object
    ob.name = nombre
    for p in ob.data.polygons:
        p.use_smooth = True
    if origen is not None:
        bpy.context.scene.cursor.location = origen
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return ob


def esfera(r, loc, esc=(1, 1, 1), m=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=14, ring_count=9, location=loc)
    o = bpy.context.object
    o.scale = esc
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    return o


def pluma(loc, esc, rot, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = esc
    o.rotation_euler = rot
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    o.data.materials.append(m)
    return o


def ave(i, cuerpo, ala):
    M = mat(f'Cuerpo{i}', cuerpo, .45)
    A = mat(f'Ala{i}', ala, .5)
    Y = mat('Pico', (1, .78, .1, 1), .4)
    B = mat('Blanco', (1, 1, 1, 1), .3)
    K = mat('Negro', (.02, .02, .02, 1), .1)
    # cuerpo (el pico mira hacia -Y de Blender = +Z del juego)
    p = [esfera(.09, (0, 0, 0), (1, 1.5, 1), M), esfera(.075, (0, -.15, .07), m=M)]
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.035, depth=.11, location=(0, -.245, .06), rotation=(math.radians(90), 0, 0))
    c = bpy.context.object; c.data.materials.append(Y); p.append(c)
    for s in (1, -1):
        p.append(esfera(.028, (s * .045, -.19, .095), m=B))
        p.append(esfera(.015, (s * .056, -.205, .1), m=K))
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=.025, depth=.07, location=(0, -.15, .16), rotation=(-.4, 0, 0))
    c = bpy.context.object; c.data.materials.append(A); p.append(c)
    for k, a in enumerate((-.3, 0, .3)):
        p.append(pluma((math.sin(a) * .07, .2, 0), (.035, .16, .012), (.15, 0, a), A if k == 1 else M))
    cuerpo_ob = unir(p, 'Cuerpo')
    alas = []
    for s, nom in ((1, 'AlaL'), (-1, 'AlaR')):
        pl = [pluma((s * (.1 + k * .055), -.02 + k * .035, .03), (.09, .055 - k * .009, .013), (0, 0, s * (-.25 + k * .18)), A if k != 1 else M) for k in range(3)]
        alas.append(unir(pl, nom, origen=(s * .07, 0, .04)))
    raiz = bpy.data.objects.new(f'Ave{i}', None)
    bpy.context.collection.objects.link(raiz)
    for o in [cuerpo_ob] + alas:
        o.parent = raiz
    return raiz


def estrella():
    bm = bmesh.new()
    pts = [bm.verts.new((math.cos(i * math.pi / 5) * (.07 if i % 2 == 0 else .03), 0, math.sin(i * math.pi / 5) * (.07 if i % 2 == 0 else .03))) for i in range(10)]
    f = bm.faces.new(pts)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [x for x in r['geom'] if isinstance(x, bmesh.types.BMVert)]:
        v.co.y += .02
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Estrella')
    bm.to_mesh(me)
    ob = bpy.data.objects.new('Estrella', me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(mat('Estrella', (1, .85, .15, 1), .3, emi=.8))
    return ob


if __name__ == '__main__':
    salida = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else sys.argv[1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ave(0, (.02, .2, .65, 1), (1, .3, .02, 1))
    ave(1, (.75, .05, .08, 1), (1, .75, .05, 1))
    ave(2, (.05, .4, .08, 1), (.1, .15, .9, 1))
    estrella()
    bpy.ops.export_scene.gltf(filepath=salida, export_format='GLB', export_animations=False)
    print('listo', salida)
