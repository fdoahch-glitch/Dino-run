# Las 10 piezas especiales para la Tienda y Mi Colección.   python piezas.py carpeta [z1,z2...] [px]
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix, noise
import estudio as E
from estudio import M
from modela import elip, cono, tubo, curva, placa, une, lin
def V(*a): return Vector(a)

def obj(nom, v, f, mat, liso=True, bisel=0, filo=None):
    o = M._obj(nom, v, f)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if bisel: m = o.modifiers.new('b', 'BEVEL'); m.width = bisel; m.segments = 2; m.limit_method = 'ANGLE'; M._aplica(o)
    for p in o.data.polygons: p.use_smooth = liso
    if filo: m = o.modifiers.new('e', 'EDGE_SPLIT'); m.split_angle = math.radians(filo); M._aplica(o)
    o.data.materials.append(mat); return o
def fundir(nom, partes, mat, vox=.02, suave=6, ruido=0, escala=3):
    o = M._obj(nom, *une(*partes)); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; M._aplica(o); m = o.modifiers.new('s', 'SMOOTH'); m.iterations = suave; m.factor = .6; M._aplica(o)
    if ruido:
        o.data.update(); N = [v.normal.copy() for v in o.data.vertices]
        for v, n in zip(o.data.vertices, N): v.co += n * ruido * (noise.noise(v.co * escala) + .4 * noise.noise(v.co * escala * 3))
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(mat); return o
def pinta(o, fn):
    o.data.update(); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v, d in zip(o.data.vertices, a.data): d.color = (*fn(v.co), 1)
def mezcla(a, b, k): return lin(a).lerp(lin(b), min(1, max(0, k)))

def gema(nom, hexa, emite=.18, rug=.04):
    m = E.mate(hexa, rug, 1, .25, emite); p = m.node_tree.nodes['Principled BSDF']; p.inputs['IOR'].default_value = 2.2; return m
def prisma(c, eje, r, h, n=6, punta=.45):
    """cristal de n caras con punta"""
    e = V(*eje).normalized(); c = V(*c); u = e.orthogonal().normalized(); w = e.cross(u); v = []
    for k, rr in ((0, r * .78), (h * (1 - punta), r)): v += [c + e * k + (u * math.cos(i / n * math.tau) + w * math.sin(i / n * math.tau)) * rr for i in range(n)]
    v.append(c + e * h); v.append(c - e * r * .3); f = []
    for i in range(n): j = (i + 1) % n; f += [[i, j, n + j, n + i], [n + i, n + j, 2 * n], [j, i, 2 * n + 1]]
    return v, f
def racimo(lista, mats):
    for i, (c, eje, r, h) in enumerate(lista): obj('c%d' % i, *prisma(c, eje, r, h), mats[i % len(mats)], False, .018)
def roca(c, r, mat, semilla=0, n=14):
    random.seed(semilla); partes = [elip(V(*c) + V(random.uniform(-.6, .6) * r[0], random.uniform(-.5, .5) * r[1], random.uniform(-.3, .3) * r[2]), [x * random.uniform(.45, .75) for x in r], sub=2) for _ in range(n)]
    return fundir('roca', partes + [elip(c, r)], mat, .025, 1, .05, 4)

def z1():
    a, b, c = gema('a', 0x22b8ff, .25), gema('b', 0x0a6ae0, .2), gema('c', 0x9ae8ff, .35)
    racimo([((0, 0, .15), (0, 0, 1), .27, 1.35), ((-.28, -.06, .15), (-.55, -.1, 1), .19, .95), ((.3, -.05, .15), (.6, -.15, 1), .18, .9), ((-.12, -.3, .1), (-.3, -.7, .8), .13, .6), ((.2, -.28, .1), (.45, -.6, .7), .12, .55), ((.05, .2, .15), (.15, .4, 1), .18, 1.0)], [a, b, c])
    roca((0, 0, .08), (.55, .42, .18), E.mate(0x3a4660, .7), 1); return (.15, -1, .3)
def z2():
    a, b = gema('a', 0xe0105a, .16), gema('b', 0xff4a86, .28); n = 8; v = []
    anillos = [(.36, .62, 0), (.6, .48, .5), (.84, .2, 0), (.84, .08, 0), (.52, -.34, .5), (.25, -.62, 0)]
    for r, z, g in anillos: v += [V(math.cos((i + g) / n * math.tau) * r, z, math.sin((i + g) / n * math.tau) * r) for i in range(n)]
    v = [V(p.x, -p.z * .7, p.y) for p in v]; f = []
    for k in range(len(anillos) - 1):
        for i in range(n):
            j = (i + 1) % n; p, q = k * n, (k + 1) * n
            f += [[p + i, p + j, q + i], [q + i, p + j, q + j]] if anillos[k][2] < anillos[k + 1][2] else [[p + i, q + j, q + i], [p + i, p + j, q + j]] if anillos[k][2] > anillos[k + 1][2] else [[p + i, p + j, q + j, q + i]]
    f.append(list(range(n))); f.append([(len(anillos) - 1) * n + i for i in range(n)])
    o = obj('g', v, f, a, False, .012); o.data.materials.append(b)
    for i, p in enumerate(o.data.polygons): p.material_index = 1 if (i * 7) % 5 < 2 else 0
    return (.12, -1, .1)
def z3():
    random.seed(3); o = fundir('m', [elip((0, 0, 0), (.95, .5, .5), (0, -.5, 0))] + [elip((random.uniform(-.7, .7), random.uniform(-.2, .2), random.uniform(-.2, .2) + 0), (.3, .26, .26), sub=2) for _ in range(12)], E.mate(None, .32, .3, .65), .025, 1, .11, 3.2)
    for v in o.data.vertices: v.co.z += v.co.x * .45
    pinta(o, lambda p: mezcla(0x222b3c, 0x8290a8, noise.noise(p * 3.5) * 1.3 + .3))
    brasa = E.mate(0xff6a10, .3, 0, 0, 1.6)
    for i in range(3):
        p0 = V(-.6 + i * .35, -.6, -.15 + i * .2); pts = []
        for k in range(6):
            p = p0 + V(k * .11 + random.uniform(-.04, .04), 0, k * .06 + random.uniform(-.09, .09)); h = o.ray_cast(p, V(0, 1, 0))
            if h[0]: pts.append(h[1] + V(0, -.004, 0))
        if len(pts) > 2: obj('g%d' % i, *tubo(pts, [.012 + .024 * math.sin(math.pi * (k + .5) / len(pts)) for k in range(len(pts))], 8), brasa)
    return (.1, -1, .2)
def colmillo(ejes, radios, mat, aplasta=.55, seg=28):
    P = curva(ejes, 40); R = curva([V(r, 0, 0) for r in radios], 40); v = []; f = []
    for i, p in enumerate(P):
        t = (P[min(39, i + 1)] - P[max(0, i - 1)]).normalized(); u = V(0, 1, 0); w = t.cross(u).normalized()
        for k in range(seg): a = k / seg * math.tau; r = max(.004, R[i].x); v.append(p + w * math.cos(a) * r + u * math.sin(a) * r * aplasta * (1 - .25 * abs(math.cos(a))))
    for i in range(39):
        for k in range(seg): j = (k + 1) % seg; f.append([i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k])
    f.append(list(range(seg))); f.append([39 * seg + k for k in range(seg)]); return obj('d', v, f, mat), P
def z4():
    o, P = colmillo([(-.05, 0, -.3), (0, 0, .1), (.1, 0, .55), (.34, 0, .95), (.66, 0, 1.18)], [.44, .42, .3, .15, .004], E.mate(None, .16, .8))
    pinta(o, lambda p: mezcla(0x8a4416, 0xf6e2b4, (p.z + .06 * noise.noise(p * 7) - .02) * 2.6).lerp(lin(0xfffaec), max(0, min(1, (p.z - .75) * 2))) * (1 + .12 * noise.noise(V(p.x * 14, p.y * 14, p.z * 2))))
    r = fundir('raiz', [elip((-.08, 0, -.45), (.42, .27, .26)), elip((-.3, 0, -.62), (.2, .2, .24), (0, .5, 0)), elip((.16, 0, -.6), (.19, .2, .26), (0, -.3, 0))], E.mate(None, .55), .02, 4, .03, 6)
    pinta(r, lambda p: mezcla(0x3c1c0a, 0xa4662c, noise.noise(p * 6) + .5)); return (.05, -1, .12)
def z5():
    o = fundir('h', [elip((0, 0, 0), (.62, .62, .8)), elip((0, 0, -.14), (.66, .66, .66))], E.mate(None, .07, 1), .02, 10)
    def col(p):
        base = mezcla(0xd83c04, 0xffc02a, (p.z + .55) * .75 + .2 * noise.noise(p * 2.2)); m = noise.noise(p * 4.3)
        return base.lerp(lin(0x8a1402), min(1, max(0, (m - .22) * 6)))
    pinta(o, col); p = o.data.materials[0].node_tree.nodes['Principled BSDF']; p.inputs['Emission Color'].default_value = (*lin(0xff7a10), 1); p.inputs['Emission Strength'].default_value = .16
    paja = E.mate(0x8a5a22, .7)
    random.seed(5)
    for i in range(46):
        a = random.uniform(0, math.tau); r = random.uniform(.5, .72); z = random.uniform(-.82, -.66); t = V(-math.sin(a), math.cos(a), random.uniform(-.12, .12))
        c = V(math.cos(a) * r, math.sin(a) * r, z); obj('p%d' % i, *tubo([c - t * .3, c + V(math.cos(a) * .05, math.sin(a) * .05, 0), c + t * .3], [.018, .026, .012], 8), paja)
    return (.1, -1, .25)
def z6():
    o, P = colmillo([(-.62, 0, -.55), (-.62, 0, .12), (-.3, 0, .62), (.22, 0, .72), (.66, 0, .45), (.82, 0, .02)], [.2, .25, .21, .15, .085, .004], E.mate(None, .09, 1, .2), .6)
    pinta(o, lambda p: mezcla(0x0c1220, 0x39557a, noise.noise(V(p.x * 3, p.y * 3, p.z * 3)) + .35))
    r = fundir('base', [elip((-.64, 0, -.62), (.3, .22, .26)), elip((-.8, 0, -.45), (.17, .17, .17)), elip((-.46, 0, -.76), (.2, .18, .16))], E.mate(0xe8cf98, .42, .3), .018, 4, .025, 7)
    obj('aro', *tubo([V(-.64, 0, -.42) + V(.25 * math.cos(i / 16 * math.tau), .17 * math.sin(i / 16 * math.tau), 0) for i in range(17)], [.045] * 17, 8), E.mate(0xd89a20, .22, .5, .8))
    return (.0, -1, .12)
def z7():
    a, b, c = gema('a', 0x2a62ff, .3), gema('b', 0x6a2ae8, .25), gema('c', 0x40d8ff, .4)
    L = [((0, 0, .1), (0, 0, 1), .2, 1.3)]
    for i in range(7):
        an = i / 7 * math.tau + .3; L.append(((math.cos(an) * .24, math.sin(an) * .18, .08), (math.cos(an), math.sin(an) * .7, 1.0 + (i % 3) * .25), .13 + .03 * (i % 2), .68 + .14 * (i % 3)))
    racimo(L, [c, a, b]); roca((0, 0, -.02), (.66, .5, .26), E.mate(0x6a5240, .75), 7)
    o = obj('aro', *tubo([V(math.cos(i / 40 * math.tau) * .72, math.sin(i / 40 * math.tau) * .5, .5 + .1 * math.sin(i / 40 * math.tau * 2)) for i in range(41)], [.014] * 41, 6), E.mate(0x8af0ff, .3, 0, 0, 2.5)); return (.12, -1, .32)
def z8():
    roca((0, .16, 0), (.92, .2, .86), E.mate(0xc49a62, .75), 8, 10)
    m = E.mate(None, .4, .3)
    def hoja(c, ang, largo, ancho):
        R = Matrix.Rotation(ang, 4, 'Y'); c = V(*c); n = 22; izq, der = [], []
        for i in range(n):
            t = i / (n - 1); w = ancho * math.sin(math.pi * t ** .75) * (1 + .09 * math.sin(t * 34)) + .006
            izq.append((t * largo, w)); der.append((t * largo, -w))
        pts = [V(x, 0, z) for x, z in [(t, w) for t, w in izq] + [(t, w) for t, w in der[::-1]]]
        o = obj('h', *placa([R @ p + c for p in pts], .045, (0, 1, 0)), m, False, .012)
        pinta(o, lambda p: mezcla(0x6a2410, 0xc05a24, noise.noise(p * 5) + .5))
        nerv = E.mate(0xf2b878, .4, .3); d = R @ V(1, 0, 0); l = R @ V(0, 0, 1); y = V(0, -.035, 0)
        obj('n', *tubo([c - d * .12 + y, c + d * largo * .5 + y, c + d * largo * .96 + y], [.04, .028, .006], 8), nerv)
        for i in range(1, 7):
            t = i / 7.5; w = ancho * math.sin(math.pi * (t + .12) ** .75) * .82
            for s in (-1, 1): obj('v', *tubo([c + d * largo * t + y, c + d * largo * (t + .09) + l * s * w * .6 + y, c + d * largo * (t + .15) + l * s * w + y], [.02, .012, .003], 6), nerv)
    hoja((-.62, -.16, -.55), -.82, 1.65, .38); return (.0, -1, .08)
def z9():
    m = E.mate(None, .34, .35); a, b = V(-.6, 0, -.6), V(.6, 0, .6); d = (b - a).normalized(); l = V(-d.z, 0, d.x)
    o = fundir('h', [cono(a, a.lerp(b, .5), .2, .15, 24), cono(a.lerp(b, .5), b, .15, .2, 24)] + [elip(e + l * s * .2 + d * k * .06, (.27, .24, .27)) for e, k in ((a, -1), (b, 1)) for s in (-1, 1)], m, .016, 8)
    pinta(o, lambda p: mezcla(0xc08440, 0xffeac0, noise.noise(p * 3) * .8 + .62))
    surco = E.mate(0x6a3a14, .6)
    def graba(pts):
        h = [o.ray_cast(V(p.x, -1, p.z), V(0, 1, 0)) for p in pts]; q = [x[1] + V(0, -.006, 0) for x in h if x[0]]
        if len(q) > 1: obj('g', *tubo(q, [.022] * len(q), 8), surco)
    # espiral, huella y franjas grabadas
    graba([V(0, 0, 0) + (d * math.cos(t) + l * math.sin(t)) * (.012 + t * .0105) for t in [i * .45 for i in range(26)]])
    for k in (-.55, -.42, .42, .55): graba([d * k + l * s * .03 for s in range(-4, 5)])
    return (.0, -1, .1)
def z10():
    random.seed(10); marron = E.mate(None, .45, .2)
    core = fundir('n', [elip((0, 0, 0), (.6, .6, .68))], E.mate(0x4a1c0a, .6), .03, 2)
    n = 88; oro = math.pi * (3 - 5 ** .5)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * oro; p = V(math.cos(a) * r * .6, math.sin(a) * r * .6, z * .68); no = V(p.x / .36, p.y / .36, p.z / .46).normalized()
        u = (V(0, 0, 1) - no * no.z).normalized(); w = no.cross(u); s = .135 * (.55 + .45 * r)
        base = [p + w * s - no * .03, p + u * s * .75, p - w * s - no * .03, p - u * s * .75]; tip = p + no * .15 + u * s * .75
        o = obj('e%d' % i, base + [tip], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]], marron, False, .02)
        k = random.random(); pinta(o, lambda q, p=p, no=no, k=k: mezcla(0x7a2e10, 0xe89848, (q - p).dot(no) * 7.5 + k * .2 - .08))
    # ámbar que brilla en la punta
    obj('a', *elip((0, 0, .74), (.14, .14, .17)), gema('am', 0xffa414, .9))
    base = E.mate(0xb2482a, .7); roca((0, .1, -.66), (.66, .4, .14), base, 11)
    return (.1, -1, .28)
TODAS = [z1, z2, z3, z4, z5, z6, z7, z8, z9, z10]

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); solo = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None; px = int(sys.argv[3]) if len(sys.argv) > 3 else 560
    for f in TODAS:
        if solo and f.__name__ not in solo: continue
        M.limpia(); mira = f(); objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        E.luces((0, 0, .2), .9, .7); E.encuadra(objs, mira); E.rinde(os.path.join(out, f.__name__ + '.png'), px, 48 if px > 400 else 20); print('ok', f.__name__, flush=True)
