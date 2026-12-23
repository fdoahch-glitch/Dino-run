# Taller de modelado por código en Blender (bpy): piezas simples que se funden (remallado), color por vértice con
# sombra de rincones (AO) horneada, y exportación a GLB. Lo usan obstaculos/, poderes/ y mascotas/.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def lin(h):
    """color sRGB 0xRRGGBB → lineal"""
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return Vector([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c])

# ---------- primitivas (coordenadas de Blender: Z arriba, en los obstáculos la cara que ve el jugador es +Y; las mascotas miran a -Y) ----------
def _bm_a(bm):
    bm.normal_update()
    v = [p.co.copy() for p in bm.verts]
    bm.verts.index_update()
    f = [[p.index for p in c.verts] for c in bm.faces]
    bm.free()
    return v, f

def elip(c, r, rot=(0, 0, 0), sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1))
    bm.transform(M); return _bm_a(bm)

def caja(c, d, rot=(0, 0, 0), bisel=.06, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bm.transform(Matrix.Diagonal((*d, 1)))
    if bisel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bisel, min(d) * .45), segments=seg, affect='EDGES', profile=.6)
    bm.transform(Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()); return _bm_a(bm)

def cono(a, b, ra, rb, n=10, tapa=True):
    """tronco de cono del punto a (radio ra) al punto b (radio rb)"""
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=tapa, segments=n, radius1=ra, radius2=max(rb, .001), depth=d.length)
    bm.transform(Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4())
    return _bm_a(bm)

def tubo(pts, radios, n=10):
    """cadena redondeada que pasa por pts con radio propio en cada punto (devuelve varias piezas)"""
    out = []
    for i in range(len(pts) - 1):
        out.append(cono(pts[i], pts[i + 1], radios[i], radios[i + 1], n))
    for p, r in zip(pts, radios):
        out.append(elip(p, (r, r, r), sub=2 if r > .085 else 1))
    return une(*out)

def curva(ctrl, n):
    """Catmull-Rom: n puntos por la línea de control"""
    P = [Vector(p) for p in ctrl]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []; m = len(P) - 3
    for i in range(n):
        t = i / (n - 1) * m; k = min(int(t), m - 1); u = t - k
        p0, p1, p2, p3 = P[k:k + 4]
        out.append(.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return out

def toro(c, R, r, rot=(0, 0, 0), arco=math.tau, n=28, m=8, r_fin=None):
    V, F = [], []; full = arco >= math.tau - .001; N = n if full else n + 1
    for i in range(N):
        a = i / n * arco; rr = r if r_fin is None else r + (r_fin - r) * i / n
        for j in range(m):
            b = j / m * math.tau
            V.append(Vector(((R + rr * math.cos(b)) * math.cos(a), (R + rr * math.cos(b)) * math.sin(a), rr * math.sin(b))))
    for i in range(n):
        for j in range(m):
            i2 = (i + 1) % N; j2 = (j + 1) % m
            F.append([i * m + j, i2 * m + j, i2 * m + j2, i * m + j2])
    if not full:
        F.append(list(range(m))); F.append([(N - 1) * m + j for j in range(m - 1, -1, -1)])
    M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
    return [M @ v for v in V], F

def placa(pts, grosor, eje=(0, 1, 0)):
    """polígono plano extruido (aletas, placas, hojas)"""
    e = Vector(eje).normalized() * grosor / 2; n = len(pts)
    V = [Vector(p) - e for p in pts] + [Vector(p) + e for p in pts]
    F = [list(range(n))[::-1], [n + i for i in range(n)]]
    for i in range(n):
        j = (i + 1) % n; F.append([i, j, n + j, n + i])
    return V, F

def une(*partes):
    V, F = [], []
    for v, f in partes:
        k = len(V); V += v; F += [[i + k for i in c] for c in f]
    return V, F

def mueve(parte, M):
    return [M @ v for v in parte[0]], parte[1]

# ---------- objeto: grupos de piezas → una malla coloreada ----------
class Modelo:
    def __init__(s, nombre):
        s.nombre = nombre; s.grupos = []; s.luces = []
    def blando(s, piezas, voxel=.05, tris=2500, suave=4, rugoso=0.0, escala_r=2.2):
        """piezas = [(parte, color)]; se funden en una sola piel (remallado)"""
        s.grupos.append(('blando', piezas, dict(voxel=voxel, tris=tris, suave=suave, rugoso=rugoso, escala_r=escala_r)))
    def duro(s, parte, color, liso=False, motas=None):
        """pieza con sus aristas (cristales, placas, lajas)"""
        s.grupos.append(('duro', [(parte, color)], dict(liso=liso, motas=motas)))
    def brilla(s, parte, color):
        s.luces.append((parte, color))

def _obj(nombre, V, F):
    me = bpy.data.meshes.new(nombre); me.from_pydata(V, [], F); me.update()
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); return o

def _aplica(o):
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old)

def _fundir(nombre, piezas, voxel, tris, suave, rugoso, escala_r):
    V, F = une(*[p for p, _ in piezas])
    o = _obj(nombre, V, F)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; _aplica(o)
    if suave:
        m = o.modifiers.new('s', 'SMOOTH'); m.iterations = suave; m.factor = .6; _aplica(o)
    if rugoso:
        me = o.data; me.update()
        nor = [v.normal.copy() for v in me.vertices]
        for v, n in zip(me.vertices, nor):
            v.co += n * (noise.noise(v.co * escala_r) * rugoso + noise.noise(v.co * escala_r * 2.7) * rugoso * .4)
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; _aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

def _color_cercano(piezas):
    arboles = [(BVHTree.FromPolygons(p[0], p[1]), c) for p, c in piezas]
    def f(co, nor):
        best, col = 1e9, None
        for t, c in arboles:
            h = t.find_nearest(co)
            if h[0] is None: continue
            d = h[3]
            if d < best: best, col = d, c
        return col
    return f

def _direcciones(n):
    g = math.pi * (3 - 5 ** .5); out = []
    for i in range(n):
        z = 1 - (i + .5) / n; r = (1 - z * z) ** .5; out.append(Vector((math.cos(g * i) * r, math.sin(g * i) * r, z)))
    return out
_DIR = _direcciones(28)

def construye(mod, ao=1.0, alto_grad=.3, moteado=.09, suelo=True, dist_ao=.7):
    """arma el objeto de Blender (y otro _g para lo que brilla), con el color por vértice horneado"""
    objs, colores = [], []
    for tipo, piezas, o in mod.grupos:
        if tipo == 'blando':
            ob = _fundir(mod.nombre, piezas, **o)
            fc = _color_cercano(piezas)
            me = ob.data
            cols = []
            for v in me.vertices:
                c = fc(v.co, v.normal)
                cols.append(c(v.co) if callable(c) else lin(c))
        else:
            p, c = piezas[0]; ob = _obj(mod.nombre, p[0], p[1])
            bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
            for f in ob.data.polygons: f.use_smooth = o['liso']
            if not o['liso']:
                m = ob.modifiers.new('e', 'EDGE_SPLIT'); m.split_angle = math.radians(38); _aplica(ob)
                for f in ob.data.polygons: f.use_smooth = True
            cols = [c(v.co) if callable(c) else lin(c) for v in ob.data.vertices]
        objs.append(ob); colores.append(cols)
    # AO: rayos contra todo el modelo (y el suelo)
    V, F = [], []
    for ob in objs:
        k = len(V); V += [v.co.copy() for v in ob.data.vertices]; F += [[i + k for i in p.vertices] for p in ob.data.polygons]
    if suelo:
        k = len(V); V += [Vector((-9, -9, -.02)), Vector((9, -9, -.02)), Vector((9, 9, -.02)), Vector((-9, 9, -.02))]; F += [[k, k + 1, k + 2, k + 3]]
    bvh = BVHTree.FromPolygons(V, F)
    zmax = max(v.co.z for ob in objs for v in ob.data.vertices) or 1
    random.seed(mod.nombre)
    for ob, cols in zip(objs, colores):
        me = ob.data; me.update()
        att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for v, c in zip(me.vertices, cols):
            n = v.normal; p = v.co + n * .012
            a = n.orthogonal().normalized(); b = n.cross(a)
            libre = 0
            for d in _DIR:
                w = a * d.x + b * d.y + n * d.z
                h = bvh.ray_cast(p, w, dist_ao)
                libre += 1 if h[0] is None else (h[3] / dist_ao) ** 2
            oc = 1 - ao * (1 - libre / len(_DIR)) * .8
            g = 1 - alto_grad * (1 - min(1, max(0, v.co.z / zmax)))
            sol = 1 + .10 * max(0, n.dot(Vector((-.4, .55, .73))))
            mo = 1 + moteado * (noise.noise(v.co * 3.1) * 1.3 + noise.noise(v.co * 11.0) * .8)
            k = max(0, oc) * g * sol * mo
            att.data[v.index].color = (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1)
    return _junta(mod.nombre, objs), _luz(mod)

def _junta(nombre, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = objs[0]; o.name = nombre; o.data.name = nombre
    o.data.materials.clear(); o.data.materials.append(material('mate'))
    return o

def _luz(mod):
    if not mod.luces: return None
    V, F = une(*[p for p, _ in mod.luces])
    o = _obj(mod.nombre + '_g', V, F)
    att = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); i = 0
    for p, c in mod.luces:
        for v in p[0]:
            col = c(v) if callable(c) else lin(c); att.data[i].color = (*col, 1); i += 1
    o.data.materials.append(material('brillo'))
    return o

def material(nombre):
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree
    bs = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    nt.links.new(a.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = .85; bs.inputs['Metallic'].default_value = 0
    if 'Specular IOR Level' in bs.inputs: bs.inputs['Specular IOR Level'].default_value = .2
    if nombre == 'brillo':
        nt.links.new(a.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1.0
    return m

def exporta(ruta, **kw):
    base = dict(filepath=ruta, export_format='GLB', export_apply=False, export_yup=True, export_materials='EXPORT',
                export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=False)
    base.update(kw)
    bpy.ops.export_scene.gltf(**base)

# ---------- lámina de vista previa ----------
def lamina(objs, ruta, cols=5, paso=(4.2, 5.2), res=1600, cam_el=14, frente=1, muestras=24, fondo=0xcdbb8e):
    """coloca los objetos (cada uno = lista [malla, brillo]) en rejilla y la renderiza como se ve en el juego (de frente y un poco de arriba)"""
    sc = bpy.context.scene; filas = math.ceil(len(objs) / cols)
    for i, grupo in enumerate(objs):
        x = -frente * (i % cols - (cols - 1) / 2) * paso[0]; z = -(i // cols) * paso[1]
        for o in grupo:
            if o: o.location = (x, 0, z)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*lin(fondo), 1); bg.inputs['Strength'].default_value = .75
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 2.6; l.angle = .2; o = bpy.data.objects.new('sol', l); sc.collection.objects.link(o)
    o.rotation_euler = (math.radians(-45 * frente), math.radians(-28), 0)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c
    ancho = cols * paso[0]; alto = filas * paso[1]
    cam.ortho_scale = max(ancho, alto)
    el = math.radians(cam_el); centro = Vector((0, 0, -(filas - 1) * paso[1] / 2 + paso[1] * .3))
    d = Vector((0, frente * math.cos(el), math.sin(el))); c.location = centro + d * 40
    c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = int(res * ancho / max(ancho, alto)); sc.render.resolution_y = int(res * alto / max(ancho, alto))
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = muestras; sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = ruta; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
    bpy.ops.render.render(write_still=True)

def reduce(o, tris):
    """recorta triángulos conservando el color por vértice"""
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; _aplica(o)
