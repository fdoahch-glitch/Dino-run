# Poderes de la pista hechos en Blender: cada uno es un objeto 3D (la cara que ve el jugador es +Y) y su ícono del marcador.
# Uso:  python kit_poderes.py salida.glb carpeta_iconos [lamina.jpg]
import bpy, math, os, random, sys
from mathutils import Vector, Matrix, noise
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'comun'))
from modela import *
TAU = math.tau
def V(*a): return Vector(a)
ORO, ORO2, BLANCO, NEGRO = 0xffc62e, 0xd98a12, 0xfff8e8, 0x2a1a10

def liso(o, parte, col): o.duro(parte, col, liso=True)
def xz(pts, y0, y1):
    """polígono (x,z) visto de frente, extruido entre las profundidades y0 e y1"""
    return placa([(x, (y0 + y1) / 2, z) for x, z in pts], abs(y1 - y0))
def estrella(o, c, r, col=0xfff3a0):
    pts = [(c[0] + math.cos(a) * (r if i % 2 == 0 else r * .38), c[2] + math.sin(a) * (r if i % 2 == 0 else r * .38))
           for i, a in ((i, math.pi / 2 + i * math.pi / 4) for i in range(8))]
    o.brilla(xz(pts, c[1] - .03, c[1] + .03), col)

def magnet(o):
    pts = [V(-.46, 0, .5)] + [V(math.cos(a) * .46, 0, -.06 + math.sin(a) * .46) for a in [math.pi + i / 14 * math.pi for i in range(15)]] + [V(.46, 0, .5)]
    o.blando([(tubo(pts, [.22] * len(pts), 16), 0xe8231a)], voxel=.025, tris=2200, suave=1)
    for x in (-.46, .46):
        liso(o, cono((x, 0, .45), (x, 0, .78), .245, .245, 20), 0xeef2f6)
        liso(o, toro((x, 0, .47), .235, .035, n=24), ORO)
        estrella(o, (x * 1.45, .12, .86), .16)
    estrella(o, (0, .2, .62), .2, 0x9fe8ff)

def forma_escudo(k):
    P = [(0, .82), (.3, .66), (.68, .66), (.68, .1), (.52, -.34), (.28, -.62), (0, -.82), (-.28, -.62), (-.52, -.34), (-.68, .1), (-.68, .66), (-.3, .66)]
    return [(x * k, z * k) for x, z in P]

def huella(o, c, k, col):
    cx, y, cz = c
    liso(o, elip((cx, y, cz - .12 * k), (.19 * k, .07, .2 * k)), col)
    for a in (-.62, 0, .62):
        p = V(cx + math.sin(a) * .3 * k, y, cz + math.cos(a) * .24 * k - .03 * k)
        liso(o, elip(p, (.095 * k, .07, .17 * k), (0, a, 0)), col)
        liso(o, cono(p + V(math.sin(a), 0, math.cos(a)) * .13 * k, p + V(math.sin(a), 0, math.cos(a)) * .27 * k, .05 * k, .004, 8), col)

def shield(o):
    o.duro(xz(forma_escudo(1.0), -.1, .08), ORO)
    o.duro(xz(forma_escudo(.84), .08, .17), 0x1f86e8)
    o.duro(xz([(x, z) for x, z in forma_escudo(.62)], .17, .22), 0x46b4ff)
    huella(o, (0, .24, .02), .95, BLANCO)
    for x, z in ((0, .72), (-.6, .59), (.6, .59), (-.45, -.34), (.45, -.34), (0, -.72)):
        liso(o, elip((x, .1, z), (.055, .055, .055), sub=2), 0xfff0a8)
    estrella(o, (.62, .26, .74), .17)

def texto(o, cuerpo, tam, ext, col, y=0, z=0, bisel=.02):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = cuerpo; cu.size = tam; cu.extrude = ext; cu.bevel_depth = bisel; cu.bevel_resolution = 2
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.offset = tam * .028
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    M = Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    parte = ([M @ v.co for v in me.vertices], [list(p.vertices) for p in me.polygons])
    bpy.data.objects.remove(ob); o.duro(parte, col)

def x2(o):
    liso(o, cono((0, -.14, 0), (0, .02, 0), .8, .8, 40), ORO)
    liso(o, cono((0, .02, 0), (0, .07, 0), .64, .64, 40), 0xff8a1a)
    liso(o, toro((0, .03, 0), .72, .09, rot=(math.pi / 2, 0, 0), n=40), 0xffd54a)
    texto(o, '×2', .86, .09, 0xfffdf0, y=.2, z=.0)
    estrella(o, (-.66, .2, .58), .2); estrella(o, (.7, .2, -.5), .13)

def pluma(c, ang, L, W, y):
    d = V(math.cos(ang), 0, math.sin(ang)); n = V(-d.z, 0, d.x)
    return placa([V(c[0], y, c[1]), V(c[0], y, c[1]) + d * L * .45 + n * W, V(c[0], y, c[1]) + d * L, V(c[0], y, c[1]) + d * L * .5 - n * W], .07)

def dj(o):
    for s in (-1, 1):
        for i, (a, L) in enumerate([(.85, .78), (.5, .86), (.15, .8), (-.2, .66), (-.55, .5)]):
            ang = a if s > 0 else math.pi - a
            o.duro(pluma((s * .18, -.1), ang, L, .13, -.04 * i), [0xffffff, 0xe8f6ff, 0xd2ecff, 0xbfe2ff, 0xaad6ff][i])
    liso(o, elip((0, .08, -.16), (.34, .26, .43)), lambda co: lin(0x58c832).lerp(lin(0x2f8f1e), 1 if noise.noise(co * 6) > .18 else 0))
    for z, k in ((.38, 1.0), (.68, .78)):
        o.duro(xz([(0, z + .26 * k), (.36 * k, z - .08 * k), (.2 * k, z - .14 * k), (0, z + .06 * k), (-.2 * k, z - .14 * k), (-.36 * k, z - .08 * k)], .12, .3), 0xc8ff5a)

def palas(o):
    # alas de pterodáctilo: hueso y membrana con dedos
    for s in (-1, 1):
        P = [(.06, -.05), (.36, .42), (.66, .62), (1.02, .36), (.86, .14), (.92, -.14), (.66, -.06), (.62, -.36), (.4, -.2), (.28, -.46), (.06, -.34)]
        o.duro(xz([(s * x, z) for x, z in P], -.05, .03), lambda co: lin(0xff9a3a).lerp(lin(0xb4331a), min(1, max(0, .5 - co.z))))
        hu = [V(s * .06, .05, -.1), V(s * .34, .08, .42), V(s * .66, .08, .63), V(s * 1.04, .05, .37)]
        o.blando([(tubo(hu, [.11, .085, .07, .02], 10), 0x8a3a14)], voxel=.022, tris=500, suave=1)
        for fin in ((.93, -.14), (.63, -.36), (.29, -.46)):
            liso(o, cono((s * .36, .06, .4), (s * fin[0], .04, fin[1]), .04, .008, 8), 0x8a3a14)
        liso(o, cono((s * .66, .1, .63), (s * .6, .14, .84), .05, .004, 8), BLANCO)
    liso(o, elip((0, .05, -.18), (.15, .14, .26)), 0xd9642a)
    liso(o, elip((0, .14, .1), (.14, .13, .14)), 0xe8782e)
    liso(o, cono((0, .2, .1), (0, .5, .0), .08, .006, 10), 0xffd23a)
    for s in (-1, 1): liso(o, elip((s * .07, .24, .15), (.035, .025, .035), sub=2), NEGRO)

def pfuego(o):
    # llamas redondeadas: tres capas, cada una con sus lenguas
    for k, z0, y, col in [(1.0, 0, -.06, 0xe82a08), (.72, -.14, .2, 0xff8a10), (.44, -.26, .42, 0xffe23a)]:
        P = [(elip((0, y, z0 - .2 * k), (.5 * k, .24 * k, .42 * k)), col)]
        for pts, r0 in [([(0, -.1), (.1, .35), (-.04, .62), (.04, .98)], .34), ([(.24, -.2), (.5, .1), (.46, .34), (.6, .6)], .22),
                        ([(-.24, -.2), (-.5, .06), (-.44, .3), (-.56, .5)], .22)]:
            c = curva([(x * k, y, z * k + z0) for x, z in pts], 10)
            P.append((tubo(c, [max(.012, r0 * k * (1 - i / 9.4)) for i in range(10)], 12), col))
        o.blando(P, voxel=.022, tris=900, suave=2)
    for x, z in ((-.62, .7), (.68, .72), (.34, 1.02)): estrella(o, (x, .1, z), .11, 0xffb020)

def huevo(o, c, k, col, mota, giro=0):
    def f(co): return lin(mota) if noise.noise(co * 7.5) > .2 else lin(col)
    o.blando([(elip((c[0], c[1], c[2]), (.3 * k, .3 * k, .4 * k), (0, giro, 0), sub=4), f)], voxel=.022, tris=900, suave=1)

def ptorm(o):
    huevo(o, (-.42, -.05, -.22), .95, 0xfff0d0, 0x4f9e3a, -.3)
    huevo(o, (.44, -.05, -.25), .9, 0xffd9a0, 0xc85a14, .3)
    huevo(o, (0, .12, .18), 1.18, 0xfff6e2, 0x2f86c8)
    for x, z in ((-.5, .5), (.55, .55), (0, .9)): estrella(o, (x, .1, z), .17)
    for x in (-.3, .32):
        for i in range(3): o.brilla(cono((x + i * .06, 0, -.72 - i * .02), (x + i * .06, 0, -.95 - (i == 1) * .1), .018, .003, 6), 0xfff3a0)

def plento(o):
    for z in (-.72, .72):
        liso(o, cono((0, 0, z - .1), (0, 0, z + .1), .56, .56, 28), ORO)
        liso(o, toro((0, 0, z), .56, .05, n=32), 0xffe27a)
    for a in (-.62, math.pi + .62, math.pi / 2 + 3.14):
        liso(o, cono((math.cos(a) * .47, math.sin(a) * .47, -.66), (math.cos(a) * .47, math.sin(a) * .47, .66), .055, .055, 10), ORO2)
    for s in (-1, 1):  # vidrio: dos bulbos con arena turquesa
        liso(o, une(cono((0, 0, s * .06), (0, 0, s * .26), .07, .3, 24, tapa=False), cono((0, 0, s * .26), (0, 0, s * .46), .3, .4, 24, tapa=False),
                    cono((0, 0, s * .46), (0, 0, s * .63), .4, .34, 24, tapa=False)), 0x1fb4d8 if s < 0 else 0xbdf4ff)
    liso(o, toro((0, 0, 0), .09, .045, n=20), ORO)
    liso(o, cono((0, 0, .06), (0, 0, .42), .09, .345, 24), 0x22c0e0)
    estrella(o, (-.3, .45, .4), .15, 0xffffff); estrella(o, (.62, .2, .1), .12, 0x9ff4ff)

def proca(o):
    def pied(co): return lin(0xa8825a).lerp(lin(0x7a5c40), min(1, max(0, noise.noise(co * 3) * 3 + .5)))
    o.blando([(une(elip((0, 0, .06), (.56, .46, .5)), elip((.3, .05, .3), (.3, .3, .26)), elip((-.34, 0, .22), (.3, .3, .3)), elip((.05, .05, -.24), (.4, .34, .26))), pied)],
             voxel=.03, tris=2200, suave=1, rugoso=.07, escala_r=4)
    for s in (-1, 1):
        for z, k in ((-.52, 1.0), (-.78, .72)):
            o.duro(xz([(s * .52 * k, z - .14), (s * .2, z + .08), (s * .46 * k, z + .1)], -.02, .14), 0xffd23a)
    o.duro(xz([(0, .92), (.3, .58), (.13, .58), (.13, .36), (-.13, .36), (-.13, .58), (-.3, .58)], .3, .48), 0x8cf04a)
    for i, p in enumerate([(-.66, 0, .52), (.7, 0, .12)]): o.blando([(elip(p, (.13, .12, .12)), pied)], voxel=.025, tris=160, suave=0, rugoso=.03)

PODERES = [magnet, shield, x2, dj, palas, pfuego, ptorm, plento, proca]

def iconos(hechos, carpeta, px=144, margen=1.08):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('i'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (1, .96, .88, 1); bg.inputs['Strength'].default_value = .9
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.4; s = bpy.data.objects.new('s', l); sc.collection.objects.link(s); s.rotation_euler = (math.radians(-45), math.radians(-28), 0)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x = sc.render.resolution_y = px; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    d = V(.25, 1, .22).normalized(); c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    os.makedirs(carpeta, exist_ok=True)
    for n, g in hechos:
        for m, gg in hechos:
            for ob in gg:
                if ob: ob.hide_render = m != n
        pts = [v.co for ob in g if ob for v in ob.data.vertices]
        lo = V(*[min(p[i] for p in pts) for i in range(3)]); hi = V(*[max(p[i] for p in pts) for i in range(3)])
        cen = (lo + hi) / 2; cam.ortho_scale = max(hi.x - lo.x, hi.z - lo.z) * margen; c.location = cen + d * 20
        sc.render.filepath = os.path.join(carpeta, n + '.png'); bpy.ops.render.render(write_still=True)
    for _, g in hechos:
        for ob in g:
            if ob: ob.hide_render = False
    sc.render.film_transparent = False
    bpy.data.objects.remove(s); bpy.data.objects.remove(c)

if __name__ == '__main__':
    out, ico = sys.argv[1], sys.argv[2]
    limpia(); hechos = []
    for f in PODERES:
        random.seed(f.__name__); o = Modelo(f.__name__); f(o)
        r = construye(o, ao=.7, alto_grad=.0, moteado=.02, suelo=False, dist_ao=.3)
        for x in r:
            if x: reduce(x, 4000)
        hechos.append((f.__name__, r))
        print(f.__name__, sum(len(p.vertices) - 2 for x in r if x for p in x.data.polygons), flush=True)
    exporta(out)
    iconos(hechos, ico)
    if len(sys.argv) > 3: lamina([g for _, g in hechos], sys.argv[3], cols=5, paso=(2.5, 2.3), res=1500, cam_el=8, fondo=0x4a7a50)
