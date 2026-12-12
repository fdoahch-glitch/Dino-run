from rembg import remove,new_session
from PIL import Image
S=new_session('isnet-general-use')
P=Image.open('/tmp/ex/img_p.webp').convert('RGB');C=Image.open('/tmp/ex/img_c.webp').convert('RGB')
J={'trofeo':(P,(108,496,236,610)),'amonite':(P,(492,496,610,610)),'huevo':(P,(120,622,224,732)),'huevo_esp':(P,(500,626,606,734)),
 'huella':(P,(112,752,236,860)),'mineral':(P,(496,742,616,856)),'monedas':(P,(232,866,356,970)),
 'col_ico':(P,(196,1296,380,1430)),'bita_ico':(P,(594,1296,746,1430)),
 'mochila':(C,(58,348,282,552)),'cristal':(C,(62,616,284,834)),'trex':(C,(72,890,284,1094))}
for k,(im,b) in J.items():
    c=im.crop(b);o=remove(c,session=S);bb=o.getbbox();o=o.crop(bb);o.save(f'/tmp/mock/a/{k}.webp',quality=92)
# avatar: círculo
a=P.crop((122,186,418,482)).convert('RGBA');m=Image.new('L',a.size,0)
from PIL import ImageDraw;ImageDraw.Draw(m).ellipse((6,6,a.size[0]-6,a.size[1]-6),fill=255);a.putalpha(m);a.save('/tmp/mock/a/avatar.webp',quality=92)
print('ok')
