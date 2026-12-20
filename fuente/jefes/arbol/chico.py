# Arbolito guardián: transforma el árbol jefe (ya aligerado, con huesos y pesos) en su versión chica y amable.
# Lo llama arbol_jefe.py con el argumento "chico". Coordenadas de Blender: +Z arriba, la cara mira a -Y.
# Todo se hace con una deformación suave D(p) que se aplica igual a la malla y a los huesos,
# así los pesos calculados sobre el árbol original siguen sirviendo.
import math
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

HX, HZ = 0.144, 2.30           # centro de la cara (nariz) y de la cabeza
OJOS = [(-0.055, 2.60), (0.265, 2.595)]   # ojos del árbol original (x, z)


def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def D(p, cara=True):
    x0, y0, z0 = p.x, p.y, p.z
    x, y, z = x0, y0, z0
    # 1) cejas amables: la punta interior de cada ceja sube (enojado = punta interior abajo)
    if cara and y0 < -0.12:
        for ex, ez in OJOS:
            dirn = 1 if HX > ex else -1
            u = (x0 - ex) * dirn                       # >0 hacia la nariz
            w = sm(-0.2, -0.1, u) * (1 - sm(0.12, 0.2, u)) * sm(ez - 0.03, ez + 0.04, z0) * (1 - sm(ez + 0.22, ez + 0.34, z0))
            t = max(-1.0, min(1.0, u / 0.12))
            z += w * (0.075 + 0.045 * t)               # toda la ceja sube un poco y la punta interior más
    # 2) copa en forma de pompón: las copas de los lados se juntan hacia el centro (menos ramas abiertas)
    dx = x0 - 0.1
    wc = sm(2.25, 2.7, z0) * sm(0.7, 1.25, abs(dx))
    lim = 0.7 + (abs(dx) - 0.7) * 0.42
    x = 0.1 + math.copysign(abs(dx) * (1 - wc) + lim * wc, dx)
    y = y * (1 - 0.18 * wc)
    # 3) brazos más cortos y manos un poco más arriba
    ax = abs(x0)
    wa = sm(0.55, 0.85, ax) * sm(0.45, 0.8, z0) * (1 - sm(2.45, 2.8, z0))
    s = 1 if x0 > 0 else -1
    x -= s * max(0.0, ax - 0.55) * 0.24 * wa
    z += 0.12 * wa * sm(0.8, 1.7, ax)
    # 4) cabeza más grande (proporción de cachorro)
    wh = sm(1.95, 2.3, z0) * (1 - 0.6 * wc)
    k = 1 + 0.16 * wh
    x = HX + (x - HX) * k
    y = y * k
    z = HZ + (z - HZ) * k
    # 5) piernas más cortas: todo lo que está sobre la rodilla baja un poco
    z -= 0.24 * sm(0.05, 1.05, z0)
    return V((x, y, z))


def _mat(bpy, nombre, col, emit=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = 0.35
    if emit:
        b.inputs['Emission Color'].default_value = col
        b.inputs['Emission Strength'].default_value = emit
    return m


def _esfera(bpy, loc, esc, mat, seg=16, an=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=an, radius=1, location=loc)
    o = bpy.context.active_object
    o.scale = esc
    bpy.ops.object.transform_apply(location=True, scale=True)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def _recolor(bpy, ob):
    """Texturas a 1024 y hojas/musgo de un verde más fresco y claro (árbol joven)."""
    import numpy as np
    mat = ob.data.materials[0]
    for n in mat.node_tree.nodes:
        if n.type != 'TEX_IMAGE' or not n.image:
            continue
        im = n.image
        es_color = any(l.to_socket.name == 'Base Color' for l in n.outputs['Color'].links)
        im.scale(1024, 1024)
        if not es_color:
            im.pack()
            continue
        a = np.empty(1024 * 1024 * 4, np.float32)
        im.pixels.foreach_get(a)
        a = a.reshape(-1, 4)
        r, g, b = a[:, 0], a[:, 1], a[:, 2]
        verde = np.clip((g - np.maximum(r, b)) * 6, 0, 1)        # cuánto de hoja/musgo tiene el píxel
        # hojas: más claras y un poco más amarillas (brote nuevo)
        a[:, 0] = r * (1 + 0.35 * verde) + 0.03 * verde
        a[:, 1] = g * (1 + 0.28 * verde) + 0.03 * verde
        a[:, 2] = b * (1 - 0.15 * verde)
        # madera: un poco más clara y cálida
        mad = 1 - verde
        a[:, 0] *= 1 + 0.10 * mad
        a[:, 1] *= 1 + 0.06 * mad
        a[:, :3] = np.clip(a[:, :3], 0, 1)
        im.pixels.foreach_set(a.ravel())
        im.pack()


def _deformar_rapido(me, cara=True):
    import numpy as np
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    out = np.array([tuple(D(V(p), cara)) for p in co], np.float32)
    me.vertices.foreach_set('co', out.ravel())
    me.update()


def _hornear(bpy, ob, alto):
    """Hornea el relieve del árbol original (800 mil triángulos, ya deformado igual) en un mapa de normales
    de 1024 para la versión liviana: así se ve casi igual de detallado con 10 mil triángulos."""
    _deformar_rapido(alto.data)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 1
    mat = ob.data.materials[0]
    nt = mat.node_tree
    img = bpy.data.images.new('normal_chico', 1024, 1024, alpha=False, float_buffer=False)
    img.colorspace_settings.name = 'Non-Color'
    nodo = nt.nodes.new('ShaderNodeTexImage')
    nodo.image = img
    nt.nodes.active = nodo
    bpy.ops.object.select_all(action='DESELECT')
    alto.select_set(True)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bk = sc.render.bake
    bk.use_selected_to_active = True
    bk.cage_extrusion = 0.04
    bk.max_ray_distance = 0.12
    bk.margin = 6
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
    # el mapa de normales del material pasa a ser el horneado
    nm = [n for n in nt.nodes if n.type == 'NORMAL_MAP'][0]
    viejo = nm.inputs['Color'].links[0].from_node
    nt.links.new(nodo.outputs['Color'], nm.inputs['Color'])
    nt.nodes.remove(viejo)
    img.pack()
    bpy.data.objects.remove(alto)


def aplicar(bpy, ob, otros, arm, B, skin_rigid, alto=None):
    # malla del árbol
    for v in ob.data.vertices:
        v.co = D(v.co)
    # las normales importadas ya no calzan con la forma nueva: se recalculan lisas
    for n in ('custom_normal', 'sharp_edge', 'sharp_face'):
        a = ob.data.attributes.get(n)
        if a:
            ob.data.attributes.remove(a)
    for o in otros:                     # boca interior y lengua (no son la cara)
        for v in o.data.vertices:
            v.co = D(v.co, cara=False)
    # huesos con la misma deformación
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for e in arm.data.edit_bones:
        h, t = D(e.head, cara=False), D(e.tail, cara=False)
        e.use_connect = False
        e.head, e.tail = h, t
    bpy.ops.object.mode_set(mode='OBJECT')
    # ojos grandes y brillantes, pegados a la cara (busca la superficie con un rayo de frente)
    ob.data.update()
    bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
    blanco = _mat(bpy, 'ojo_blanco', (0.97, 0.96, 0.9, 1), 0.15)
    iris = _mat(bpy, 'ojo_iris', (0.18, 0.42, 0.12, 1))
    pupila = _mat(bpy, 'ojo_pupila', (0.02, 0.02, 0.02, 1))
    brillo = _mat(bpy, 'ojo_brillo', (1, 1, 1, 1), 2.0)
    nuevos = []
    for ex, ez in OJOS:
        c = D(V((ex, -0.5, ez)))
        hit = bvh.ray_cast(V((c.x, -3, c.z)), V((0, 1, 0)))
        yf = hit[0].y if hit[0] else -0.45
        R = 0.095
        cy = yf + 0.005
        hacia = 1 if HX > ex else -1      # las pupilas miran un poquito al centro (tierno)
        nuevos.append(_esfera(bpy, (c.x, cy, c.z), (R, R * 0.7, R * 1.18), blanco))
        nuevos.append(_esfera(bpy, (c.x + hacia * 0.012, cy - R * 0.5, c.z - 0.012), (R * 0.74, R * 0.32, R * 0.82), iris, 14, 7))
        nuevos.append(_esfera(bpy, (c.x + hacia * 0.014, cy - R * 0.62, c.z - 0.014), (R * 0.5, R * 0.24, R * 0.58), pupila, 12, 6))
        nuevos.append(_esfera(bpy, (c.x - hacia * 0.012, cy - R * 0.78, c.z + 0.03), (R * 0.2, R * 0.1, R * 0.2), brillo, 8, 4))
    for o in nuevos:
        skin_rigid(o, 'cabeza')
    if alto:
        _hornear(bpy, ob, alto)
    _recolor(bpy, ob)
    return nuevos
