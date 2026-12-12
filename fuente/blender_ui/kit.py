# Kit de interfaz de Dino Run modelado y renderizado en Blender (bpy 5.x, Cycles).
# Uso: /tmp/bv/bin/python kit.py SALIDA [--fast] [pieza ...]
# Cada pieza es una escena propia: cámara ortográfica cenital, fondo transparente,
# atrapa-sombras para hornear la sombra en el alfa. Salida PNG (luego se pasa a webp).
import bpy, bmesh, math, sys, os, random
from mathutils import Vector

ARGS = [a for a in sys.argv[1:]]
OUT = ARGS[0] if ARGS else "/tmp/uikit"
FAST = "--fast" in ARGS
ONLY = [a for a in ARGS[1:] if not a.startswith("--")]
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- escena base
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24 if FAST else 96
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception: pass
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.75, 0.82, 0.95, 1); bg.inputs[1].default_value = 0.55
    return sc

def camera(sc, W, H, px_per_unit=100):
    cam = bpy.data.cameras.new("C"); cam.type = "ORTHO"; cam.ortho_scale = max(W, H)
    o = bpy.data.objects.new("C", cam); o.location = (0, 0, 20); sc.collection.objects.link(o); sc.camera = o
    sc.render.resolution_x = int(W * px_per_unit); sc.render.resolution_y = int(H * px_per_unit)
    sc.render.resolution_percentage = 50 if FAST else 100
    return o

def lights(sc, k=1.0):
    s = bpy.data.lights.new("Sun", "SUN"); s.energy = 3.2 * k; s.angle = math.radians(14); s.color = (1, 0.95, 0.86)
    o = bpy.data.objects.new("Sun", s); o.rotation_euler = (math.radians(38), math.radians(-24), math.radians(-30)); sc.collection.objects.link(o)
    a = bpy.data.lights.new("Fill", "AREA"); a.energy = 900 * k; a.size = 14; a.color = (0.85, 0.9, 1)
    o = bpy.data.objects.new("Fill", a); o.location = (-8, 8, 12); o.rotation_euler = (math.radians(-30), math.radians(-30), 0); sc.collection.objects.link(o)
    r = bpy.data.lights.new("Rim", "AREA"); r.energy = 500 * k; r.size = 6; r.color = (1, 0.85, 0.6)
    o = bpy.data.objects.new("Rim", r); o.location = (8, -8, 6); o.rotation_euler = (math.radians(50), math.radians(40), 0); sc.collection.objects.link(o)

def catcher(sc, W, H):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    p = bpy.context.object; p.scale = (W * 2, H * 2, 1); p.is_shadow_catcher = True
    return p

# ---------------------------------------------------------------- materiales
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; return m, nt, nt.nodes["Principled BSDF"]

def link(nt, a, b): nt.links.new(a, b)

def ramp(nt, stops):
    r = nt.nodes.new("ShaderNodeValToRGB"); cr = r.color_ramp
    for i, (p, c) in enumerate(stops):
        e = cr.elements[i] if i < 2 else cr.elements.new(p)
        e.position = p; e.color = (*c, 1)
    return r

def hexc(h):
    h = h.lstrip("#"); v = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in v)

def wood(name="wood", light="#c47a3a", mid="#8f4f20", dark="#56290d", scale=1.0, rot=0.0):
    """Veta de madera: ruido muy estirado a lo largo de X (vetas) + nudos suaves."""
    m, nt, b = mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.18 * scale, 5.0 * scale, 1); mp.inputs["Rotation"].default_value = (0, 0, rot)
    link(nt, tc.outputs["Object"], mp.inputs[0])
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.6; nz.inputs["Detail"].default_value = 3; nz.inputs["Distortion"].default_value = 0.4
    link(nt, mp.outputs[0], nz.inputs[0])
    nz2 = nt.nodes.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = 9; nz2.inputs["Detail"].default_value = 8
    link(nt, mp.outputs[0], nz2.inputs[0])
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "FLOAT"; mx.inputs[0].default_value = 0.3
    link(nt, nz.outputs["Fac"], mx.inputs[2]); link(nt, nz2.outputs["Fac"], mx.inputs[3])
    r = ramp(nt, [(0.30, hexc(dark)), (0.5, hexc(mid)), (0.68, hexc(light))])
    link(nt, mx.outputs[0], r.inputs[0]); link(nt, r.outputs[0], b.inputs["Base Color"])
    bm = nt.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.25; bm.inputs["Distance"].default_value = 0.02
    link(nt, nz2.outputs["Fac"], bm.inputs["Height"]); link(nt, bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Coat Weight"].default_value = 0.35; b.inputs["Coat Roughness"].default_value = 0.3
    return m

def bark(name="bark"):
    """Corteza de tronco: surcos verticales (ruido estirado) + placas (voronoi), relieve fuerte."""
    m, nt, b = mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (3.0, 3.0, 0.25); link(nt, tc.outputs["Object"], mp.inputs[0])
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.5; nz.inputs["Detail"].default_value = 10; nz.inputs["Roughness"].default_value = 0.65
    link(nt, mp.outputs[0], nz.inputs[0])
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 1.6
    link(nt, mp.outputs[0], vo.inputs[0])
    cr = ramp(nt, [(0.0, (0, 0, 0)), (0.08, (1, 1, 1))]); link(nt, vo.outputs["Distance"], cr.inputs[0])
    mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "MULTIPLY"; link(nt, nz.outputs["Fac"], mx.inputs[0]); link(nt, cr.outputs[0], mx.inputs[1])
    r = ramp(nt, [(0.0, hexc("#2e1606")), (0.35, hexc("#6a3a16")), (0.6, hexc("#9a6230")), (0.8, hexc("#c08a4e"))])
    link(nt, mx.outputs[0], r.inputs[0]); link(nt, r.outputs[0], b.inputs["Base Color"])
    bm = nt.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.9; bm.inputs["Distance"].default_value = 0.06
    link(nt, mx.outputs[0], bm.inputs["Height"]); link(nt, bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.8
    return m

def log(name, L, r, loc, rotz, m, moss=None):
    """Tronco: cilindro con leve irregularidad, acostado sobre el plano."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=L, location=loc)
    o = bpy.context.object; o.name = name; o.rotation_euler = (0, math.radians(90), math.radians(rotz))
    sd = o.modifiers.new("s", "SUBSURF"); sd.levels = 1; sd.render_levels = 2
    tx = bpy.data.textures.new(name + "_t", "CLOUDS"); tx.noise_scale = 0.5
    d = o.modifiers.new("d", "DISPLACE"); d.texture = tx; d.strength = 0.05
    bv = o.modifiers.new("b", "BEVEL"); bv.width = 0.08; bv.segments = 3
    bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o

def stone(name="stone", a="#d9c7a3", c="#9c8664", d="#6f5d45", scale=3.0, bump=0.6, crack=0.6):
    m, nt, b = mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 8; nz.inputs["Roughness"].default_value = 0.6
    link(nt, tc.outputs["Object"], nz.inputs[0])
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = scale * 0.9
    link(nt, tc.outputs["Object"], vo.inputs[0])
    r = ramp(nt, [(0.0, hexc(d)), (0.42, hexc(c)), (0.75, hexc(a))]); link(nt, nz.outputs["Fac"], r.inputs[0])
    cr = ramp(nt, [(0.0, (0.35, 0.28, 0.2)), (0.025, (1, 1, 1))]); link(nt, vo.outputs["Distance"], cr.inputs[0])
    mu = nt.nodes.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs[0].default_value = crack
    link(nt, r.outputs[0], mu.inputs[6]); link(nt, cr.outputs[0], mu.inputs[7]); link(nt, mu.outputs[2], b.inputs["Base Color"])
    ad = nt.nodes.new("ShaderNodeMath"); ad.operation = "ADD"
    link(nt, nz.outputs["Fac"], ad.inputs[0]); link(nt, cr.outputs[0], ad.inputs[1])
    bm = nt.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = bump; bm.inputs["Distance"].default_value = 0.03
    link(nt, ad.outputs[0], bm.inputs["Height"]); link(nt, bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.85
    return m

def candy(name, top, bot, rough=0.28):
    """Esmalte brillante con degradado vertical (estilo juego móvil)."""
    m, nt, b = mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ")
    link(nt, tc.outputs["Generated"], sp.inputs[0])
    r = ramp(nt, [(0.0, hexc(bot)), (1.0, hexc(top))]); link(nt, sp.outputs["Y"], r.inputs[0])
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 9; nz.inputs["Detail"].default_value = 3
    link(nt, tc.outputs["Object"], nz.inputs[0])
    mu = nt.nodes.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "OVERLAY"; mu.inputs[0].default_value = 0.18
    link(nt, r.outputs[0], mu.inputs[6]); link(nt, nz.outputs["Fac"], mu.inputs[7]); link(nt, mu.outputs[2], b.inputs["Base Color"])
    bm = nt.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.08
    link(nt, nz.outputs["Fac"], bm.inputs["Height"]); link(nt, bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.7; b.inputs["Coat Roughness"].default_value = 0.08
    return m

def simple(name, col, rough=0.5, metal=0.0, coat=0.0, emis=None):
    m, nt, b = mat(name)
    b.inputs["Base Color"].default_value = (*hexc(col), 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat
    return m

def gold():
    m, nt, b = mat("gold")
    b.inputs["Base Color"].default_value = (*hexc("#ffcc4a"), 1); b.inputs["Metallic"].default_value = 1.0; b.inputs["Roughness"].default_value = 0.28
    return m

def leaf_mat(name="leaf", a="#7fd23e", c="#1f6e1e"):
    m, nt, b = mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); link(nt, tc.outputs["UV"], sp.inputs[0])
    r = ramp(nt, [(0.0, hexc(c)), (1.0, hexc(a))]); link(nt, sp.outputs["Y"], r.inputs[0]); link(nt, r.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.45; b.inputs["Coat Weight"].default_value = 0.4
    b.inputs["Subsurface Weight"].default_value = 0.15
    return m

# ---------------------------------------------------------------- geometría
def rrect_obj(name, W, H, R, T, z=0.0, seg=12, bevel=0.06, bseg=5, m=None, jitter=0.0, hole=None):
    """Losa de esquinas redondeadas (W x H, radio R, grosor T) con canto biselado.
    hole=(w,h,r) abre un hueco centrado (para marcos)."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    def loop(w, h, r):
        pts = []
        r = min(r, w / 2 - 1e-3, h / 2 - 1e-3)
        cs = [(w/2 - r, h/2 - r, 0), (-w/2 + r, h/2 - r, 90), (-w/2 + r, -h/2 + r, 180), (w/2 - r, -h/2 + r, 270)]
        for cx, cy, a0 in cs:
            for i in range(seg + 1):
                a = math.radians(a0 + 90 * i / seg)
                pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        return pts
    o = loop(W, H, R)
    vo = [bm.verts.new((x, y, z)) for x, y in o]
    if hole:
        hi = loop(*hole)
        vi = [bm.verts.new((x, y, z)) for x, y in hi]
        # puente entre ambos lazos (mismo número de puntos)
        n = len(vo)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((vo[i], vo[j], vi[j], vi[i]))
    else:
        bm.faces.new(vo)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if not hole:
        # subdividir la cara para poder deformar
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.poke(); bpy.ops.object.mode_set(mode="OBJECT"); ob.select_set(False)
    so = ob.modifiers.new("solid", "SOLIDIFY"); so.thickness = T; so.offset = 1.0; so.use_even_offset = True
    bv = ob.modifiers.new("bevel", "BEVEL"); bv.width = bevel; bv.segments = bseg; bv.limit_method = "ANGLE"; bv.angle_limit = math.radians(40)
    bv.harden_normals = False
    if jitter:
        rm = ob.modifiers.new("remesh", "SUBSURF"); rm.levels = 2; rm.render_levels = 2; rm.subdivision_type = "SIMPLE"
        tx = bpy.data.textures.new(name + "_tx", "CLOUDS"); tx.noise_scale = 0.6
        dp = ob.modifiers.new("disp", "DISPLACE"); dp.texture = tx; dp.strength = jitter; dp.mid_level = 0.5; dp.texture_coords = "GLOBAL"
    for p in me.polygons: p.use_smooth = True
    try: ob.data.shade_smooth()
    except Exception: pass
    if m: ob.data.materials.append(m)
    return ob

def rock(name, loc, size, m, seed=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1, location=loc)
    o = bpy.context.object; o.name = name; o.scale = (size * random.uniform(0.9, 1.15), size * random.uniform(0.85, 1.1), size * 0.55)
    tx = bpy.data.textures.new(name + "_t", "VORONOI"); tx.noise_scale = 0.7
    d = o.modifiers.new("d", "DISPLACE"); d.texture = tx; d.strength = 0.25; d.texture_coords = "GLOBAL"
    tx2 = bpy.data.textures.new(name + "_t2", "CLOUDS"); tx2.noise_scale = 0.35
    d2 = o.modifiers.new("d2", "DISPLACE"); d2.texture = tx2; d2.strength = 0.12
    bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o

def frond(name, base, ang, length, m, width=0.16, n=14, curl=0.35, tilt=0.4):
    """Hoja de palmera/helecho: raquis curvo con foliolos a ambos lados."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    ca, sa = math.cos(ang), math.sin(ang)
    def P(t, side=0.0, out=0.0):
        # punto local (a lo largo, lateral, altura)
        x = t * length; y = side; zz = 0.25 + math.sin(t * math.pi) * 0.25 * length * 0.2 - curl * t * t * 0.6 + out
        bend = curl * t * t * length * 0.25
        y += bend
        return Vector((base[0] + x * ca - y * sa, base[1] + x * sa + y * ca, base[2] + zz))
    for i in range(n):
        t0 = 0.12 + 0.82 * i / n
        L = length * (0.55 * math.sin(math.pi * (0.15 + 0.85 * i / n)) + 0.12)
        for s in (-1, 1):
            a = P(t0)
            tip_t = t0 + 0.10
            tip = P(tip_t, s * L * 0.9, -0.05 * L)
            mid1 = P(t0 + 0.03, s * L * 0.45 - width * 0.5, 0.06 * L)
            mid2 = P(t0 + 0.07, s * L * 0.45 + width * 0.5, 0.06 * L)
            vs = [bm.verts.new(v) for v in (a, mid1, tip, mid2)]
            f = bm.faces.new(vs)
            for lp, (u, v) in zip(f.loops, ((0, 0), (0.5, 0.4), (1, 1), (0.5, 0.6))): lp[uv].uv = (u, v)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    sd = o.modifiers.new("s", "SUBSURF"); sd.levels = 1; sd.render_levels = 2
    so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = 0.015
    for p in me.polygons: p.use_smooth = True
    o.data.materials.append(m); return o

def leaf_cluster(prefix, cx, cy, z, base_ang, spread, n, length, m, seed=1):
    random.seed(seed)
    for i in range(n):
        a = base_ang + spread * (i / max(1, n - 1) - 0.5) + random.uniform(-0.12, 0.12)
        frond(f"{prefix}{i}", (cx, cy, z + 0.02 * i), a, length * random.uniform(0.8, 1.1), m, curl=random.uniform(0.2, 0.6))

def text_obj(body, size, loc, m, extrude=0.06, bevel=0.02, font=None, align="CENTER"):
    cu = bpy.data.curves.new("T", "FONT"); cu.body = body; cu.size = size; cu.extrude = extrude
    cu.bevel_depth = bevel; cu.bevel_resolution = 3; cu.align_x = align; cu.align_y = "CENTER"
    if font: cu.font = bpy.data.fonts.load(font)
    o = bpy.data.objects.new("T", cu); o.location = loc; bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m); return o

def arrow(loc, s, m):
    me = bpy.data.meshes.new("arr"); bm = bmesh.new()
    pts = [(-1, 0), (-0.1, -0.8), (-0.1, -0.35), (0.9, -0.35), (0.9, 0.35), (-0.1, 0.35), (-0.1, 0.8)]
    vs = [bm.verts.new((loc[0] + x * s, loc[1] + y * s, loc[2])) for x, y in pts]; bm.faces.new(vs)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("arr", me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = 0.12 * s; so.offset = 1
    bv = o.modifiers.new("b", "BEVEL"); bv.width = 0.05 * s; bv.segments = 4
    o.data.materials.append(m); return o

def check(loc, s, m):
    me = bpy.data.meshes.new("chk"); bm = bmesh.new()
    pts = [(-0.62, 0.05), (-0.38, 0.3), (-0.14, 0.06), (0.42, 0.62), (0.66, 0.38), (-0.14, -0.42)]
    vs = [bm.verts.new((loc[0] + x * s, loc[1] + y * s, loc[2])) for x, y in pts]; bm.faces.new(vs)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("chk", me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = 0.12 * s; so.offset = 1
    bv = o.modifiers.new("b", "BEVEL"); bv.width = 0.04 * s; bv.segments = 4
    o.data.materials.append(m); return o

def bone(p0, p1, r, m):
    """Hueso de caricatura: caña + dos bolitas en cada extremo."""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length; mid = (p0 + p1) / 2
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=L, location=mid)
    c = bpy.context.object; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    bpy.ops.object.shade_smooth(); c.data.materials.append(m)
    side = Vector((-d.y, d.x, 0)).normalized() * r * 1.05
    for e in (p0, p1):
        for sgn in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r * 1.55, location=e + side * sgn)
            bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(m)

def vine(points, r, m, leafm=None, seed=0):
    """Liana: curva con grosor que cuelga entre puntos, con hojitas."""
    cu = bpy.data.curves.new("vine", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4
    sp = cu.splines.new("NURBS"); sp.points.add(len(points) - 1)
    for i, p in enumerate(points): sp.points[i].co = (*p, 1)
    sp.use_endpoint_u = True; sp.order_u = 3
    o = bpy.data.objects.new("vine", cu); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
    if leafm:
        random.seed(seed)
        for i in range(len(points) - 1):
            a, b = Vector(points[i]), Vector(points[i + 1])
            for t in (0.3, 0.75):
                p = a.lerp(b, t)
                ang = random.uniform(0, 6.28)
                leaf(p + Vector((0, 0, r)), ang, random.uniform(0.28, 0.4), leafm)
    return o

def leaf(p, ang, L, m):
    me = bpy.data.meshes.new("lf"); bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    ca, sa = math.cos(ang), math.sin(ang)
    loc = [(0, 0), (L * 0.35, L * 0.22), (L, 0), (L * 0.35, -L * 0.22)]
    vs = [bm.verts.new((p.x + x * ca - y * sa, p.y + x * sa + y * ca, p.z + (0.04 if i == 2 else 0))) for i, (x, y) in enumerate(loc)]
    f = bm.faces.new(vs)
    for lp, (u, v) in zip(f.loops, ((0, 0), (0.5, 0.5), (1, 1), (0.5, 0.5))): lp[uv].uv = (u, v)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("lf", me); bpy.context.scene.collection.objects.link(o)
    sd = o.modifiers.new("s", "SUBSURF"); sd.levels = 2; sd.render_levels = 2
    so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = 0.02
    for pp in me.polygons: pp.use_smooth = True
    o.data.materials.append(m)

def render(sc, name):
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("OK", name, flush=True)

# ---------------------------------------------------------------- piezas
def p_frame():
    """Marco de madera tallada con piedras en las esquinas (9-slice, centro transparente)."""
    sc = reset(); W, H = 10.24, 10.24; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    bk = bark()
    for i, (x, y, rotz) in enumerate([(0, 4.05, 0), (0, -4.05, 0), (-4.05, 0, 90), (4.05, 0, 90)]):
        log(f"log{i}", 9.0, 0.5, (x, y, 0.5), rotz, bk)
    # moldura interior oscura
    rrect_obj("lip", 7.7, 7.7, 0.45, 0.32, hole=(7.25, 7.25, 0.3), bevel=0.05, m=wood("fl", "#7a3f16", "#5a2c0e", "#3a1a06", scale=1.5))
    st = stone("fs", "#e3d3b0", "#ab9572", "#76634a", scale=2.4)
    random.seed(3)
    for i, (x, y) in enumerate([(-4.1, 4.1), (4.1, 4.1), (-4.1, -4.1), (4.1, -4.1)]):
        rock(f"r{i}", (x, y, 0.7), 0.82, st)
        rock(f"rb{i}", (x + (0.55 if x < 0 else -0.55), y + (-0.25 if y > 0 else 0.25), 0.55), 0.42, st)
    # clavijas de madera en los lados (en las esquinas del corte, no en lo que se estira)
    lm = leaf_mat()
    leaf_cluster("lt", -4.1, 4.3, 0.95, math.radians(-15), math.radians(110), 5, 1.7, lm, seed=4)
    leaf_cluster("rt", 4.1, 4.3, 0.95, math.radians(195), math.radians(110), 5, 1.7, lm, seed=5)
    render(sc, "frame")

def p_inner():
    """Superficie interior de arenisca clara (se usa a pantalla completa con cover)."""
    sc = reset(); W, H = 6, 12; camera(sc, W, H, 128); lights(sc, 0.9)
    for n in ("Fill", "Rim"): bpy.data.objects.remove(bpy.data.objects[n])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.scale = (7, 13, 1)
    o.data.materials.append(stone("sand", "#ffe9a6", "#ffcf6a", "#eaa443", scale=1.3, bump=0.3, crack=0.25))
    sc.render.film_transparent = False
    render(sc, "inner")

def p_plaque():
    """Letrero de título: tabla gruesa de madera con hojas en los extremos (9-slice horizontal)."""
    sc = reset(); W, H = 12, 3.6; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    rrect_obj("pl", 10.6, 2.4, 0.5, 0.5, bevel=0.16, m=wood("pw", "#b96b2e", "#86441a", "#4d230a", scale=0.9), jitter=0.06)
    rrect_obj("pi", 9.6, 1.65, 0.3, 0.12, z=0.5, bevel=0.03, m=wood("pi", "#6e3a17", "#552a0e", "#3a1a06", scale=1.2))
    lm = leaf_mat()
    leaf_cluster("l", -5.0, 0.4, 0.7, math.radians(165), math.radians(120), 5, 1.4, lm, seed=8)
    leaf_cluster("r", 5.0, 0.4, 0.7, math.radians(15), math.radians(120), 5, 1.4, lm, seed=9)
    st = stone("ps", "#e3d3b0", "#ab9572", "#76634a", scale=3)
    for i, x in enumerate((-4.85, 4.85)): rock(f"k{i}", (x, -0.7, 0.75), 0.42, st)
    vm = wood("vine", "#7c8a2c", "#55601c", "#3a3f10", 3)
    vine([(-4.6, 1.25, 0.6), (-3.2, 0.55, 0.72), (-1.6, 1.05, 0.65), (0.2, 1.3, 0.6)], 0.07, vm, lm, 1)
    vine([(4.7, 1.2, 0.6), (3.6, 0.5, 0.72), (2.4, 1.1, 0.66), (1.2, 1.3, 0.6)], 0.06, vm, lm, 2)
    render(sc, "plaque")

BTN = {
    "wood":   ("#e09a52", "#9a4c16"),
    "green":  ("#a6f53c", "#1fae2a"),
    "blue":   ("#5fe0ff", "#0f78e8"),
    "orange": ("#ffd23a", "#ff7a0a"),
    "purple": ("#e48cff", "#8a2fe0"),
    "red":    ("#ff8a5c", "#e0281e"),
    "stone":  ("#f4ead2", "#b9a47e"),
}
def tinted_stone(name, top, bot):
    """Piedra pintada con color (como los botones de la referencia): degradado + textura de piedra."""
    m, nt, b = mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); link(nt, tc.outputs["Generated"], sp.inputs[0])
    r = ramp(nt, [(0.0, hexc(bot)), (1.0, hexc(top))]); link(nt, sp.outputs["Y"], r.inputs[0])
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 4; nz.inputs["Detail"].default_value = 9; nz.inputs["Roughness"].default_value = 0.62
    link(nt, tc.outputs["Object"], nz.inputs[0])
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 2.2
    link(nt, tc.outputs["Object"], vo.inputs[0])
    cr = ramp(nt, [(0.0, (0.55, 0.55, 0.55)), (0.03, (1, 1, 1))]); link(nt, vo.outputs["Distance"], cr.inputs[0])
    mu = nt.nodes.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "OVERLAY"; mu.inputs[0].default_value = 0.35
    link(nt, r.outputs[0], mu.inputs[6]); link(nt, nz.outputs["Fac"], mu.inputs[7])
    mu2 = nt.nodes.new("ShaderNodeMix"); mu2.data_type = "RGBA"; mu2.blend_type = "MULTIPLY"; mu2.inputs[0].default_value = 0.28
    link(nt, mu.outputs[2], mu2.inputs[6]); link(nt, cr.outputs[0], mu2.inputs[7]); link(nt, mu2.outputs[2], b.inputs["Base Color"])
    ad = nt.nodes.new("ShaderNodeMath"); ad.operation = "ADD"; link(nt, nz.outputs["Fac"], ad.inputs[0]); link(nt, cr.outputs[0], ad.inputs[1])
    bm = nt.nodes.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = 0.3; bm.inputs["Distance"].default_value = 0.02
    link(nt, ad.outputs[0], bm.inputs["Height"]); link(nt, bm.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.42; b.inputs["Coat Weight"].default_value = 0.5; b.inputs["Coat Roughness"].default_value = 0.2
    return m

def footprint_cutter(cx, cy, z, s):
    """Huella de dino de 3 dedos para tallar con booleana."""
    objs = []
    for ang, L in ((-34, 1.0), (0, 1.2), (34, 1.0)):
        a = math.radians(90 + ang)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1, location=(cx + math.cos(a) * 0.36 * s * L, cy + 0.05 * s + math.sin(a) * 0.36 * s * L, z))
        o = bpy.context.object; o.scale = (0.09 * s, 0.3 * s * L, 0.04); o.rotation_euler = (0, 0, a - math.pi / 2); objs.append(o)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1, location=(cx, cy - 0.08 * s, z))
    o = bpy.context.object; o.scale = (0.22 * s, 0.2 * s, 0.04); objs.append(o)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    c = bpy.context.object; c.hide_render = True; return c

def p_button(kind):
    sc = reset(); W, H = 6.4, 2.2; camera(sc, W, H); lights(sc, 1.05); catcher(sc, W, H)
    top, bot = BTN[kind]
    # canto oscuro de piedra (base gruesa, bordes irregulares)
    rrect_obj("base", 6.1, 1.92, 0.62, 0.36, z=0.0, bevel=0.18, m=stone("bb", "#8a6a48", "#5e4128", "#3a2614", scale=3, bump=0.4, crack=0.3), jitter=0.06)
    if kind == "wood":
        m = wood("bw", "#e7a55e", "#b8692c", "#7a3d14", scale=0.9)
    elif kind == "stone":
        m = stone("bs", "#fbf3dc", "#d8c39b", "#a08a62", scale=2.5, bump=0.25, crack=0.35)
    else:
        m = tinted_stone("bc", top, bot)
    f = rrect_obj("face", 5.7, 1.5, 0.52, 0.26, z=0.22, bevel=0.16, bseg=6, m=m, jitter=0.04)
    fp = footprint_cutter(2.36, -0.22, 0.47, 0.9); fp.hide_render = False
    dark = {"wood": "#6b3512", "stone": "#9c8560"}.get(kind, bot)
    fm = simple("fp", dark, 0.5, coat=0.3); fm.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.55
    fp.data.materials.append(fm)
    for pp in fp.data.polygons: pp.use_smooth = True
    # sombra del tallado: material interior más oscuro (usa el mismo, la sombra la da la luz)
    render(sc, "btn_" + kind)

def p_round():
    sc = reset(); W, H = 2.56, 2.56; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.12, depth=0.3, location=(0, 0, 0.15))
    o = bpy.context.object; b = o.modifiers.new("b", "BEVEL"); b.width = 0.12; b.segments = 5; bpy.ops.object.shade_smooth()
    o.data.materials.append(stone("rs", "#e6d8b8", "#b39d78", "#7a6649", 3.5))
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.9, depth=0.3, location=(0, 0, 0.32))
    o = bpy.context.object; b = o.modifiers.new("b", "BEVEL"); b.width = 0.1; b.segments = 6; bpy.ops.object.shade_smooth()
    o.data.materials.append(wood("rw", "#c98444", "#94501f", "#5a2c0e"))
    arrow((0.02, 0, 0.47), 0.5, simple("ar", "#fff3d6", 0.35, coat=0.5))
    render(sc, "round_back")

def p_tile():
    """Casilla hundida de madera oscura con canto claro (estadísticas / listas)."""
    sc = reset(); W, H = 4.0, 2.0; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    rrect_obj("rim", 3.7, 1.7, 0.36, 0.22, bevel=0.08, m=wood("tr", "#d9954f", "#a9632b", "#6b3814", scale=1.3))
    rrect_obj("in", 3.36, 1.36, 0.24, 0.05, z=0.18, bevel=0.03, m=wood("ti", "#7d4219", "#5c2d0f", "#3d1c08", scale=1.6))
    render(sc, "tile")

def p_card():
    """Ficha de objeto: marco ámbar con fondo cálido (accesorios, piezas, mascotas)."""
    sc = reset(); W, H = 3.2, 3.8; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    rrect_obj("rim", 2.9, 3.5, 0.34, 0.26, hole=(2.36, 2.96, 0.18), bevel=0.08, m=wood("cr", "#e0a052", "#b06a2a", "#6e3812", scale=1.2))
    rrect_obj("bg", 2.5, 3.1, 0.2, 0.1, bevel=0.02, m=candy("cb", "#ffd56b", "#f29a26", 0.5))
    st = gold()
    for x, y in ((-1.2, 1.5), (1.2, 1.5), (-1.2, -1.5), (1.2, -1.5)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.08, location=(x, y, 0.3)); bpy.context.object.data.materials.append(st); bpy.ops.object.shade_smooth()
    render(sc, "card")

def p_check():
    sc = reset(); W, H = 1.28, 1.28; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.56, depth=0.16, location=(0, 0, 0.08))
    o = bpy.context.object; b = o.modifiers.new("b", "BEVEL"); b.width = 0.07; b.segments = 6; bpy.ops.object.shade_smooth()
    o.data.materials.append(simple("cw", "#fff7e0", 0.3, coat=0.6))
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.47, depth=0.16, location=(0, 0, 0.14))
    o = bpy.context.object; b = o.modifiers.new("b", "BEVEL"); b.width = 0.07; b.segments = 6; bpy.ops.object.shade_smooth()
    o.data.materials.append(candy("cg", "#7fe04a", "#2a8f22"))
    check((0, 0, 0.29), 0.48, simple("ck", "#ffffff", 0.3, coat=0.5))
    render(sc, "check")

def p_lock():
    sc = reset(); W, H = 1.28, 1.28; camera(sc, W, H); lights(sc); catcher(sc, W, H)
    rrect_obj("body", 0.9, 0.7, 0.14, 0.22, bevel=0.06, m=gold()).location.y = -0.16
    bpy.ops.mesh.primitive_torus_add(major_radius=0.24, minor_radius=0.07, location=(0, 0.16, 0.12))
    t = bpy.context.object; t.rotation_euler = (math.radians(90), 0, 0); t.data.materials.append(simple("st", "#c9ccd2", 0.25, 1.0)); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.1, location=(0, -0.14, 0.27)); bpy.context.object.data.materials.append(simple("kh", "#3a2410"))
    render(sc, "lock")

PIECES = {"frame": p_frame, "inner": p_inner, "plaque": p_plaque, "round": p_round, "tile": p_tile,
          "card": p_card, "check": p_check, "lock": p_lock}
for k in BTN: PIECES["btn_" + k] = (lambda kk: (lambda: p_button(kk)))(k)

for k, f in PIECES.items():
    if ONLY and k not in ONLY: continue
    f()
