# Estudio de fotos de la tienda: materiales, luces, cámara y render con fondo transparente. Lo usan dinos.py, piezas.py y marco.py
import bpy, math, os, sys
from mathutils import Vector as V
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'comun'))
import modela as M

def nodos(nombre):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']

def piel(escala=30, relieve=.3):
    """piel de dinosaurio: color por vértice, tono manchado y escamas en relieve"""
    m, N, L, p = nodos('piel'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'Col'; co = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 6; n.inputs['Detail'].default_value = 4; L.new(co.outputs['Object'], n.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .35; r.inputs['From Max'].default_value = .65; r.inputs['To Min'].default_value = .84; r.inputs['To Max'].default_value = 1.12; L.new(n.outputs['Fac'], r.inputs['Value'])
    mu = N.new('ShaderNodeVectorMath'); mu.operation = 'SCALE'; L.new(a.outputs['Color'], mu.inputs[0]); L.new(r.outputs['Result'], mu.inputs['Scale']); L.new(mu.outputs['Vector'], p.inputs['Base Color'])
    v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = escala; L.new(co.outputs['Object'], v.inputs['Vector'])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = relieve; b.inputs['Distance'].default_value = .01; b.invert = True; L.new(v.outputs['Distance'], b.inputs['Height']); L.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = .5; p.inputs['Subsurface Weight'].default_value = .08; p.inputs['Subsurface Radius'].default_value = (.05, .02, .012); p.inputs['Specular IOR Level'].default_value = .4
    return m

def mate(hexa=None, rug=.4, capa=0., metal=0., emite=0.):
    """color por vértice (hexa=None) o parejo"""
    m, N, L, p = nodos('m')
    if hexa is None: a = N.new('ShaderNodeAttribute'); a.attribute_name = 'Col'; L.new(a.outputs['Color'], p.inputs['Base Color'])
    else:
        c = (*M.lin(hexa), 1); p.inputs['Base Color'].default_value = c
        if emite: p.inputs['Emission Color'].default_value = c; p.inputs['Emission Strength'].default_value = emite
    p.inputs['Roughness'].default_value = rug; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = capa; p.inputs['Coat Roughness'].default_value = .05
    return m

def luces(alvo=(0, 0, .8), k=1., amb=.6):
    sc = bpy.context.scene; w = bpy.data.worlds.new('f'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (1, .92, .8, 1); bg.inputs['Strength'].default_value = amb
    for nom, pos, e, tam, col in (('clave', (3, -4, 4.6), 330, 1.8, (1, .95, .86)), ('relleno', (-4, -3.5, 1.5), 60, 4, (.8, .9, 1)), ('contra', (-2.6, 3.6, 4), 200, 1.4, (1, .8, .45)), ('contra2', (3.6, 3, 2.6), 150, 1.4, (1, .88, .6))):
        l = bpy.data.lights.new(nom, 'AREA'); l.energy = e * k; l.size = tam; l.color = col; o = bpy.data.objects.new(nom, l); sc.collection.objects.link(o)
        o.location = V(alvo) + V(pos); o.rotation_euler = (-V(pos)).to_track_quat('-Z', 'Y').to_euler()

def encuadra(objs, d, lente=75, margen=1.04):
    """cámara mirando desde d, a la distancia justa para que todo quede dentro"""
    sc = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.lens = lente; cam.sensor_width = 36; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c
    c.rotation_euler = (-V(d).normalized()).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update(); R = c.rotation_euler.to_matrix().inverted()
    q = [R @ (o.matrix_world @ v.co) for o in objs for v in (o.data.vertices if len(o.data.vertices) < 2000 else list(o.data.vertices)[::9])]; t = 36 / lente / 2 / margen; cx = cy = 0
    for _ in range(14):
        z = max(p.z + max(abs(p.x - cx), abs(p.y - cy)) / t for p in q); X = [(p.x - cx) / (z - p.z) for p in q]; Y = [(p.y - cy) / (z - p.z) for p in q]; m = sum(z - p.z for p in q) / len(q)
        cx += (max(X) + min(X)) / 2 * m; cy += (max(Y) + min(Y)) / 2 * m
    c.location = c.rotation_euler.to_matrix() @ V((cx, cy, z)); return c

def rinde(ruta, px, muestras=48, py=None):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = muestras; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 8
    r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('HILOS', '4'))
    r.resolution_x = px; r.resolution_y = py or px; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = ruta; bpy.ops.render.render(write_still=True)
