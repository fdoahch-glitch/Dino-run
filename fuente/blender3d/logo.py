# Logo "DinoRun" en 3D (Blender/bpy): tabla de madera, letras verdes con relieve, hueso y hojas.
# Uso: python logo.py salida.glb [preview.png]
import bpy,sys,math,bmesh
from mathutils import Vector
out=sys.argv[1] if len(sys.argv)>1 else "/tmp/kit/logo.glb"
prev=sys.argv[2] if len(sys.argv)>2 else None
FONT=sys.argv[3] if len(sys.argv)>3 else "/tmp/kit/chango.ttf"
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,col,rough=.5,metal=0,spec=.5,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*col,1);b.inputs["Roughness"].default_value=rough;b.inputs["Metallic"].default_value=metal
    try:b.inputs["Coat Weight"].default_value=coat
    except Exception:pass
    return m
M={"wood":mat("wood",(.2,.1,.04),.62),"wood2":mat("wood2",(.3,.16,.06),.6),"green":mat("green",(.13,.62,.025),.32,0,.5,.5),"dark":mat("dark",(.02,.09,.01),.5),
 "cream":mat("cream",(.98,.9,.68),.5),"bone":mat("bone",(.95,.9,.78),.6),"leaf":mat("leaf",(.12,.5,.1),.55),"leaf2":mat("leaf2",(.2,.62,.12),.5),"vine":mat("vine",(.16,.32,.06),.7),"paw":mat("paw",(.22,.1,.04),.7)}
def addtext(txt,size,ext,bev,m,loc,font=FONT,align='CENTER',fit=0):
    bpy.ops.object.text_add(location=loc);o=bpy.context.object;o.data.body=txt;o.data.size=size;o.data.extrude=ext;o.data.bevel_depth=bev;o.data.bevel_resolution=2;o.data.resolution_u=3
    o.data.align_x=align;o.data.align_y='CENTER'
    try:o.data.font=bpy.data.fonts.load(font)
    except Exception as e:print(e)
    bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.data.materials.append(m)
    if fit:
        w=max(v.co.x for v in o.data.vertices)-min(v.co.x for v in o.data.vertices);k=fit/w;o.scale=(k,k,1);bpy.ops.object.transform_apply(scale=True)
    return o
# tabla
bpy.ops.mesh.primitive_cube_add(size=1);pl=bpy.context.object;pl.scale=(7.4,3.9,.5);pl.name="plank";bpy.ops.object.transform_apply(scale=True)
bv=pl.modifiers.new("b","BEVEL");bv.width=.22;bv.segments=5;pl.data.materials.append(M["wood"])
# tablones (vetas) como relieve
for i,y in enumerate([-1.15,0,1.15]):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,y,.27));o=bpy.context.object;o.scale=(7.2,1.08,.08);bpy.ops.object.transform_apply(scale=True)
    b2=o.modifiers.new("b","BEVEL");b2.width=.06;b2.segments=3;o.data.materials.append(M["wood2"] if i%2==0 else M["wood"])
# letras: contorno oscuro + verde
t1=addtext("DinoRun",2.55,.32,.05,M["dark"],(0,.62,.5),fit=7.0);t1.scale=(1.0,1.0,1.0)
bpy.ops.object.select_all(action='DESELECT')
g=addtext("DinoRun",2.5,.3,.09,M["green"],(0,.66,.78),fit=6.6)
# subtítulos
addtext("Inspirado en el libro",.34,.04,.005,M["cream"],(0,-.5,.34))
addtext("Huellas: Dinosaurios chilenos",.42,.05,.006,M["cream"],(0,-1.05,.34))
addtext("de Marité Villablanca",.34,.04,.005,M["cream"],(0,-1.55,.34))
# huesos esquinas
def bone(loc,rot,s=1):
    parts=[]
    bpy.ops.mesh.primitive_cylinder_add(radius=.1*s,depth=1.2*s,rotation=(0,math.radians(90),0));c=bpy.context.object;parts.append(c)
    for dx in(-.6*s,.6*s):
        for dy in(-.11*s,.11*s):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.17*s,location=(dx,dy,0),segments=16,ring_count=10);parts.append(bpy.context.object)
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:p.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();o=bpy.context.object;o.data.materials.append(M["bone"]);o.location=loc;o.rotation_euler=rot;return o
bone((-3.55,-1.45,.45),(0,.2,math.radians(35)),.9);bone((3.5,-1.4,.45),(0,.2,math.radians(-35)),.9)
# huella
bpy.ops.mesh.primitive_uv_sphere_add(radius=.28,location=(0,1.65,.32),segments=20,ring_count=12);p0=bpy.context.object;p0.scale=(1.2,1,.25);p0.data.materials.append(M["paw"])
for dx,dy in[(-.55,.35),(-.2,.6),(.2,.6),(.55,.35)]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.12,location=(dx,1.65+dy,.32),segments=14,ring_count=8);q=bpy.context.object;q.scale=(.9,1.3,.3);q.data.materials.append(M["paw"])
# hojas (curvas) en las esquinas
def leaf(loc,rot,s,m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.5,segments=16,ring_count=8);o=bpy.context.object;o.scale=(1.6*s,.34*s,.07*s);o.location=loc;o.rotation_euler=rot;o.data.materials.append(m);return o
for sx in(-1,1):
    for k,(a,s) in enumerate([(25,1.0),(55,.9),(85,.8),(-10,.9),(120,.7)]):
        leaf((sx*3.75+ sx*.1*k,1.7-k*.12,.5),(0,.4*sx,math.radians(a*sx)+(0 if sx>0 else math.pi)),s,M["leaf"] if k%2==0 else M["leaf2"])
# lianas: arco de tubo
def vine(pts):
    cu=bpy.data.curves.new("v","CURVE");cu.dimensions='3D';sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for i,p in enumerate(pts):bp=sp.bezier_points[i];bp.co=p;bp.handle_left_type=bp.handle_right_type='AUTO'
    cu.bevel_depth=.07;cu.bevel_resolution=3;o=bpy.data.objects.new("vine",cu);bpy.context.collection.objects.link(o);o.data.materials.append(M["vine"])
vine([(-3.6,1.9,.4),(-2.2,2.05,.55),(-.5,1.95,.5),(1.4,2.05,.55),(3.6,1.9,.4)]);vine([(-3.6,-1.9,.4),(-1.5,-2.0,.5),(1.2,-1.95,.5),(3.6,-1.9,.4)])
# convertir curvas y exportar
bpy.ops.object.select_all(action='SELECT')
for o in list(bpy.context.scene.objects):
    if o.type in('CURVE','FONT'):
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.shade_smooth() if hasattr(bpy.ops.object,'shade_smooth') else None
# modificadores aplicados en export
if prev:
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.device='CPU';sc.render.resolution_x=900;sc.render.resolution_y=480
    cam=bpy.data.objects.new("c",bpy.data.cameras.new("c"));sc.collection.objects.link(cam);cam.location=(0,-6,9.5);cam.rotation_euler=(math.radians(32),0,0);sc.camera=cam
    cam.data.lens=34
    for loc,e in[((-5,-6,10),900),((6,-3,8),500)]:
        l=bpy.data.objects.new("l",bpy.data.lights.new("l",'AREA'));l.data.energy=e;l.data.size=6;l.location=loc;sc.collection.objects.link(l)
    w=bpy.data.worlds.new("w");w.use_nodes=True;w.node_tree.nodes["Background"].inputs[0].default_value=(.5,.7,.9,1);sc.world=w
    sc.render.filepath=prev;bpy.ops.render.render(write_still=True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_apply=True,use_selection=False)
print("OK",out)
