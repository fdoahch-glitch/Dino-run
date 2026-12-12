from rembg import remove,new_session
from PIL import Image
S=new_session('isnet-general-use')
C=Image.open('/tmp/ex/img_c.webp').convert('RGB')
for k,b in {'mochila':(40,335,300,565),'cristal':(50,605,300,845),'trex':(60,880,300,1105)}.items():
    o=remove(C.crop(b),session=S,alpha_matting=True);o=o.crop(o.getbbox());o.save(f'/tmp/mock/a/{k}.webp',quality=92)
    bg=Image.new('RGBA',o.size,(60,120,60,255));bg.alpha_composite(o);bg.save(f'/tmp/ex/cut_{k}.png')
