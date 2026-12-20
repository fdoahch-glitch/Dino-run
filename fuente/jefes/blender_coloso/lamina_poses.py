import bpy,sys,math
from mathutils import Vector as V
bpy.ops.wm.open_mainfile(filepath='/tmp/mg/w/coloso_rig.blend');sc=bpy.context.scene
arm=bpy.data.objects['Esqueleto']
for t in arm.animation_data.nla_tracks:t.mute=True
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(0.55,0.6,0.68,1);bg.inputs[1].default_value=0.8
L=bpy.data.lights.new('s','SUN');L.energy=3.5;lo=bpy.data.objects.new('s',L);sc.collection.objects.link(lo);lo.rotation_euler=(math.radians(50),0,math.radians(30))
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False
sc.render.resolution_x=420;sc.render.resolution_y=420
cam=bpy.data.cameras.new('c');cam.lens=50;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
ctr=V((0,0,1.15));d=V((0.75,-1,0.25)).normalized();co.location=ctr+d*7.6;co.rotation_euler=(ctr-co.location).to_track_quat('-Z','Y').to_euler()
shots=[x.split(':') for x in sys.argv[-1].split(',')]
for nm,f in shots:
    arm.animation_data.action=bpy.data.actions[nm];sc.frame_set(int(f))
    sc.render.filepath=f'/tmp/mg/p/{nm}_{f}.png';bpy.ops.render.render(write_still=True)
