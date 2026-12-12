import numpy as np, cv2
from PIL import Image
U='/mnt/project-files/dinorun-unico/fuente/ui_ref/'
bg=np.array(Image.open(U+'bg.webp').convert('RGB'))
H,W=bg.shape[:2]
al=Image.open(U+'alan.webp').convert('RGBA')
x0,y0,x1,y1=248,476,484,1014
a=np.zeros((H,W),np.uint8);a[y0:y1,x0:x1]=np.array(al.resize((x1-x0,y1-y0)))[...,3]
a=cv2.dilate((a>40).astype(np.uint8),np.ones((25,25),np.uint8))
out=bg.copy().astype(np.float32)
for y in range(470,1045):
    xs=np.where(a[y]>0)[0]
    if len(xs)==0: continue
    if y>=730: continue
    l,r=xs.min(),xs.max()+1; n=r-l
    nl=min(n,l); nr=min(n,W-r)
    for i in range(n):
        t=i/max(1,n-1)
        pl=bg[y,l-1-(i%nl)] if nl>=8 else None
        pr=bg[y,r+(i%nr)] if nr>=8 else None
        if pl is None and pr is None: continue
        v=pr if pl is None else pl if pr is None else pl*(1-t)+pr*t
        if a[y,l+i]: out[y,l+i]=v
out=out.astype(np.uint8)
gm=np.zeros((H,W),np.uint8);gm[730:]=a[730:]
base=cv2.inpaint(bg,gm,6,cv2.INPAINT_TELEA)
base=cv2.GaussianBlur(base,(0,0),2.0)
band=bg[960:1035,60:700].astype(np.float32)
det=band-cv2.GaussianBlur(band,(0,0),2.5)
rng2=np.random.default_rng(5)
D=np.zeros((H,W,3),np.float32)
for by in range(790,1050,28):
    for bx in range(240,500,28):
        oy=rng2.integers(0,75-28);ox=rng2.integers(0,640-28)
        D[by:by+28,bx:bx+28]=det[oy:oy+28,ox:ox+28]
D=cv2.GaussianBlur(D,(0,0),.8)*1.5
D[:795]=0;D[470:660,250:500]=cv2.GaussianBlur(np.tile(det[:,:,:],(1,1,1))[0:1].repeat(190,0)[:, :250*1],(0,0),1)[:190,:250].astype(np.float32)[:, :250] if False else 0
gmask=gm>0
out[gmask]=np.clip(base[gmask].astype(np.float32)+D[gmask],0,255).astype(np.uint8)
rng=np.random.default_rng(3);g=rng.normal(0,5,(H,W,1))
m=cv2.GaussianBlur(a.astype(np.float32),(0,0),6)[...,None]
out=np.clip(out+g*m,0,255).astype(np.uint8)
res=np.where(a[...,None]>0,out,bg)
Image.fromarray(res).save('bg3.png');Image.fromarray(res).crop((100,450,650,1100)).save('chk.png')
