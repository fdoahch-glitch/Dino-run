# Base común de los fósiles de la bitácora: volúmenes (campos de distancias) convertidos en malla, materiales de hueso y roca,
# fondo de tierra excavada, luces, cámara y render. La usan craneo.py y serie.py.
import bpy, math, numpy as np
from mathutils import Vector, noise
from skimage.measure import marching_cubes
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def elip(X, Y, Z, c, r, rot=0):
    x, y, z = X - c[0], Y - c[1], Z - c[2]; ca, sa = math.cos(rot), math.sin(rot); x, z = x * ca + z * sa, -x * sa + z * ca
    q = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); return (q - 1) * min(r)
def capsula(X, Y, Z, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / d.dot(d), 0, 1)
    return np.sqrt((X - a[0] - t * d[0]) ** 2 + (Y - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
def malla(f, lo, hi, h, name):
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; X, Y, Z = np.meshgrid(*ax, indexing='ij')
    v, t, _, _ = marching_cubes(f(X, Y, Z).astype(np.float32), 0, spacing=(h, h, h)); v += np.array(lo)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], t[:, ::-1].tolist()); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

# ---------- materiales ----------
def nodo(nt, t, **k):
    n = nt.nodes.new(t)
    for a, b in k.items(): setattr(n, a, b)
    return n
def hueso(name, c, ru, esc=1.0, dientes=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; L = nt.links
    co = nodo(nt, 'ShaderNodeTexCoord'); n1 = nodo(nt, 'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 2.2 * esc; n1.inputs['Detail'].default_value = 8; n1.inputs['Roughness'].default_value = .62
    L.new(co.outputs['Object'], n1.inputs['Vector']); r = nodo(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70
    r.color_ramp.elements[0].color = c[0]; r.color_ramp.elements[1].color = c[2]; e = r.color_ramp.elements.new(.5); e.color = c[1]; L.new(n1.outputs['Fac'], r.inputs['Fac'])
    ge = nodo(nt, 'ShaderNodeAmbientOcclusion'); ge.inputs['Distance'].default_value = .22; ge.samples = 8
    mx = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs['Factor'].default_value = .85; rr = nodo(nt, 'ShaderNodeValToRGB'); rr.color_ramp.elements[0].color = (.16, .07, .03, 1); rr.color_ramp.elements[0].position = .25; rr.color_ramp.elements[1].position = .85
    L.new(ge.outputs['AO'], rr.inputs['Fac']); L.new(r.outputs['Color'], mx.inputs[6]); L.new(rr.outputs['Color'], mx.inputs[7])
    L.new(mx.outputs[2], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = ru
    if not dientes:
        vo = nodo(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value = 2.6
        ma = nodo(nt, 'ShaderNodeVectorMath', operation='ADD'); sn = nodo(nt, 'ShaderNodeVectorMath', operation='SCALE'); sn.inputs['Scale'].default_value = .35; L.new(n1.outputs['Color'], sn.inputs[0]); L.new(co.outputs['Object'], ma.inputs[0]); L.new(sn.outputs[0], ma.inputs[1]); L.new(ma.outputs[0], vo.inputs['Vector'])
        gr = nodo(nt, 'ShaderNodeMapRange'); gr.inputs['From Max'].default_value = .018; L.new(vo.outputs['Distance'], gr.inputs['Value'])
        n2 = nodo(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 16; n2.inputs['Detail'].default_value = 6; L.new(co.outputs['Object'], n2.inputs['Vector'])
        su = nodo(nt, 'ShaderNodeMath', operation='ADD'); L.new(gr.outputs['Result'], su.inputs[0]); L.new(n2.outputs['Fac'], su.inputs[1])
        bu = nodo(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .035; L.new(su.outputs[0], bu.inputs['Height']); L.new(bu.outputs['Normal'], bs.inputs['Normal'])
        m2 = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m2.inputs['Factor'].default_value = .7; L.new(mx.outputs[2], m2.inputs[6]); cr = nodo(nt, 'ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.2, .09, .04, 1); L.new(gr.outputs['Result'], cr.inputs['Fac']); L.new(cr.outputs['Color'], m2.inputs[7]); L.new(m2.outputs[2], bs.inputs['Base Color'])
    return m
def cruda(name, c0, c1, esc, fu):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; L = nt.links; co = nodo(nt, 'ShaderNodeTexCoord'); n = nodo(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 10; L.new(co.outputs['Object'], n.inputs['Vector'])
    r = nodo(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = c0; r.color_ramp.elements[1].color = c1; L.new(n.outputs['Fac'], r.inputs['Fac']); L.new(r.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .95
    b = nodo(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = fu; b.inputs['Distance'].default_value = .12; L.new(n.outputs['Fac'], b.inputs['Height']); L.new(b.outputs['Normal'], bs.inputs['Normal']); return m
HUESO = ((.30, .13, .04, 1), (.68, .40, .14, 1), (.90, .68, .36, 1)); MARFIL = ((.62, .42, .2, 1), (.92, .8, .56, 1), (1, .94, .8, 1))

# ---------- fondo, luz, cámara y render ----------
def escena(out, px=1024, sm=64, fondo=1.55):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=160, size=14, location=(0, fondo, .2), rotation=(math.radians(90), 0, 0)); F = bpy.context.object; F.data.materials.append(cruda('tierra', (.13, .05, .02, 1), (.42, .20, .085, 1), 1.3, .9))
    for v in F.data.vertices:
        d = math.hypot(v.co.x * .8, v.co.y); v.co.z += .35 * noise.noise(v.co * .8) + .12 * noise.noise(v.co * 2.7) + .55 * max(0, d - 2.3)   # hueco de excavación: los bordes suben hacia la cámara
    for p in F.data.polygons: p.use_smooth = True

    def luz(loc, e, col, size):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = col; l.size = size; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((-.2, 0, .2)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    luz((-3.2, -4.2, 5), 640, (1, .88, .68), 1.6); luz((4.5, -3.5, .5), 110, (.6, .74, 1), 3); luz((2.6, -.6, 4.2), 200, (1, .72, .4), 1.0)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .36, .24, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 92
    co.location = (-.9, -11.2, .9); co.rotation_euler = (Vector((-.32, 0, .16)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = sm; sc.cycles.use_denoising = True; sc.cycles.sample_clamp_indirect = 2; sc.cycles.max_bounces = 4
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.render.resolution_x = sc.render.resolution_y = px; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
