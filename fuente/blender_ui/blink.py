import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A=Image.open('/tmp/ex/img_p.webp').convert('RGB').crop((122,186,418,482))
S=4;W=296*S
eyes=[(128.5,132,18.5,17),(188,138,13.5,16.5)]
def skin(x,y): return np.asarray(A.getpixel((int(x),int(y))),np.float32)
yy,xx=np.mgrid[0:W,0:W]/S
def make(frac):
    out=np.zeros((W,W,4),np.float32)
    m=Image.new('L',(W,W),0);d=ImageDraw.Draw(m)
    for cx,cy,rx,ry in eyes:
        rx+=5;ry+=4.5
        top=skin(cx,cy-ry-2);bot=skin(cx,cy+ry+3)
        inside=((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1
        base=cy-ry+2*ry*frac
        sag=ry*0.22*np.clip(1-((xx-cx)/rx)**2,0,1)
        lid=inside&(yy<=base+sag)
        t=np.clip((yy-(cy-ry))/(2*ry),0,1)[...,None]
        col=top*(1-t)+bot*t
        near=((xx-cx)/(rx+6))**2+((yy-cy)/(ry+6))**2<=1
        out[near,:3]=col[near];out[lid,3]=255
        pts=[]
        for i in range(41):
            x=cx-rx*0.92+2*rx*0.92*i/40
            y=base+ry*0.22*max(0,1-((x-cx)/rx)**2)
            if frac>=0.99: y=cy+ry*0.05+ry*0.3*max(0,1-((x-cx)/rx)**2)-ry*0.1
            pts.append((x*S,y*S))
        d.line(pts,fill=255,width=int(2.6*S),joint='curve')
    mm=np.asarray(m).astype(np.float32)/255
    lash=np.array([70,32,14],np.float32)
    out[...,:3]=out[...,:3]*(1-mm[...,None])+lash*mm[...,None];out[...,3]=np.maximum(out[...,3],mm*255)
    rgb=Image.fromarray(out[...,:3].clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(S*0.4))
    al=Image.fromarray(out[...,3].clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(S*0.8))
    im=rgb.convert('RGBA');im.putalpha(al);return im.resize((296,296),Image.LANCZOS)
make(0.5).save('/tmp/mock/a/blink_half.webp',quality=92)
make(1.0).save('/tmp/mock/a/blink_closed.webp',quality=92)
for n in ['half','closed']:
    b=A.convert('RGBA');b.alpha_composite(Image.open(f'/tmp/mock/a/blink_{n}.webp'));b.crop((95,100,225,175)).resize((520,300)).save(f'/tmp/ex/eye_{n}.png')
