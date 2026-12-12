import numpy as np
from PIL import Image, ImageFilter, ImageOps, ImageDraw
A=Image.open('/home/claude/dino-run/fuente/ui_ref/bg3.webp').convert('RGB');W,H=A.size
a=np.asarray(A).astype(np.float32)
out=a.copy()
def feather_mask(w,h,f):
    m=Image.new('L',(w,h),0);ImageDraw.Draw(m).rectangle((f,f,w-f,h-f),fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(f/2))).astype(np.float32)[...,None]/255
def paste(dst,src,x,y,f=10):
    h,w=src.shape[:2];m=feather_mask(w,h,f)
    reg=dst[y:y+h,x:x+w];dst[y:y+h,x:x+w]=reg*(1-m)+src*m
# 1) cielo: degradado por filas tomado de columnas limpias (x 585-605)
c0=a[118:134,360:400].reshape(-1,3).mean(0);c1=a[262:272,560:600].reshape(-1,3).mean(0)
y0,y1=122,330
for y in range(y0,y1):
    t=(y-y0)/(y1-y0);out[y,40:720]=c0*(1-t)+c1*t
# 2) montañas lejanas: copiar la montaña derecha (espejada) al centro, con bruma
mt=a[212:300,618:695];mtf=mt[:,::-1]
haze=np.array([238,214,160],np.float32)
for (x,src,k) in ((150,mtf,0.5),(330,mt,0.38),(500,mtf,0.55)):
    s=src*(1-k)+haze*k;paste(out,s,x,222,14)
# 3) línea de selva: tiras de la izquierda (araucarias) y derecha, espejadas y repetidas
L=a[285:450,52:135];R=a[290:450,622:695]
strips=[(105,L[:,::-1],285),(175,R,292),(235,L,285),(300,R[:,::-1],290),(365,L[:,::-1],287),(430,R,291),(495,L,286),(560,R[:,::-1],290)]
for x,s,y in strips:
    paste(out,s,x,y,14)
# 4) fundir con la franja limpia de abajo (y 440-470)
blend=np.clip((np.arange(H)-425)/35,0,1)[:,None,None]
zone=np.zeros((H,W,1));zone[122:470,100:655]=1
zone=np.asarray(Image.fromarray((zone[...,0]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(26))).astype(np.float32)[...,None]/255
top=np.clip((np.arange(H)-118)/80,0,1)[:,None,None];top=top*top*(3-2*top)
zone=zone*top
res=out*zone*(1-blend)+a*(1-zone*(1-blend))
paste(res,a[540:610,35:108].copy(),35,455,8)
from PIL import ImageEnhance
im=Image.fromarray(res.clip(0,255).astype(np.uint8));im.save('/tmp/ex/bgfix.png')
im=ImageEnhance.Color(im).enhance(1.28);im=ImageEnhance.Contrast(im).enhance(1.08);im.save('/tmp/mock/a/bg_menu.webp',quality=90)
