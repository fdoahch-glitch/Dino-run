import bpy,sys,math
from mathutils import Vector
def luces():
    sc=bpy.context.scene
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
    b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(.55,.68,.85,1);b.inputs[1].default_value=.9
    for e,r in((3.2,(50,0,-40)),(1.2,(60,0,140))):
        l=bpy.data.lights.new('s','SUN');l.energy=e;l.angle=.15;o=bpy.data.objects.new('s',l);o.rotation_euler=[math.radians(x) for x in r];sc.collection.objects.link(o)
    sc.view_settings.view_transform='Standard'
def foto(out,az,el=8,c=(0,0,0),s=2.4,wh=(900,700),samples=24):
    sc=bpy.context.scene
    cam=bpy.data.objects.get('CAM')
    if not cam:
        cd=bpy.data.cameras.new('CAM');cam=bpy.data.objects.new('CAM',cd);sc.collection.objects.link(cam);cd.type='ORTHO'
    cam.data.ortho_scale=s;sc.camera=cam
    a,e=math.radians(az),math.radians(el)
    d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
    cam.location=Vector(c)+d*6;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.cycles.use_denoising=True;sc.cycles.max_bounces=3
    sc.render.resolution_x,sc.render.resolution_y=wh;sc.render.filepath=out;sc.render.image_settings.file_format='PNG'
    bpy.ops.render.render(write_still=True)
def puntos(objs):
    import numpy as np
    dg = bpy.context.evaluated_depsgraph_get(); R = []
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v)
        m = np.array(ev.matrix_world); R.append(v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]); ev.to_mesh_clear()
    return np.concatenate(R)
def foto_auto(out, az, el, P, wh, samples=16, margen=1.08):
    '''encuadra sola la figura completa'''
    import numpy as np
    a, e = math.radians(az), math.radians(el); d = np.array((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
    x = np.array((-math.sin(a), math.cos(a), 0)); y = np.cross(d, x); u, v = P @ x, P @ y
    c = x * (u.min() + u.max()) / 2 + y * (v.min() + v.max()) / 2
    s = max(np.ptp(u), np.ptp(v) * wh[0] / wh[1]) * margen
    foto(out, az, el, tuple(c), float(s if wh[0] >= wh[1] else s * wh[1] / wh[0]), wh, samples)
def escenario(z=-.5):
    '''suelo de pasto y cielo suave para las capturas que se muestran'''
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, z)); o = bpy.context.object
    m = bpy.data.materials.new('pasto'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.09, .2, .03, 1); r.color_ramp.elements[1].color = (.27, .42, .08, 1); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
    nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); o.data.materials.append(m)
