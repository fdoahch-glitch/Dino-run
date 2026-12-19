import bpy,math,sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
sc=bpy.context.scene
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.lens=50
def look(loc,tgt):
    from mathutils import Vector
    cam.location=loc;d=Vector(tgt)-Vector(loc);cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
for nm,e,r in(('sol',(0.7,0,-.4),4),('rel',(1.2,0,2.5),1.2)):
    l=bpy.data.objects.new(nm,bpy.data.lights.new(nm,'SUN'));l.data.energy=r;sc.collection.objects.link(l);l.rotation_euler=e
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.85,.85,.87,1);w.node_tree.nodes['Background'].inputs[1].default_value=.45
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.device='CPU';sc.render.resolution_x=1200;sc.render.resolution_y=700
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy'
views={'frente':((0,-11,1.9),(0,0,1.75)),'lado':((-9,-6,2.4),(0,0,1.7)),'cara':((0,-4,2.1),(0,0,2.1))}
for k in sys.argv[-1].split(','):
    look(*views[k]);sc.render.filepath='/tmp/ptb/p_'+k+'.png';bpy.ops.render.render(write_still=True)
