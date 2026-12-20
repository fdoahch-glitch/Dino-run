import bpy
def mat(ml,d='/tmp/mg/w/',em=1.0):
    nt=ml.node_tree;N=nt.nodes;L=nt.links;N.clear()
    out=N.new('ShaderNodeOutputMaterial');bs=N.new('ShaderNodeBsdfPrincipled');L.new(bs.outputs[0],out.inputs[0])
    def T(f,cs):
        t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(d+f);t.image.colorspace_settings.name=cs;return t
    c=T('color.png','sRGB');L.new(c.outputs[0],bs.inputs['Base Color'])
    n=T('normal.png','Non-Color');nm=N.new('ShaderNodeNormalMap');L.new(n.outputs[0],nm.inputs['Color']);L.new(nm.outputs[0],bs.inputs['Normal'])
    e=T('emis.png','sRGB');L.new(e.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=em
    bs.inputs['Roughness'].default_value=0.85
