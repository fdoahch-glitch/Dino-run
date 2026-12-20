import bpy
D='/tmp/fg/w/'
def img(f,cs):
    im=bpy.data.images.get(f) or bpy.data.images.load(D+f);im.colorspace_settings.name=cs;return im
def cuerpo(ml,alpha=None):
    ml.use_nodes=True;nt=ml.node_tree;N=nt.nodes;L=nt.links;N.clear()
    out=N.new('ShaderNodeOutputMaterial');bs=N.new('ShaderNodeBsdfPrincipled');L.new(bs.outputs[0],out.inputs[0])
    c=N.new('ShaderNodeTexImage');c.image=img('color_agua.png','sRGB');L.new(c.outputs[0],bs.inputs['Base Color'])
    e=N.new('ShaderNodeTexImage');e.image=img('emis_agua.png','sRGB');L.new(e.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=1.0
    bs.inputs['Roughness'].default_value=0.32;bs.inputs['Metallic'].default_value=0.0
    if alpha is not None:
        bs.inputs['Alpha'].default_value=alpha;ml.surface_render_method='BLENDED' if hasattr(ml,'surface_render_method') else None
        try:ml.blend_method='BLEND'
        except:pass
    return bs
def color(nm,rgb,rough=0.4,alpha=None,em=None,emS=0,vcol=False,metal=0):
    ml=bpy.data.materials.new(nm);ml.use_nodes=True;nt=ml.node_tree;N=nt.nodes;L=nt.links;bs=N['Principled BSDF']
    bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    if vcol:
        a=N.new('ShaderNodeVertexColor');a.layer_name='Col';L.new(a.outputs[0],bs.inputs['Base Color'])
    if em:bs.inputs['Emission Color'].default_value=(*em,1);bs.inputs['Emission Strength'].default_value=emS
    if alpha is not None:
        bs.inputs['Alpha'].default_value=alpha
        try:ml.surface_render_method='BLENDED'
        except:pass
    return ml
