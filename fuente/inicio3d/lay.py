import numpy as np, cv2
from PIL import Image, ImageDraw
U='/mnt/project-files/dinorun-unico/fuente/ui_ref/'
bg=np.array(Image.open('bg3.png').convert('RGB'));H,W=bg.shape[:2]
def poly(pts,blur=10):
    im=Image.new('L',(W,H),0);ImageDraw.Draw(im).polygon(pts,fill=255);a=np.array(im).astype(np.float32)/255
    return cv2.GaussianBlur(a,(0,0),blur/2) if blur else a
mk=np.array(Image.open(U+'masks.png').convert('RGB').resize((W,H),Image.BILINEAR)).astype(np.float32)/255
lake0=mk[...,0];fall=mk[...,1]
fg=poly([(0,718),(135,722),(180,798),(480,800),(486,742),(756,736),(756,1344),(0,1344)],12)
Y=np.arange(H)[:,None]*np.ones((1,W))
# lago: máscara original + el hueco de Alan entre 662 y 800 (centro)
hole=np.zeros((H,W),np.float32);hole[664:800,236:500]=1;hole=cv2.GaussianBlur(hole,(0,0),6)
lake=poly([(0,692),(150,694),(272,670),(480,668),(492,734),(620,724),(756,722),(756,740),(490,748),(480,800),(180,800),(135,724),(0,724)],6)
lake=lake*(1-fg)
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
mid=sm(330,440,Y)*(1-lake)*(1-fg)
mid=np.maximum(mid,poly([(0,190),(125,190),(125,420),(0,420)],24)*(1-fg)*(1-lake))
lum=(bg.astype(np.float32)@np.array([.299,.587,.114],np.float32))/255
green=(bg[...,1].astype(np.float32)>bg[...,0].astype(np.float32)*0.95)|(lum<.38)
pal=np.maximum(poly([(512,0),(756,0),(756,360),(640,330),(560,200)],6),poly([(140,30),(345,30),(335,200),(240,215),(180,170)],6))
top=pal*(green&(lum<.62)).astype(np.float32)
top=np.clip(cv2.GaussianBlur(top,(0,0),1.2)*1.1,0,1)
mid=mid*(1-top)
out=np.stack([mid,fg,top],-1)
Image.fromarray((out*255).astype(np.uint8)).save('lay.png')
Image.fromarray((np.stack([lake,fall,np.zeros_like(lake)],-1)*255).astype(np.uint8)).save('masks2.png')
viz=np.concatenate([np.stack([mid*255]*3,-1),np.stack([fg*255]*3,-1),np.stack([top*255]*3,-1),np.stack([lake*255]*3,-1)],1).astype(np.uint8)
Image.fromarray(viz).resize((viz.shape[1]//3,viz.shape[0]//3)).save('layviz.png')
