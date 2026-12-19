import bpy,math,sys
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/tmp/ptb/ptero_final.blend')
sc=bpy.context.scene;arm=bpy.data.objects['Esqueleto']
for t in arm.animation_data.nla_tracks:t.mute=True
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.lens=50
def look(loc,tgt):
    cam.location=loc;d=Vector(tgt)-Vector(loc);cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
for nm,e,r in(('sol',(0.9,0.2,-.5),3.5),('rel',(1.2,0,2.5),1.0)):
    l=bpy.data.objects.new(nm,bpy.data.lights.new(nm,'SUN'));l.data.energy=r;sc.collection.objects.link(l);l.rotation_euler=e
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.9,.92,1);w.node_tree.nodes['Background'].inputs[1].default_value=.5
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.render.resolution_x=1200;sc.render.resolution_y=750
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy'
jobs=[('a',None,0,((0,-11,2.0),(0,0,1.65))),('b','Lanzar',13,((0,-5.5,2.0),(0,0,1.8))),('c',None,0,((-8.5,-7,2.8),(0,0,1.6))),('d','Aleteo',12,((0,-11,2.0),(0,0,1.65)))]
for k,an,f,v in jobs:
    if an:
        arm.animation_data.action=bpy.data.actions[an]
        try: arm.animation_data.action_slot=bpy.data.actions[an].slots[0]
        except Exception: pass
    else: arm.animation_data.action=None;[setattr(pb,'rotation_quaternion',(1,0,0,0)) for pb in arm.pose.bones];[setattr(pb,'location',(0,0,0)) for pb in arm.pose.bones]
    sc.frame_set(f);look(*v);sc.render.filepath='/tmp/ptb/lam_'+k+'.png';bpy.ops.render.render(write_still=True)
