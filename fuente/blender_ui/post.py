import sys,glob,os,numpy as np
from PIL import Image
src,dst=sys.argv[1],sys.argv[2]
for f in glob.glob(src+'/*.png'):
    n=os.path.basename(f)[:-4];im=np.array(Image.open(f).convert('RGBA')).astype(np.float32)
    if n!='inner':
        h,w=im.shape[:2];sh=im[...,:3].max(-1)<=3
        a=im[...,3]
        e=np.minimum.outer(np.minimum(np.arange(h),np.arange(h)[::-1]),np.minimum(np.arange(w),np.arange(w)[::-1]))
        fade=np.clip(e/(0.06*min(h,w)),0,1)
        a2=np.clip((a-26)/(255-26),0,1)*255*fade*0.85
        im[...,3]=np.where(sh,a2,a)
    Image.fromarray(im.clip(0,255).astype(np.uint8)).save(f'{dst}/{n}.webp',quality=90,method=6)
