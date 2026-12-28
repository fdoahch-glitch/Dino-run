"""T-Rex con esqueleto real y MANDÍBULA propia, hecho en Blender (bpy 5.x).

Parte del modelo del juego (REXD del HTML original: malla, UV, normales, textura de color/AO/normal
y pesos de movimiento), le corta la mandíbula inferior por la línea del labio, le agrega el interior
de la boca (garganta, paladar, lengua, dientes de abajo) y lo riga con huesos:

  Raiz > Pelvis > Cola1..4, Muslo.L/.R > Canilla.L/.R, Brazo.L/.R (> Mano.L en el izquierdo),
         Cabeza > Mandibula

Animaciones (24 fps, 1 s = una vuelta completa de zancada):
  Correr      zancada, cola, brazos y balanceo del cuerpo (en bucle)
  Mandibula   ADITIVA: la boca se abre de 0 a 100 % y la cabeza se levanta un poco (tiempo = apertura)
  Tomar       el T-Rex se detiene, baja la cabeza y levanta el brazo izquierdo para tomar a Alan

Uso:  python build_rex.py <salida.glb> [--solo-escena]   (con bpy instalado: pip install bpy==5.0.1)
"""
import sys, os, re, json, base64, math, subprocess
import numpy as np
import bpy, bmesh
from mathutils import Vector, Quaternion, Matrix
from collections import Counter
from scipy.spatial import cKDTree

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join(AQUI, '..', '..', 'original', 'Elgrandinorun_pista_HD.html')
TMP = '/tmp/rex_build'
os.makedirs(TMP, exist_ok=True)


# ───────────────────────────── datos del modelo original ─────────────────────────────
def extraer():
    s = open(ORIG, encoding='utf8').read()
    k = s.index('const REXD=')
    e = s.index('};function rexGLB', k)
    d = json.loads(s[k + len('const REXD='):e + 1])
    for i, t in enumerate(d['t']):
        open(f'{TMP}/t{i}.webp', 'wb').write(base64.b64decode(t.split(',', 1)[1]))
    return d


def arr(d, k, dt):
    return np.frombuffer(base64.b64decode(d[k]), dt)


def T2B(p):  # three (x,y,z) -> blender (x,-z,y)
    return Vector((p[0], -p[2], p[1]))


def A_T2B(V):
    return np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)


# ───────────────────────────── materiales ─────────────────────────────
def mat_color(nombre, rgb, rough=.6):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    return m


def mat_tex(nombre, color, rough, ao=None, normal=None):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = 0
    ti = nt.nodes.new('ShaderNodeTexImage')
    ti.image = bpy.data.images.load(color)
    nt.links.new(ti.outputs[0], b.inputs['Base Color'])
    if normal:
        tn = nt.nodes.new('ShaderNodeTexImage')
        tn.image = bpy.data.images.load(normal)
        tn.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(tn.outputs[0], nm.inputs['Color'])
        nt.links.new(nm.outputs[0], b.inputs['Normal'])
    if ao:
        ta = nt.nodes.new('ShaderNodeTexImage')
        ta.image = bpy.data.images.load(ao)
        ta.image.colorspace_settings.name = 'Non-Color'
        g = bpy.data.node_groups.get('glTF Material Output')
        if g is None:
            g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
            g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        go = nt.nodes.new('ShaderNodeGroup')
        go.node_tree = g
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(ta.outputs[0], sep.inputs[0])
        nt.links.new(sep.outputs[0], go.inputs['Occlusion'])
    return m


# ───────────────────────────── malla ─────────────────────────────
ZC = 1.98  # desde aquí hacia adelante (z del juego) se separa la mandíbula


def lip(z):  # altura (y del juego) de la línea de la boca según z
    t = np.clip((z - 1.98) / (2.66 - 1.98), 0, 1)
    return 2.085 + (2.0 - 2.085) * t


def build_body(d):
    P = arr(d, 'p', np.float32).reshape(-1, 3).astype(float)
    N = arr(d, 'n', np.int16).reshape(-1, 3) / 32767.
    U = arr(d, 'u', np.float32).reshape(-1, 2)
    W = arr(d, 'w', np.int8).reshape(-1, 4) / 127.
    out = {}
    for key, nombre in (('i0', 'RexCuerpo'), ('i1', 'RexOjos')):
        I = arr(d, key, np.uint16).reshape(-1, 3).astype(int)
        _, first, inv = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True)
        inv = inv.ravel()
        F = inv[I]
        usados = np.unique(F)
        rm = -np.ones(inv.max() + 1, int)
        rm[usados] = np.arange(len(usados))
        V = P[first[usados]]
        Wv = W[first[usados]]
        me = bpy.data.meshes.new(nombre)
        me.from_pydata(A_T2B(V).tolist(), [], rm[F].tolist())
        me.update()
        # lookup de (posición, uv) -> normal original
        lut = {}
        for j in np.unique(I):
            lut[(tuple(np.round(P[j], 4)), tuple(np.round(U[j], 4)))] = N[j]
        uvl = me.uv_layers.new(name='UVMap')
        uv = U[I.reshape(-1)]
        uvl.data.foreach_set('uv', np.stack([uv[:, 0], 1 - uv[:, 1]], 1).reshape(-1))
        ob = bpy.data.objects.new(nombre, me)
        bpy.context.collection.objects.link(ob)
        out[key] = (ob, Wv, lut, np.array(V), P, U, I)
    return out


def cortar_mandibula(ob, Wv):
    """Separa los triángulos de la mandíbula inferior del resto de la cara y devuelve pesos y
    el peso de mandíbula por vértice."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    comp = {}
    cid = 0
    for v in bm.verts:
        if v.index in comp:
            continue
        st = [v]
        comp[v.index] = cid
        while st:
            u = st.pop()
            for e in u.link_edges:
                w = e.other_vert(u)
                if w.index not in comp:
                    comp[w.index] = cid
                    st.append(w)
        cid += 1
    cnt = Counter(comp.values())
    bajos = set()
    for f in bm.faces:
        if cnt[comp[f.verts[0].index]] < 500:   # dientes sueltos: se quedan arriba
            continue
        c = f.calc_center_median()
        z = -c.y
        y = c.z
        if z > ZC - 0.25 and y < lip(z) and 1.45 < y and abs(c.x) < .6:
            bajos.add(f.index)
    cortes = [e for e in bm.edges if len(e.link_faces) == 2 and
              ((e.link_faces[0].index in bajos) != (e.link_faces[1].index in bajos)) and
              -((e.verts[0].co + e.verts[1].co) / 2).y > ZC]
    n0 = len(bm.verts)
    bmesh.ops.split_edges(bm, edges=cortes)
    bm.to_mesh(me)
    bm.free()
    nv = len(me.vertices)
    V = np.array([v.co[:] for v in me.vertices])
    W2 = np.zeros((nv, 4))
    W2[:n0] = Wv
    tr = cKDTree(V[:n0])
    _, idx = tr.query(V[n0:])
    W2[n0:] = Wv[idx]
    low = set()
    for p in me.polygons:
        if p.index in bajos:
            low.update(p.vertices)
    wj = np.zeros(nv)
    for i in low:
        wj[i] = np.clip((-V[i, 1] - (ZC - 0.3)) / 0.3, 0, 1)
    return W2, wj


def normales_originales(ob, lut):
    me = ob.data
    uvl = me.uv_layers['UVMap']
    ns = []
    for l in me.loops:
        v = me.vertices[l.vertex_index].co
        key = (tuple(np.round([v.x, v.z, -v.y], 4)), tuple(np.round([uvl.data[l.index].uv[0], 1 - uvl.data[l.index].uv[1]], 4)))
        n = lut.get(key)
        if n is None:
            ns.append((0, 0, 1))
        else:
            ns.append((n[0], -n[2], n[1]))
    me.normals_split_custom_set(ns)


def prim_esfera(nombre, loc, esc, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=12)
    o = bpy.context.object
    o.name = nombre
    o.scale = esc
    o.location = T2B(loc)
    o.scale = (esc[0], esc[2], esc[1])   # (x, z_juego->Y, y_juego->Z): el largo en z del juego es Y de Blender
    o.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(scale=True, location=True, rotation=True)
    o.data.shade_smooth()
    return o


def dientes_inferiores(mat):
    res = []
    for k in range(10):
        u = k / 9.
        z = 1.98 + (2.58 - 1.98) * (1 - abs(u - .5) * 2) ** .6
        x = (u - .5) * 2 * (.30 - .17 * (1 - abs(u - .5) * 2))
        y = float(lip(z)) - .035
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=.032, depth=.11, location=T2B((x, y + .03, z)))
        c = bpy.context.object
        c.name = f'DienteInf{k}'
        c.data.materials.append(mat)
        bpy.ops.object.select_all(action='DESELECT')
        c.select_set(True)
        bpy.context.view_layer.objects.active = c
        bpy.ops.object.transform_apply(location=True)
        res.append(c)
    return res


# ───────────────────────────── esqueleto ─────────────────────────────
HUESOS = [  # nombre, padre, cabeza(three), cola(three)
    ('Raiz', None, (0, 0, 0), (0, .25, 0)),
    ('Pelvis', 'Raiz', (0, 1.45, -.2), (0, 1.5, .25)),
    ('Cola1', 'Pelvis', (0, 1.3, -.65), (0, 1.28, -1.2)),
    ('Cola2', 'Cola1', (0, 1.28, -1.2), (0, 1.26, -1.62)),
    ('Cola3', 'Cola2', (0, 1.26, -1.62), (0, 1.25, -2.0)),
    ('Cola4', 'Cola3', (0, 1.25, -2.0), (0, 1.24, -2.45)),
    ('Cabeza', 'Pelvis', (0, 1.95, 1.0), (0, 2.1, 1.72)),
    ('Mandibula', 'Cabeza', (0, 2.12, 1.72), (0, 2.0, 2.62)),
    ('Brazo_L', 'Pelvis', (.42, 1.3, .9), (.5, .95, 1.12)),
    ('Mano_L', 'Brazo_L', (.5, .95, 1.12), (.5, .8, 1.2)),
    ('Brazo_R', 'Pelvis', (-.42, 1.3, .9), (-.5, .95, 1.12)),
    ('Muslo_L', 'Pelvis', (.6, 1.55, -.05), (.6, .85, -.05)),
    ('Canilla_L', 'Muslo_L', (.6, .85, -.05), (.6, .05, .1)),
    ('Muslo_R', 'Pelvis', (-.6, 1.55, -.05), (-.6, .85, -.05)),
    ('Canilla_R', 'Muslo_R', (-.6, .85, -.05), (-.6, .05, .1)),
]


def crear_armadura():
    ad = bpy.data.armatures.new('RexEsqueleto')
    arm = bpy.data.objects.new('RexArmadura', ad)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for n, p, h, t in HUESOS:
        b = ad.edit_bones.new(n)
        b.head = T2B(h)
        b.tail = T2B(t)
        if (b.tail - b.head).length < .02:
            b.tail = b.head + Vector((0, 0, .1))
        eb[n] = b
        if p:
            b.parent = eb[p]
            b.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm


def grupos(Wm, wj, esOjos=False):
    """Pesos por hueso a partir de los pesos originales (pierna, cola, cabeza, brazo)."""
    n = len(Wm)
    G = {}

    def add(nm, w):
        G[nm] = G.get(nm, 0) + w
    lw = np.abs(Wm[:, 0])
    sdp = Wm[:, 0] > 0           # lado +x del juego (= izquierda del personaje, .L)
    tw = Wm[:, 1]
    hw = Wm[:, 2]
    aw = np.abs(Wm[:, 3])
    asp = Wm[:, 3] > 0
    # pierna: muslo arriba, canilla abajo (mezcla entre y=1.15 y y=.75; se necesita y del vértice)
    return G, lw, sdp, tw, hw, aw, asp


def asignar(ob, Wm, wj, V3):
    """V3: posiciones (three) de los vértices."""
    G, lw, sdp, tw, hw, aw, asp = grupos(Wm, wj)
    n = len(Wm)
    pesos = {nm: np.zeros(n) for nm in [h[0] for h in HUESOS]}
    kn = np.clip((1.15 - V3[:, 1]) / 0.4, 0, 1)   # rodilla: 0 arriba, 1 abajo
    for lado, m in (('L', sdp), ('R', ~sdp)):
        pesos['Muslo_' + lado] += np.where(m, lw * (1 - kn), 0)
        pesos['Canilla_' + lado] += np.where(m, lw * kn, 0)
        pesos['Brazo_' + lado] += np.where(asp if lado == 'L' else ~asp, aw, 0)
    # cola: tw 0..1 repartido entre Cola1..4 (nudos en tw=0,.33,.66,1) y el resto a la pelvis
    t3 = np.clip(tw, 0, 1) * 3
    for k in range(4):
        tri = np.clip(1 - np.abs(t3 - k), 0, 1)
        pesos[f'Cola{k+1}'] += tw * tri
    pesos['Pelvis'] += (1 - tw) * (tw > 0)
    # cabeza: mandíbula toma hw*wj, cabeza hw*(1-wj)
    pesos['Mandibula'] += hw * wj
    pesos['Cabeza'] += hw * (1 - wj)
    tot = sum(pesos.values())
    pesos['Pelvis'] += np.clip(1 - tot, 0, 1)
    # normalizar
    tot = sum(pesos.values())
    for k in pesos:
        pesos[k] = pesos[k] / np.maximum(tot, 1e-6)
    for nm, w in pesos.items():
        vg = ob.vertex_groups.new(name=nm)
        idx = np.where(w > 0.002)[0]
        for i in idx:
            vg.add([int(i)], float(w[i]), 'REPLACE')


def asignar_rigido(ob, hueso):
    vg = ob.vertex_groups.new(name=hueso)
    vg.add(list(range(len(ob.data.vertices))), 1.0, 'REPLACE')


def enlazar(ob, arm):
    ob.parent = arm
    md = ob.modifiers.new('Armadura', 'ARMATURE')
    md.object = arm


# ───────────────────────────── animación ─────────────────────────────
def rot_mundo(pb, eje, ang):
    """quaternion de pose para girar `ang` alrededor de `eje` (ejes del mundo/armadura en reposo)."""
    R = pb.bone.matrix_local.to_quaternion()
    q = Quaternion(Vector(eje), ang)
    return R.inverted() @ q @ R


def clave(pb, f, ejes_angs):
    q = Quaternion((1, 0, 0, 0))
    for eje, ang in ejes_angs:
        q = rot_mundo(pb, eje, ang) @ q
    pb.rotation_quaternion = q
    pb.keyframe_insert('rotation_quaternion', frame=f, group=pb.name)


def clave_loc(pb, f, v):
    # desplazamiento en ejes del mundo
    R = pb.bone.matrix_local.to_quaternion()
    pb.location = R.inverted() @ Vector(v)
    pb.keyframe_insert('location', frame=f, group=pb.name)


X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)


def accion(arm, nombre):
    a = bpy.data.actions.new(nombre)
    arm.animation_data_create()
    arm.animation_data.action = a
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    return a


def hacer_correr(arm):
    pb = arm.pose.bones
    a = accion(arm, 'Correr')
    n = 24
    for f in range(0, n + 1):
        ph = 2 * math.pi * f / n
        s = math.sin(ph)
        # cuerpo: sube y baja, balanceo lateral y cabeceo
        clave_loc(pb['Raiz'], f, (0, 0, abs(s) * .1))
        clave(pb['Raiz'], f, [(Y, -s * .04), (X, math.sin(ph * 2) * .025)])
        for lado, desf in (('L', math.pi), ('R', 0)):
            ps = ph + desf
            th = math.sin(ps) * .7
            clave(pb['Muslo_' + lado], f, [(X, -th)])
            clave(pb['Canilla_' + lado], f, [(X, max(0, math.cos(ps)) * .65)])
        for lado, desf in (('L', 1.5), ('R', 0)):
            clave(pb['Brazo_' + lado], f, [(X, math.sin(ph * 2 + desf) * .55)])
        tws = [0, .33, .66, 1.0]
        for k in range(4):
            # cada tramo gira lo que le toca de la ondulación de la cola
            a0 = math.sin(ph - tws[k] * 2.4) * .34 * tws[k]
            a1 = math.sin(ph - tws[k - 1] * 2.4) * .34 * tws[k - 1] if k else 0
            clave(pb[f'Cola{k+1}'], f, [(Z, a0 - a1 if k else a0)])
        clave(pb['Cabeza'], f, [(X, .096 - math.sin(ph * 2 + .6) * .05)])
    return a


def hacer_mandibula(arm):
    pb = arm.pose.bones
    a = accion(arm, 'Mandibula')
    n = 24
    for f in range(0, n + 1):
        u = f / n
        clave(pb['Mandibula'], f, [(X, .8 * u)])
        clave(pb['Cabeza'], f, [(X, -.3 * u)])
    return a


def hacer_tomar(arm):
    pb = arm.pose.bones
    a = accion(arm, 'Tomar')
    n = 24
    for f in range(0, n + 1):
        u = f / n
        e = u * u * (3 - 2 * u)
        clave_loc(pb['Raiz'], f, (0, 0, 0))
        clave(pb['Raiz'], f, [(X, 0)])
        clave(pb['Brazo_L'], f, [(X, -1.25 * e)])
        clave(pb['Brazo_R'], f, [(X, -.3 * e)])
        clave(pb['Cabeza'], f, [(X, .2 * e)])
        clave(pb['Mandibula'], f, [(X, .05 * e)])
        for lado in 'LR':
            clave(pb['Muslo_' + lado], f, [(X, 0)])
            clave(pb['Canilla_' + lado], f, [(X, 0)])
        clave(pb['Pelvis'], f, [(X, -.06 * e)])
        for k in range(4):
            clave(pb[f'Cola{k+1}'], f, [(Z, 0)])
    return a


# ───────────────────────────── principal ─────────────────────────────
def construir():
    d = extraer()
    cuerpo = build_body(d)
    ob_c, Wc, lutc, Vc, P, U, Ic = cuerpo['i0']
    ob_o, Wo, luto, Vo, *_ = cuerpo['i1']
    Wc2, wj = cortar_mandibula(ob_c, Wc)
    normales_originales(ob_c, lutc)
    normales_originales(ob_o, luto)
    cm = mat_tex('RexPiel', f'{TMP}/t0.webp', .6, ao=f'{TMP}/t1.webp', normal=f'{TMP}/t2.webp')
    ob_c.data.materials.append(cm)
    om = mat_tex('RexOjo', f'{TMP}/t3.webp', .15)
    ob_o.data.materials.append(om)
    # extras de la boca
    mg = mat_color('Garganta', (.05, .008, .012), .9)
    mp = mat_color('Paladar', (.55, .16, .2), .5)
    ml = mat_color('Lengua', (.9, .32, .36), .4)
    md = mat_color('DienteInf', (.92, .9, .85), .35)
    garganta = prim_esfera('Garganta', (0, 2.02, 1.98), (.3, .12, .42), mg)
    paladar = prim_esfera('Paladar', (0, 2.07, 2.12), (.2, .025, .42), mp)
    lengua = prim_esfera('Lengua', (0, 1.98, 2.02), (.115, .03, .36), ml)
    dientes = dientes_inferiores(md)
    bpy.ops.object.select_all(action='DESELECT')
    for t in dientes:
        t.select_set(True)
    bpy.context.view_layer.objects.active = dientes[0]
    bpy.ops.object.join()
    dientes = [bpy.context.object]
    dientes[0].name = 'DientesInf'
    for o in (ob_c, ob_o, garganta, paladar, lengua, dientes[0]):
        for m in o.data.materials:
            m.use_backface_culling = True
    arm = crear_armadura()
    # pesos: cuerpo y ojos por mapa original; extras rígidos
    V3c = np.array([[v.co.x, v.co.z, -v.co.y] for v in ob_c.data.vertices])
    V3o = np.array([[v.co.x, v.co.z, -v.co.y] for v in ob_o.data.vertices])
    asignar(ob_c, Wc2, wj, V3c)
    asignar(ob_o, Wo, np.zeros(len(Wo)), V3o)
    asignar_rigido(garganta, 'Cabeza')
    asignar_rigido(paladar, 'Cabeza')
    asignar_rigido(lengua, 'Mandibula')
    for t in dientes:
        asignar_rigido(t, 'Mandibula')
    for o in [ob_c, ob_o, garganta, paladar, lengua] + dientes:
        enlazar(o, arm)
    # animaciones
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    acc = [hacer_correr(arm), hacer_mandibula(arm), hacer_tomar(arm)]
    bpy.ops.object.mode_set(mode='OBJECT')
    for a in acc:
        a.use_fake_user = True
    arm.animation_data.action = None
    return arm, acc


def exportar(ruta):
    for pb in bpy.data.objects['RexArmadura'].pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    bpy.ops.export_scene.gltf(
        filepath=ruta, export_format='GLB', export_image_format='WEBP', export_image_quality=88,
        export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
        export_optimize_animation_size=False, export_skins=True, export_yup=True,
        export_apply=False, export_normals=True, export_tangents=False, export_morph=False,
        export_def_bones=False, export_anim_single_armature=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    salida = args[0]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    arm, acc = construir()
    bpy.ops.wm.save_as_mainfile(filepath=salida.replace('.glb', '.blend'))
    exportar(salida)
    # las normales no sobreviven a la exportación (quedaban todas hacia arriba y el T-Rex se veía blanco): se reponen aquí
    subprocess.run([sys.executable, os.path.join(AQUI, 'normales.py'), salida], check=True)
    print('GLB listo', salida, round(os.path.getsize(salida) / 1e6, 2), 'MB')
