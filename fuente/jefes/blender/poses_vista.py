import bpy,math,sys
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/tmp/ptb/ptero_final.blend')
sc=bpy.context.scene;arm=bpy.data.objects['Esqueleto']
for t in arm.animation_data.nla_tracks:t.mute=True
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.lens=50
def look(loc,tgt):
    cam.location=loc;d=Vector(tgt)-Vector(loc);cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
for nm,e,r in(('sol',(0.7,0,-.4),4),('rel',(1.2,0,2.5),1.2)):
    l=bpy.data.objects.new(nm,bpy.data.lights.new(nm,'SUN'));l.data.energy=r;sc.collection.objects.link(l);l.rotation_euler=e
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.85,.85,.87,1);w.node_tree.nodes['Background'].inputs[1].default_value=.45
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.render.resolution_x=600;sc.render.resolution_y=400
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy'
cam_v=sys.argv[-1]
look(*({'f':((0,-12,2.0),(0,0,1.6)),'l':((-9,-7,2.6),(0,0,1.6)),'c':((0,-6,2.0),(0,0,1.8))}[cam_v]))
for an,f in(('Lanzar',13),('Rugido',20),('Aleteo',0),('Golpe',4)):
    arm.animation_data.action=bpy.data.actions[an]
    try: arm.animation_data.action_slot=bpy.data.actions[an].slots[0]
    except Exception as ex: pass
    sc.frame_set(f);sc.render.filepath='/tmp/ptb/pose_%s_%s_%d.png'%(cam_v,an,f);bpy.ops.render.render(write_still=True)
