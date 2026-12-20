import numpy as np,sys
from PIL import Image
a=np.asarray(Image.open('/tmp/fg/w/Image_0.png').convert('RGB')).astype(np.float32)/255
r,g,b=a[...,0],a[...,1],a[...,2];mx=a.max(-1);mn=a.min(-1);v=mx;s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-4),0)
lum=0.3*r+0.59*g+0.11*b
blue=(b>r+0.08)&(s>0.25)
out=np.zeros_like(a)
def lerp(c0,c1,t):t=np.clip(t,0,1)[...,None];return np.array(c0)*(1-t)+np.array(c1)*t
# piel y mazo (azul) -> azul marino/agua profunda con algo de turquesa
skin=lerp((0.01,0.10,0.32),(0.20,0.62,0.92),(lum-0.15)/0.65)
# pelaje crema -> espuma de mar: sombras turquesa, luces espuma
foam=lerp((0.02,0.22,0.42),(0.62,0.92,1.0),np.clip((lum-0.3)/0.6,0,1)**1.6)
# oscuro (armadura, cuero) -> piedra mojada azul verdosa
dark=lerp((0.01,0.05,0.09),(0.16,0.36,0.46),(lum-0.05)/0.5)
warm=(r>b+0.03)
t_dark=np.clip((0.5-lum)/0.15,0,1)  # 1=oscuro
base=np.where(blue[...,None],skin,foam*(1-t_dark[...,None])+dark*t_dark[...,None])
Image.fromarray((np.clip(base,0,1)*255).astype(np.uint8)).save('/tmp/fg/w/color_agua.png')
# emision suave: solo piel/mazo mas claros (brillo de agua)
em=np.where(blue[...,None],skin*np.clip((lum-0.35)/0.4,0,1)[...,None]*0.6,0)
Image.fromarray((np.clip(em,0,1)*255).astype(np.uint8)).save('/tmp/fg/w/emis_agua.png')
print('ok',blue.mean())
