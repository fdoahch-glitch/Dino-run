# Diorama del inicio de Dino Run, armado en Blender (bpy) con luz horneada.
# Coordenadas: se piensa en las de three.js (x, y arriba, z hacia la cámara) y se convierten a Blender (x, -z, y).
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, Euler
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bl/out'
FAST = '--fast' in sys.argv
os.makedirs(OUT, exist_ok=True)
random.seed(7)
R = random.uniform

def V3(x, y, z): return Vector((x, -z, y))  # three → blender

# ---------- ruido idéntico al de diorama.js ----------
def hsh(x, y):
    s = math.sin(x*127.1+y*311.7)*43758.5453
    return s-math.floor(s)
def vn(x, y):
    i, j = math.floor(x), math.floor(y); f, g = x-i, y-j
    u, v = f*f*(3-2*f), g*g*(3-2*g)
    return (hsh(i, j)*(1-u)+hsh(i+1, j)*u)*(1-v)+(hsh(i, j+1)*(1-u)+hsh(i+1, j+1)*u)*v
def fbm(x, y): return vn(x, y)*.5+vn(x*2.1, y*2.1)*.27+vn(x*4.3, y*4.3)*.15+vn(x*8.7, y*8.7)*.08
def sm(a, b, x):
    t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
def mix(a, b, t): return a+(b-a)*t
WL = -.55
def H(x, z):
    n = fbm(x*.12+3, z*.12+7)
    top = 2.6+n*1.4+max(0, -z-26)*.08
    ex = (x-.6)/(6.4+fbm(z*.15, 1)*1.6+max(0, -z-8)*.3); ez = (z+11.5)/(9.4+fbm(x*.15, 2)*1.4); e = math.sqrt(ex*ex+ez*ez)
    lake = 1-sm(.82, 1.0, e)
    h = mix(top, -1.7+n*.4, lake)
    di = math.hypot((x-3.6)/1.9, (z+11.2)/1.5); h = max(h, mix(-1.6, .05+n*.3, 1-sm(.55, 1., di)))
    near = sm(-4.2, -2.2, z); shore = min(0, (z+2.6)*.42)+fbm(x*.5, z*.5)*.12-.06
    h = mix(h, max(shore, -1.6), near*(1-sm(9, 14, abs(x))))
    if z > 3.6: h = mix(h, 0, sm(3.6, 4.4, z))
    return h
def Hd(x, z):  # con detalle fino solo para la malla (rocas en la pared, ondulación)
    h = H(x, z)
    return h + (fbm(x*1.7+11, z*1.7+5)-.5)*.18*sm(.5, 2.5, h) + (fbm(x*.9, z*.9)-.5)*.08

# ---------- escena limpia ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 16 if FAST else 96
sc.cycles.use_denoising = False
try: sc.cycles.bake_type = 'COMBINED'
except Exception: pass
sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True
sc.render.bake.use_pass_color = True; sc.render.bake.use_pass_diffuse = True
sc.render.bake.use_pass_glossy = False; sc.render.bake.use_pass_transmission = True; sc.render.bake.use_pass_emit = True
sc.render.bake.margin = 6

# mundo: cielo cálido de atardecer (ilumina con luz de cielo)
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
nt = w.node_tree; bg = nt.nodes['Background']
sky = nt.nodes.new('ShaderNodeTexGradient'); sky.gradient_type = 'LINEAR'
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0])
ramp.color_ramp.elements[0].position = .48; ramp.color_ramp.elements[0].color = (0.45, 0.42, 0.30, 1)
ramp.color_ramp.elements[1].position = .62; ramp.color_ramp.elements[1].color = (0.55, 0.62, 0.78, 1)
e = ramp.color_ramp.elements.new(.51); e.color = (1.0, 0.70, 0.42, 1)
nt.links.new(ramp.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = .95

sunv = V3(-10, 16, 16).normalized()
sun = bpy.data.lights.new('Sol', 'SUN'); sun.energy = 3.3; sun.color = (1.0, 0.86, 0.66); sun.angle = math.radians(4)
so = bpy.data.objects.new('Sol', sun); sc.collection.objects.link(so)
so.rotation_euler = sunv.to_track_quat('Z', 'Y').to_euler()

# ---------- utilidades ----------
def link(ob, col=None): (col or sc.collection).objects.link(ob); return ob
def mesh_from(name, verts, faces, cols=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me); link(ob)
    if cols is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(cols): a.data[i].color = (c[0], c[1], c[2], 1)
    return ob
def shade_smooth(ob):
    for p in ob.data.polygons: p.use_smooth = True
def hexc(h): h = int(h); return ((h >> 16 & 255)/255, (h >> 8 & 255)/255, (h & 255)/255)
def lin(c): return tuple(((v+0.055)/1.055)**2.4 if v > 0.04045 else v/12.92 for v in c)
def lerp(a, b, t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))

def vc_material(name, rough=.9, translucent=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree
    p = t.nodes['Principled BSDF']; ca = t.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
    t.links.new(ca.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough
    try: p.inputs['IOR Level'].default_value = 0.1
    except Exception: pass
    if translucent > 0:
        tr = t.nodes.new('ShaderNodeBsdfTranslucent'); t.links.new(ca.outputs['Color'], tr.inputs['Color'])
        mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = translucent
        out = t.nodes['Material Output']; t.links.new(p.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs['Surface'])
    m.use_backface_culling = False
    return m

# ---------- TERRENO (dos piezas: cerca con más resolución de textura, y lejos) ----------
def terrain_material():
    m = bpy.data.materials.new('Terreno'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links
    p = N['Principled BSDF']; p.inputs['Roughness'].default_value = .95
    try: p.inputs['IOR Level'].default_value = 0.05
    except Exception: pass
    geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sep.inputs[0])
    steep = N.new('ShaderNodeMapRange'); steep.inputs['From Min'].default_value = .82; steep.inputs['From Max'].default_value = .55
    L.new(sep.outputs['Z'], steep.inputs['Value'])
    pos = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], pos.inputs[0])
    # pasto
    ng = N.new('ShaderNodeTexNoise'); ng.inputs['Scale'].default_value = .35; ng.inputs['Detail'].default_value = 6
    L.new(geo.outputs['Position'], ng.inputs['Vector'])
    rg = N.new('ShaderNodeValToRGB'); el = rg.color_ramp.elements
    el[0].position = .3; el[0].color = lin(hexc(0x4a6e22))+(1,); el[1].position = .75; el[1].color = lin(hexc(0xa8b858))+(1,)
    e2 = el.new(.5); e2.color = lin(hexc(0x6f9532))+(1,)
    L.new(ng.outputs['Fac'], rg.inputs[0])
    ng2 = N.new('ShaderNodeTexNoise'); ng2.inputs['Scale'].default_value = 6; ng2.inputs['Detail'].default_value = 3
    L.new(geo.outputs['Position'], ng2.inputs['Vector'])
    gmul = N.new('ShaderNodeMix'); gmul.data_type = 'RGBA'; gmul.blend_type = 'MULTIPLY'; gmul.inputs['Factor'].default_value = .35
    L.new(rg.outputs[0], gmul.inputs['A']); L.new(ng2.outputs['Color'], gmul.inputs['B'])
    # roca con estratos y grietas
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, .35, 3.2); L.new(geo.outputs['Position'], mp.inputs['Vector'])
    nr = N.new('ShaderNodeTexNoise'); nr.inputs['Scale'].default_value = 1.0; nr.inputs['Detail'].default_value = 8; nr.inputs['Roughness'].default_value = .6
    L.new(mp.outputs[0], nr.inputs['Vector'])
    rr = N.new('ShaderNodeValToRGB'); el = rr.color_ramp.elements
    el[0].position = .3; el[0].color = lin(hexc(0x6b3a1e))+(1,); el[1].position = .75; el[1].color = lin(hexc(0xc98a52))+(1,)
    e3 = el.new(.5); e3.color = lin(hexc(0x9a5c32))+(1,)
    L.new(nr.outputs['Fac'], rr.inputs[0])
    vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 1.1
    mp2 = N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (1.3, 1.3, .3); L.new(geo.outputs['Position'], mp2.inputs['Vector']); L.new(mp2.outputs[0], vo.inputs['Vector'])
    cr = N.new('ShaderNodeMapRange'); cr.inputs['From Min'].default_value = 0; cr.inputs['From Max'].default_value = .08; cr.inputs['To Min'].default_value = .68; cr.inputs['To Max'].default_value = 1
    L.new(vo.outputs['Distance'], cr.inputs['Value'])
    rmul = N.new('ShaderNodeMix'); rmul.data_type = 'RGBA'; rmul.blend_type = 'MULTIPLY'; rmul.inputs['Factor'].default_value = 1
    L.new(rr.outputs[0], rmul.inputs['A']); L.new(cr.outputs['Result'], rmul.inputs['B'])
    # musgo en salientes
    nm = N.new('ShaderNodeTexNoise'); nm.inputs['Scale'].default_value = .8; L.new(geo.outputs['Position'], nm.inputs['Vector'])
    mm = N.new('ShaderNodeMapRange'); mm.inputs['From Min'].default_value = .52; mm.inputs['From Max'].default_value = .66; L.new(nm.outputs['Fac'], mm.inputs['Value'])
    mosc = N.new('ShaderNodeMix'); mosc.data_type = 'RGBA'; L.new(mm.outputs['Result'], mosc.inputs['Factor'])
    L.new(rmul.outputs[2], mosc.inputs['A']); mosc.inputs['B'].default_value = lin(hexc(0x4f7a26))+(1,)
    # mezcla pasto/roca
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(steep.outputs['Result'], mx.inputs['Factor'])
    L.new(gmul.outputs[2], mx.inputs['A']); L.new(mosc.outputs[2], mx.inputs['B'])
    # arena y roca mojada cerca del agua
    sd = N.new('ShaderNodeMapRange'); sd.inputs['From Min'].default_value = WL+.45; sd.inputs['From Max'].default_value = WL+.1
    L.new(pos.outputs['Z'], sd.inputs['Value'])
    sdm = N.new('ShaderNodeMix'); sdm.data_type = 'RGBA'; L.new(sd.outputs['Result'], sdm.inputs['Factor'])
    L.new(mx.outputs[2], sdm.inputs['A']); sdm.inputs['B'].default_value = lin(hexc(0xb89a66))+(1,)
    wt = N.new('ShaderNodeMapRange'); wt.inputs['From Min'].default_value = WL-.05; wt.inputs['From Max'].default_value = WL-.8
    L.new(pos.outputs['Z'], wt.inputs['Value'])
    wtm = N.new('ShaderNodeMix'); wtm.data_type = 'RGBA'; L.new(wt.outputs['Result'], wtm.inputs['Factor'])
    L.new(sdm.outputs[2], wtm.inputs['A']); wtm.inputs['B'].default_value = lin(hexc(0x3e5a4a))+(1,)
    L.new(wtm.outputs[2], p.inputs['Base Color'])
    # relieve fino (queda en la luz horneada)
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .05
    hb = N.new('ShaderNodeMath'); hb.operation = 'MULTIPLY'; L.new(cr.outputs['Result'], hb.inputs[0]); L.new(steep.outputs['Result'], hb.inputs[1])
    L.new(hb.outputs[0], bu.inputs['Height']); L.new(bu.outputs['Normal'], p.inputs['Normal'])
    return m
TMAT = terrain_material()

def terrain_piece(name, x0, x1, z0, z1, nx, nz):
    verts = []; faces = []
    for j in range(nz+1):
        z = z0+(z1-z0)*j/nz
        for i in range(nx+1):
            x = x0+(x1-x0)*i/nx
            verts.append(V3(x, 0 if z > 4.99 else Hd(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j*(nx+1)+i; b = a+1; c = a+nx+1; d = c+1
            faces.append((a, c, d, b))
    ob = mesh_from(name, verts, faces); shade_smooth(ob); ob.data.materials.append(TMAT)
    return ob
# cerca: x -9..9, z -7..5 ; lejos: todo lo demás (se solapan apenas; lejos sin la zona cerca)
t_near = terrain_piece('terreno_cerca', -9, 9, -7, 5, 180, 120)
t_far = terrain_piece('terreno_lejos', -48, 48, -61, -6.9, 230, 150)
# franjas laterales cerca de la cámara (para pantallas anchas)
t_l = terrain_piece('terreno_izq', -48, -8.9, -7, 5, 50, 16)
t_r = terrain_piece('terreno_der', 8.9, 48, -7, 5, 50, 16)

# corte del diorama: tierra con raíces (pared delantera)
def soil_wall():
    verts = []; faces = []; cols = []
    nx, ny = 120, 12
    for j in range(ny+1):
        y = -3*j/ny
        for i in range(nx+1):
            x = -30+60*i/nx
            verts.append(V3(x, y+(fbm(x*2, y*2)-.5)*.05*(j > 0), 5+(fbm(x*.8, y*.8+3)-.5)*.12*(j > 0)))
            c = lerp(lin(hexc(0x5a3820)), lin(hexc(0x2e1c10)), j/ny)
            c = tuple(v*(.75+.5*fbm(x*1.3, y*2.2)) for v in c)
            cols.append(c)
    for j in range(ny):
        for i in range(nx):
            a = j*(nx+1)+i; b = a+1; c = a+nx+1; d = c+1; faces.append((a, c, d, b))
    ob = mesh_from('tierra', verts, faces, cols); shade_smooth(ob); ob.data.materials.append(vc_material('Tierra', 1)); return ob
soil = soil_wall()

# ---------- piezas orgánicas ----------
def blob_mesh(name, r, sub, disp, seed, sq=1.0, col=(1, 1, 1), colfn=None):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        d = v.co.normalized(); k = 1+(fbm(d.x*1.8+seed, d.y*1.8+d.z*1.3+seed*.7)-.5)*disp*2
        v.co = d*r*k; v.co.z *= sq
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); link(ob)
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): a.data[i].color = (colfn(v.co) if colfn else col)+(1,)
    shade_smooth(ob); return ob

def join(obs, name):
    obs = [o for o in obs if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = name; o.data.name = name
    return o

VEG = vc_material('Vegetal', .8, .25)
ROCK = vc_material('Roca', .95)
LEAF = vc_material('Hoja', .7, .4)

# rocas
def rock(x, z, s, sq, c, name='roca'):
    base = lin(hexc(c))
    def cf(co):
        n = fbm(co.x*2+x, co.y*2+co.z*1.5)
        cc = tuple(v*(.75+.5*n) for v in base)
        if co.z > s*.25*sq and fbm(co.x*3+z, co.y*3) > .5: cc = lerp(cc, lin(hexc(0x557d2a)), .7)
        return cc
    ob = blob_mesh(name, 1, 4, .28, x*3.1+z, sq, colfn=lambda co: cf(co*s))
    ob.scale = (s, s, s); ob.location = V3(x, H(x, z)+s*sq*.3, z); ob.rotation_euler.z = R(0, 6)
    ob.data.materials.append(ROCK); return ob
rocks = [rock(-2.7, 2.3, .85, .7, 0x8f8577), rock(-1.6, 3.9, .55, .6, 0x8a8174), rock(2.5, 1.3, .3, .6, 0x9a8f80), rock(3.1, 1.6, .22, .6, 0x9a8f80),
         rock(3.6, -10.6, 1.0, .55, 0x8a6a50), rock(4.6, -11.4, .75, .6, 0x7f604a), rock(2.7, -11.6, .65, .6, 0x8a6a50), rock(-4.6, -9.0, .6, .6, 0x7a5b45),
         rock(-3.4, -.6, .4, .55, 0x8a8174), rock(1.2, -3.2, .5, .5, 0x8a7a66), rock(-1.0, -3.5, .35, .5, 0x8a7a66), rock(-5.2, -3.0, .7, .6, 0x8a7a66)]
# amonita (espiral) en la roca grande
def ammonite():
    cu = bpy.data.curves.new('amon', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); n = 80; sp.points.add(n-1)
    for i in range(n):
        a = i/n*math.pi*5; r = .03+a*.032; sp.points[i].co = (math.cos(a)*r, math.sin(a)*r, 0, 1)
    cu.bevel_depth = .02; cu.bevel_resolution = 2
    ob = bpy.data.objects.new('amon', cu); link(ob)
    ob.location = V3(-2.5, H(-2.7, 2.3)+.42, 2.95); ob.rotation_euler = (math.radians(80), 0, math.radians(-20))
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.ops.object.convert(target='MESH')
    me = ob.data; a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(len(me.vertices)): a.data[i].color = lin(hexc(0xdacaa8))+(1,)
    ob.data.materials.append(ROCK); return ob
rocks.append(ammonite())
rocks_ob = join(rocks, 'rocas')

# hoja de palmera / helecho: nervio y folíolos con algo de grosor visual
def frond_geo(L, w, droop, cA, cB, N=18):
    vs = []; fs = []; cs = []
    ca, cb = lin(hexc(cA)), lin(hexc(cB))
    def P(t): return Vector((0, t*L, math.sin(t*1.4)*L*.25-droop*t*t*L))
    for k in range(1, N):
        t = k/N; p = P(t); d = (P(min(1, t+.02))-P(max(0, t-.02))).normalized()
        sd = Vector((1, 0, 0)); ll = w*math.sin(t*math.pi)*(.6+.4*(1-t))
        for s in (-1, 1):
            tip = p+sd*(s*ll)+Vector((0, ll*.25, -ll*.45)); mid = p+sd*(s*ll*.5)+Vector((0, ll*.1, -ll*.12))
            a = p-d*(L/N*.6); b = p+d*(L/N*.6)
            i0 = len(vs); vs += [a, mid, tip, b]
            fs += [(i0, i0+1, i0+3), (i0+1, i0+2, i0+3)]
            c1 = lerp(ca, cb, t); c2 = lerp(ca, cb, .4+t*.6); c2 = tuple(min(1, v*1.15) for v in c2)
            cs += [c1, lerp(c1, c2, .5), c2, c1]
    return vs, fs, cs
def make_frond_obj(name, specs):
    vs = []; fs = []; cs = []
    for (L, w, droop, cA, cB, mat) in specs:
        a, b, c = frond_geo(L, w, droop, cA, cB)
        o = len(vs); vs += [mat @ v for v in a]; fs += [tuple(i+o for i in f) for f in b]; cs += c
    ob = mesh_from(name, vs, fs, cs); shade_smooth(ob); ob.data.materials.append(LEAF); return ob

def tube(name, pts, r0, r1, seg=10, colfn=None):
    vs = []; fs = []; cs = []; n = len(pts)
    for i, p in enumerate(pts):
        t = i/(n-1); r = mix(r0, r1, t)
        d = (pts[min(n-1, i+1)]-pts[max(0, i-1)]).normalized(); q = d.to_track_quat('Z', 'Y')
        for k in range(seg):
            a = k/seg*math.pi*2; v = q @ Vector((math.cos(a)*r, math.sin(a)*r, 0)); vs.append(p+v); cs.append(colfn(t, a) if colfn else (1, 1, 1))
    for i in range(n-1):
        for k in range(seg):
            a = i*seg+k; b = i*seg+(k+1) % seg; fs.append((a, b, b+seg, a+seg))
    ob = mesh_from(name, vs, fs, cs); shade_smooth(ob); return ob

crowns = []
def palm(x, z, hgt, lean, yaw, idx):
    y0 = H(x, z)-.1; base = V3(x, y0, z)
    rot = Matrix.Rotation(yaw, 3, 'Z')
    pts = [base+rot @ Vector((math.sin(t/12*1.4)*lean, 0, t/12*hgt)) for t in range(13)]
    def tcol(t, a):
        b = (1 if math.sin(t*hgt*9) > .2 else .78)*(.9+.1*fbm(a, t*9))
        return tuple(v*b for v in lin((.58, .43, .28)))
    tr = tube('tronco', pts, .2, .12, 10, tcol); tr.data.materials.append(VEG)
    specs = []
    for k in range(12):
        a = k/12*math.pi*2+R(-.2, .2)
        m = Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(R(.05, .5), 3, 'X')
        specs.append((R(2.4, 3.1)*hgt/7, R(.75, .95)*hgt/7, R(.25, .45), 0x3f7a20, 0x9ccc4a, m))
    cr = make_frond_obj('copa_%d' % idx, specs)
    coco = blob_mesh('coco', .3, 2, .1, idx, 1, lin((.42, .3, .18))); coco.data.materials.append(VEG)
    for i in range(3):
        c = blob_mesh('coco', .13, 2, .05, idx+i, 1, lin((.35, .45, .15))); c.location = Vector((math.cos(i*2.1)*.2, math.sin(i*2.1)*.2, -.25)); c.data.materials.append(VEG)
        c.parent = coco
    bpy.context.view_layer.update()
    for c in list(coco.children):
        mw = c.matrix_world.copy(); c.parent = None; c.matrix_world = mw
    cr = join([cr, coco]+[o for o in sc.objects if o.name.startswith('coco.')], 'copa_%d' % idx)
    cr.location = pts[-1]
    crowns.append(cr); return tr
trunks = []
for i, (x, z, h, l, y) in enumerate([(4.2, .6, 8.2, 1.8, math.pi*1.15), (-5.6, -6.2, 6.3, -1.2, .3), (7.5, -4.2, 7.6, 1, math.pi*.9), (-2.4, -21.5, 5.2, .6, .4),
                                      (.6, -22, 5.8, -.8, 2), (3.9, -11.4, 3.4, .6, 1.5), (3.1, -10.8, 2.6, -.5, 3.5), (-9, -3, 7, -1, .8), (11, -8, 6.5, 1, 2.5), (-11, -16, 6, .8, 1)]):
    trunks.append(palm(x, z, h, l, y, i))

# araucarias (paraguas de ramas en pisos)
def arauc(x, z, hgt, idx):
    y0 = H(x, z)-.1; base = V3(x, y0, z); parts = []
    tr = tube('arau_t', [base+Vector((0, 0, hgt*t/6)) for t in range(7)], .2, .08, 8, lambda t, a: lin((.42, .30, .2))); parts.append(tr)
    tiers = 4
    for t in range(tiers):
        yy = hgt*(.62+t*.11); rr = (1-t/tiers)*hgt*.32+.4
        for k in range(7):
            a = k/7*math.pi*2+t*.5
            tip = base+Vector((math.cos(a)*rr, math.sin(a)*rr, yy+.15))
            br = tube('arau_b', [base+Vector((0, 0, yy-.2)), base+Vector((math.cos(a)*rr*.5, math.sin(a)*rr*.5, yy)), tip], .05, .025, 5, lambda t, a: lin((.38, .27, .18))); parts.append(br)
            for q in range(3):
                rq = rr*(.55+q*.22)
                c = blob_mesh('cl', rr*R(.2, .28), 2, .3, idx*10+k+q, .45, lin(hexc([0x4a7f30, 0x3f7228, 0x56893a][q])))
                c.location = base+Vector((math.cos(a)*rq, math.sin(a)*rq, yy+.08+q*.03)); parts.append(c)
    c = blob_mesh('cl', hgt*.17, 2, .25, idx, .4, lin(hexc(0x4a7f30))); c.location = base+Vector((0, 0, hgt)); parts.append(c)
    o = join(parts, 'arau_%d' % idx); o.data.materials.clear(); o.data.materials.append(VEG); return o
araus = [arauc(x, z, h, i) for i, (x, z, h) in enumerate([(-6.2, -12.5, 6.4), (-5.4, -15.4, 5.2), (-7.6, -8.5, 7.2), (8.5, -19, 6.6), (-3, -27, 6.2), (10, -13, 7), (-13, -11, 8), (14, -22, 7.5)])]

# selva: matas redondas sobre la meseta
bushes = []
cnt = 0
for i in range(5000):
    if cnt >= (120 if FAST else 340): break
    x = R(-46, 46); z = R(-58, 4); y = H(x, z)
    if y < 1.8: continue
    if z > -14 and abs(x) < 9: continue
    s = R(.8, 1.9)*(.7 if z > -18 else 1.0)
    col = lin(tuple(min(1, v) for v in __import__('colorsys').hls_to_rgb(R(.24, .31), R(.2, .34), R(.45, .7))))
    b = blob_mesh('mata', s, 2, .42, i*.37, R(.7, 1), colfn=lambda co, col=col, s=s, i=i: tuple(min(1, v*(.6+.55*fbm(co.x*2.5+i, co.y*2.5+co.z*2)+.35*max(0, co.z/s))) for v in col)); b.location = V3(x, y+s*.25, z); b.scale = (R(1, 1.4), R(1, 1.4), 1); bushes.append(b)
    cnt += 1
bush_ob = join(bushes, 'selva'); bush_ob.data.materials.clear(); bush_ob.data.materials.append(VEG)

# helechos del frente y de la isla (cada uno su objeto para el viento)
ferns = []
spots = [(-2.4, 3.9, 1.5), (2.6, 3.6, 1.7), (-3.3, 1.6, 1.2), (3.4, 1.9, 1.5), (1.6, -1.4, .9), (-1.7, -1.6, .8), (3.4, -11, 1), (4.2, -10.8, .9), (2.9, -11.6, .8), (-4.9, -8.5, 1), (-4.6, -12, 1),
         (-4.2, 3.2, 1.3), (4.6, 3.0, 1.2), (-.9, -2.6, .7), (2.3, -2.4, .8)]
for i, (x, z, s) in enumerate(spots):
    specs = []
    for k in range(10):
        m = Matrix.Rotation(k/10*math.pi*2+R(-.2, .2), 3, 'Z') @ Matrix.Rotation(R(.2, .7), 3, 'X')
        specs.append((R(.7, 1.0), R(.22, .3), R(.3, .6), 0x356f1e, 0x8cc443, m))
    f = make_frond_obj('helecho_%d' % i, specs); f.scale = (s, s, s); f.location = V3(x, H(x, z), z); f.rotation_euler.z = R(0, 6); ferns.append(f)

# volcán y montañas lejanas
VOL = (-17, -2, -88); VH = 24
def volcano():
    vs = []; fs = []; cs = []; ring = 64; rows = 40
    for j in range(rows+1):
        t = j/rows; r = mix(26, 2.6, t**.8); y = t*VH
        for k in range(ring):
            a = k/ring*math.pi*2; kk = 1+(fbm(a*3, y*.2)-.5)*.35*(1-t*.5)
            vv = V3(VOL[0]+math.cos(a)*r*kk, VOL[1]+y+(fbm(a*5, 1)-.5)*1.2*t, VOL[2]+math.sin(a)*r*kk); vs.append(vv)
            c = lerp(lin(hexc(0x9a6646)), lin(hexc(0x4a3022)), t)
            c = tuple(v*(.8+.4*fbm(a*8, y*.6)) for v in c)
            if t < .25: c = lerp(c, lin(hexc(0x5d8a35)), (1-t/.25)*.8)
            cs.append(c)
    for j in range(rows):
        for k in range(ring):
            a = j*ring+k; b = j*ring+(k+1) % ring; fs.append((a, b, b+ring, a+ring))
    ob = mesh_from('volcan', vs, fs, cs); shade_smooth(ob); ob.data.materials.append(ROCK)
    # coladas de lava (objeto aparte, brilla en vivo)
    lv = []; lf = []
    for s in range(3):
        a0 = 1.3+s*.5; pts = []
        for j in range(18):
            t = 1-j/17*.5; r = mix(26, 2.6, t**.8)*(1+(fbm(a0*3, t*VH*.2)-.5)*.35*(1-t*.5))+.15; a = a0+math.sin(j*.7+s)*.05
            pts.append(V3(VOL[0]+math.cos(a)*r, VOL[1]+t*VH, VOL[2]+math.sin(a)*r))
        for j, p in enumerate(pts):
            wdt = .8*(1-j/18)+.25; tg = Vector((-math.sin(a0), math.cos(a0), 0))*wdt
            lv += [p-tg, p+tg]
        for j in range(17):
            o = len(lv)-36+j*2; lf.append((o, o+1, o+3, o+2))
    lo = mesh_from('lava', lv, lf); return ob, lo
vol_ob, lava_ob = volcano()
mts = []
for (x, z, r, h, c) in [(40, -110, 30, 30, 0xc49a7a), (70, -130, 36, 40, 0xc8a385), (-70, -125, 30, 26, 0xc8a080), (10, -140, 40, 26, 0xcfae90), (-40, -150, 45, 34, 0xc8a68a)]:
    vs = []; fs = []; cs = []; ring = 40; rows = 12
    for j in range(rows+1):
        t = j/rows
        for k in range(ring):
            a = k/ring*math.pi*2; kk = 1+(fbm(a*2+x, t*3)-.5)*.5; rr = r*(1-t)*kk+.5
            vs.append(V3(x+math.cos(a)*rr, -1+t*h*(1-.06*(t > .99)), z+math.sin(a)*rr)); cs.append(tuple(v*(.85+.3*fbm(a*6, t*5)) for v in lin(hexc(c))))
    for j in range(rows):
        for k in range(ring):
            a = j*ring+k; b = j*ring+(k+1) % ring; fs.append((a, b, b+ring, a+ring))
    o = mesh_from('monte', vs, fs, cs); shade_smooth(o); o.data.materials.append(ROCK); mts.append(o)
mt_ob = join(mts, 'montes')

# nubes: bolas unidas, cada nube un objeto (avanzan en vivo)
clouds = []
for i in range(8):
    parts = []; n = 7+i % 4
    for k in range(n):
        s = R(2.2, 4.4)*(1-abs(k-n/2)/n*.8)
        b = blob_mesh('nb', s, 3, .12, i*9+k, .62, (1, 1, 1)); b.location = Vector(((k-n/2)*2.6+R(-.8, .8), R(-1.5, 1.5), R(-.5, 1.2)+s*.2)); parts.append(b)
    c = join(parts, 'nube_%d' % i)
    for v in c.data.vertices: pass
    c.location = V3(R(-90, 90), R(26, 46), R(-120, -80)); clouds.append(c)
CLOUD = vc_material('Nube', 1, .5)
for c in clouds: c.data.materials.clear(); c.data.materials.append(CLOUD)

bpy.context.view_layer.update()
print('escena armada', len(sc.objects), 'objetos', flush=True)

# ---------- horneado ----------
def select_only(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]

# 1) colores de vértice con luz (vegetación, rocas, volcán, nubes...)
vc_obs = [rocks_ob, bush_ob, vol_ob, mt_ob, soil] + trunks + crowns + araus + ferns + clouds
for o in vc_obs:
    me = o.data
    if 'Bake' not in me.color_attributes: me.color_attributes.new('Bake', 'BYTE_COLOR', 'POINT')
    me.color_attributes.active_color = me.color_attributes['Bake']
sc.render.bake.target = 'VERTEX_COLORS'
import time
t0 = time.time()
select_only(vc_obs)
bpy.ops.object.bake(type='COMBINED')
print('vértices horneados', round(time.time()-t0, 1), 's', flush=True)

# 2) terreno a textura
def bake_tex(ob, size):
    select_only([ob]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(ob.name+'_luz', size, size); img.colorspace_settings.name = 'sRGB'
    t = ob.data.materials[0].node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.nodes.active = n
    sc.render.bake.target = 'IMAGE_TEXTURES'
    t0 = time.time(); bpy.ops.object.bake(type='COMBINED'); print('textura', ob.name, round(time.time()-t0, 1), 's', flush=True)
    img.filepath_raw = OUT+'/'+ob.name+'.png'; img.file_format = 'PNG'; img.save()
    t.nodes.remove(n)
    return img
TS = 512 if FAST else 2048
tex = {}
# el material compartido no sirve para hornear piezas distintas a la vez: cada pieza su copia
for ob, size in [(t_near, TS), (t_far, TS), (t_l, TS//4), (t_r, TS//4)]:
    ob.data.materials[0] = TMAT.copy()
    tex[ob.name] = bake_tex(ob, size)

# ---------- materiales finales para exportar (sin luz: la luz ya está horneada) ----------
def final_vc(o):
    m = bpy.data.materials.new('vc_'+o.name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']
    ca = t.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Bake'; t.links.new(ca.outputs['Color'], p.inputs['Base Color'])
    m.use_backface_culling = False
    o.data.materials.clear(); o.data.materials.append(m)
    me = o.data
    if 'Col' in me.color_attributes: me.color_attributes.remove(me.color_attributes['Col'])
    me.color_attributes.active_color = me.color_attributes['Bake']; me.color_attributes.render_color_index = 0
for o in vc_obs: final_vc(o)
for name, img in tex.items():
    o = bpy.data.objects[name]; m = bpy.data.materials.new('tx_'+name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']
    n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.links.new(n.outputs['Color'], p.inputs['Base Color'])
    o.data.materials.clear(); o.data.materials.append(m)
lm = bpy.data.materials.new('lava'); lm.use_nodes = True; lava_ob.data.materials.append(lm)

# atributo de viento: altura sobre la base (0 abajo) en helechos; las copas giran enteras en vivo
# exportar
for o in list(sc.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=OUT+'/diorama.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=88,
                          export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_yup=True,
                          export_materials='EXPORT', export_cameras=False, export_lights=False)
print('exportado', os.path.getsize(OUT+'/diorama.glb')//1024, 'KB', flush=True)
