"""Efectos de sonido de Dino Run (28-dic). Mezcla grabaciones CC0 de OpenGameArt con notas hechas aquí y deja un .ogg por cada efecto de USA.
   Uso: python3 hacer.py CARPETA   (CARPETA = donde se descomprimieron los packs de LEEME.md). Necesita numpy y ffmpeg."""
import sys,os,subprocess,glob
import numpy as np
SR=44100;SRC=sys.argv[1];OUT=os.path.dirname(os.path.abspath(__file__));rng=np.random.default_rng(7)
IDX={os.path.basename(f)[:-4]:f for f in glob.glob(SRC+'/**/*.ogg',recursive=True)}
USADOS=set()
def lee(n,v=1.0):
    """grabación n; v = velocidad (menos de 1: más grave y más larga)"""
    USADOS.add(n);r=subprocess.run(['ffmpeg','-v','error','-i',IDX[n],'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    x=np.frombuffer(r,np.float32).astype(float);k=np.nonzero(np.abs(x)>.012*np.abs(x).max())[0];x=x[max(0,k[0]-60):k[-1]+400];x=x/np.abs(x).max()
    return np.interp(np.arange(0,len(x)-1,v),np.arange(len(x)),x)
def filtro(x,bajo=0,alto=0,o=2):
    """deja pasar entre bajo y alto (Hz)"""
    n=len(x)+2048;f=np.fft.rfftfreq(n,1/SR);H=np.ones(len(f))
    if bajo:H/=np.sqrt(1+(bajo/np.maximum(f,1))**(2*o))
    if alto:H/=np.sqrt(1+(f/alto)**(2*o))
    return np.fft.irfft(np.fft.rfft(x,n)*H,n)[:len(x)]
def sala(x,seg=.5,mez=.2,alto=4200):
    """eco natural de un valle"""
    n=int(SR*seg*1.6);h=filtro(rng.standard_normal(n)*np.exp(-np.arange(n)/SR*6.9/seg),180,alto);h/=np.sqrt((h**2).sum());N=len(x)+n
    y=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(h,N),N);y[:len(x)]+=x*(1/mez-1)*1.0;return y*mez
def env(x,sube=.004,baja=.05):
    x=x.copy();a=int(sube*SR);b=min(len(x),int(baja*SR));x[:a]*=np.linspace(0,1,a);x[-b:]*=np.linspace(1,0,b)**1.5;return x
def suma(*L):
    """(sonido, volumen, segundo en que parte)"""
    n=max(len(x)+int(t*SR) for x,v,t in L);y=np.zeros(n)
    for x,v,t in L:i=int(t*SR);y[i:i+len(x)]+=x*v
    return y
T=lambda d:np.arange(int(d*SR))/SR
def marimba(f,d=.6,b=1.0):
    t=T(d);return env(np.sin(2*np.pi*f*t)*np.exp(-t*5.5/d*.8)+b*.32*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+b*.10*np.sin(2*np.pi*f*9.5*t)*np.exp(-t*60)+.25*filtro(rng.standard_normal(len(t)),300,2500)*np.exp(-t*220),.001,.05)
def campana(f,d=.5):
    t=T(d);return env(sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*q/d) for k,a,q in((1,1,4.5),(2.0,.45,6),(2.98,.28,9),(5.4,.12,16))),.001,.06)
def cuerno(f,d,v=1.0):
    """cuerno de aire, como una trutruca: muchas voces apenas desafinadas y un poco de soplido"""
    t=T(d);y=np.zeros(len(t))
    for de in(-.004,0,.0035):
        vb=1+de+.004*np.sin(2*np.pi*5.2*t)*np.clip(t*3-.6,0,1)-.03*np.exp(-t*38);ph=2*np.pi*np.cumsum(f*vb)/SR
        for k in range(1,14):
            if f*k<7000:y+=np.sin(ph*k+k)*k**-1.05*np.clip(t*(26-k*1.2),0,1)
    y+=.35*filtro(rng.standard_normal(len(t)),f,f*4);return filtro(env(y/5,.012,min(.09,d*.4)),120,2600)*v
def sube_a(x,db):x=x/np.abs(x).max();return x*10**(db/20)
def tope(x,k=1.6):x=x/np.abs(x).max();return np.tanh(x*k)/np.tanh(k)
S={}
# ---- en la pista ----
S['salto']=(env(suma((filtro(lee('sfx100v2_air_03',.92),250,6500),1,0),(filtro(lee('cloth2',1.2),400,5000),.35,0)),.002,.08),-7)
S['salto2']=(env(suma((filtro(lee('sfx100v2_air_03',1.3),350,8000),1,0),(marimba(784,.22),.28,.02),(marimba(1175,.25),.25,.07)),.002,.06),-7)
S['caida']=(env(suma((filtro(lee('footstep08',.8),60,2600),1,0),(filtro(lee('dropLeather',.75),50,1500),.8,0)),.001,.1),-5)
S['chapoteo']=(env(filtro(lee('splash_10',.9),120,7000),.001,.1),-6)
S['agacha']=(env(filtro(lee('cloth1',1.35),200,5500),.004,.12),-8)
S['choque']=(tope(env(suma((filtro(lee('hit_01',.8),50,4000),1,0),(filtro(lee('sfx100v2_wood_hit_02',.7),60,3500),.8,.004),(filtro(lee('slam_04',.6),40,900),1,0)),.001,.12),2),-2)
S['escudo']=(sala(env(suma((filtro(lee('sfx100v2_glass_03',.8),300,7000),.7,0),(campana(1047,.5),.6,0),(campana(1568,.5),.35,.05)),.001,.1),.35,.25),-6)
S['moneda']=(env(suma((campana(1568,.26),1,0),(filtro(lee('handleCoins2',1.25),1800,9000),.45,0)),.001,.06),-9)# suena en sol: el juego la sube por la escala en cada moneda seguida
S['huevo']=(env(suma((filtro(lee('plop_02',1.1),200,5000),.8,0),(marimba(784,.3),.7,.01)),.001,.05),-8)
S['fruta']=(env(suma((filtro(lee('eat_02',1.15),200,6000),.75,0),(marimba(523,.3),.6,.03)),.001,.05),-8)
S['roca']=(env(suma((filtro(lee('slam_03',.6),35,1400),1,0),(filtro(lee('sfx100v2_stones_02',.8),150,5000),.6,.05)),.001,.15),-5)
S['rompe']=(env(suma((lee('sfx100v2_wood_hit_01',.85),1,0),(filtro(lee('sfx100v2_stones_01',1),200,6000),.7,.04)),.001,.12),-6)
# ---- premios ----
S['premio']=(sala(suma(*[(marimba(f,.45),.8,i*.075) for i,f in enumerate((523,659,784,1047))],(campana(1568,.7),.4,.3),(campana(2093,.7),.25,.37)),.45,.22),-5)
S['fosil']=(sala(suma((filtro(lee('sfx100v2_stones_03',.9),200,6000),.8,0),(marimba(392,.4),.7,.12),(marimba(587,.4),.7,.2),(marimba(784,.7),.8,.28),(campana(1568,.7),.3,.36)),.45,.22),-5)
S['logro']=(sala(suma((cuerno(392,.16),.8,0),(cuerno(523,.16),.8,.16),(cuerno(784,.55),1,.32),(cuerno(659,.55),.6,.32),(campana(1568,.8),.35,.34),(filtro(lee('slam_06',.7),40,1500),.8,0),(filtro(lee('slam_06',.6),40,1500),1,.32)),.5,.22),-4)
# ---- dinosaurios ----
def sub(d,f0,f1):t=T(d);return np.sin(2*np.pi*np.cumsum(np.geomspace(f0,f1,len(t)))/SR)*np.sin(np.pi*np.clip(t/d,0,1))**.6*(1+.5*np.sin(2*np.pi*23*t))/1.5
S['rugido']=(sala(tope(env(suma((filtro(lee('monster_07',.58),45,3800),1,0),(filtro(lee('roar_02',.5),60,3000),.7,.12),(filtro(lee('scream_01',.42),300,2600),.22,.1),(sub(1.7,95,42),.55,.05)),.02,.45),2.2),.8,.26),-1.5)
S['grunido']=(sala(env(suma((filtro(lee('monster_04',.72),40,1800),1,0),(sub(1.4,62,48),.45,.1)),.06,.4),.6,.2),-4)
S['mordida']=(tope(env(suma((filtro(lee('slam_05',.7),50,2500),1,0),(filtro(lee('eat_03',.6),120,4000),.7,.02),(filtro(lee('monster_03',.6),50,2000),.6,.08)),.001,.2),1.8),-3)
for k,n,v,al in(('d_tripo','cute_05',.72,4200),('d_meshy','cute_04',.52,3000),('d_atacamatitan','cute_09',.42,2400),('d_gonkoken','cute_04',.78,3600),('d_stego','cute_01',.46,2600)):# voces alegres, cada una con su tamaño
    x=filtro(lee(n,v),90,al);S[k]=(sala(env(suma((x,1,0),(filtro(lee('grunt_03',v+.2),70,1200),.28,0)),.015,.15),.6,.24),-4)
R=S['rugido'][0]
for k,ex in(('j_lava',(('explosion',.35,40,900,.9,0),('monster_04',.5,40,1500,.8,.2))),('j_arbol',(('creak1',.4,80,2500,.8,0),('creak3',.35,80,2500,.7,.5),('sfx100v2_wood_03',.5,60,2500,.7,.2))),('j_agua',(('burble_02',.5,60,2500,.9,.1),('splash_04',.6,100,5000,.8,.2))),('j_roca',(('sfx100v2_stones_01',.45,60,3500,.9,0),('sfx100v2_stones_03',.5,60,3500,.9,.45),('slam_02',.45,35,900,.9,0)))):
    S[k]=(tope(env(suma((filtro(R,40,2200),1,.05),*[(filtro(lee(n,v),b,a),q,t) for n,v,b,a,q,t in ex]),.01,.4),1.5),-1.5)
S['j_ptero']=(sala(env(suma((filtro(lee('scream_02',.62),250,4200),1,0),(filtro(lee('monster_01',.6),120,3000),.6,.05),(R,.35,.1)),.01,.4),.8,.28),-2)
# ---- baile de victoria: 16 pulsos a 120 por minuto, uno por cada paso de baile.js ----
B=.5;P=[];pon=lambda x,v,b:P.append((x,v,b*B))
bom=lambda v=.55:filtro(lee('slam_02',v),35,1100);tac=lambda v=.9:filtro(lee('sfx100v2_wood_hit_01',v),150,5000);tic=lambda:env(filtro(lee('handleCoins2',1.7),3000,11000)[:int(.07*SR)],.001,.04)
N=dict(C3=130.8,E3=164.8,G3=196,A3=220,C4=261.6,D4=293.7,E4=329.6,G4=392,A4=440,C5=523.3,D5=587.3,E5=659.3,G5=784,A5=880,C6=1046.5)
Bo,Bo2,Ta,Ta2,Ti=bom(),bom(.7),tac(),tac(1.25),tic()
for b,n,d in((0,'G4',.5),(.5,'G4',.25),(.75,'C5',1.1),(2,'C5',.5),(2.5,'E5',.25),(2.75,'G5',1.2)):pon(cuerno(N[n],d*B*.95+.05),.62,b);pon(cuerno(N[n]/2,d*B*.95+.05),.38,b)
for b in(0,.75,2,2.75):pon(Bo,1,b)
for b in(1.25,1.5,1.75,3.25,3.5,3.625,3.75):pon(Ta,.35,b)
pon(cuerno(N['E4'],.55),.3,.75);pon(cuerno(N['C5'],.6),.35,2.75)
ME={4:'C5',4.5:'E5',4.75:'G5',5.25:'E5',5.5:'A5',6:'G5',6.5:'E5',6.75:'D5',7.25:'E5',7.5:'C5',12:'C5',12.25:'D5',12.5:'E5',12.75:'G5',13:'A5',13.25:'G5',13.5:'E5'}
for b,n in ME.items():pon(marimba(N[n],.5),.55,b);pon(marimba(N[n]/2,.5),.28,b)
for b,n in{4:'C3',4.75:'C3',5.5:'A3',6:'G3',6.75:'G3',7.5:'E3',12:'C3',12.75:'C3',13.5:'G3'}.items():pon(marimba(N[n],.7,.5),.75,b)
for b in range(8,12):# el T-Rex: pisotones y una frase grave
    pon(Bo,1.15,b);pon(Ta2,.4,b+.5);pon(Ta2,.25,b+.75)
for b,n in((8,'C4'),(8.5,'C4'),(8.75,'E4'),(9.25,'D4'),(10,'C4'),(10.5,'C4'),(10.75,'G4'),(11.25,'E4')):pon(marimba(N[n]/2,.6,1.4),.8,b);pon(cuerno(N[n]/2,.2),.4,b)
for b in(4,5.5,6,7.5,12,13.5):pon(Bo,.85,b)
for b in(5,7,13):pon(Ta,.55,b);pon(Bo2,.35,b)
for b in np.arange(4,13.75,.5):pon(Ti,.16 if b%1 else .26,b)
for i,n in enumerate(('C4','D4','E4','G4','A4','C5','D5','E5','G5','A5')):pon(marimba(N[n],.4),.35+.02*i,13.75+i*.115)# la vuelta
for b in(14,14.25,14.5,14.625,14.75,14.875):pon(Ta,.3+.1*(b-14),b)
for n,v in(('C4',.4),('G4',.4),('C5',.5),('E5',.45),('G5',.4)):pon(cuerno(N[n],.95),v,15)
pon(Bo,1.3,15);pon(marimba(N['C6'],.9),.5,15);pon(campana(1568,1.2),.28,15);pon(filtro(lee('gong_01',1.1),150,4500),.22,15)
S['baile']=(tope(sala(suma(*P),.45,.16),1.25),-2.5)
# El dueño (28-dic) eligió quedarse solo con los rugidos de los dinosaurios y la música del baile; el resto del juego suena como siempre.
# Las demás recetas quedan aquí por si las pide: basta agregar el nombre a USA y a sonidos_inmodule.js.
USA='rugido grunido d_tripo d_meshy d_atacamatitan d_gonkoken d_stego baile'.split()
for k,(x,db) in S.items():
    if k not in USA:continue
    x=sube_a(filtro(x,30),db);p='/tmp/_son.f32';x.astype(np.float32).tofile(p);q='4' if k in('baile','rugido') else '3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',p,'-c:a','libvorbis','-q:a',q,'-ar','44100','-map_metadata','-1','-fflags','+bitexact','-flags:a','+bitexact',f'{OUT}/{k}.ogg'],check=True)
    print(f"{k:15s} {len(x)/SR:5.2f} s  {os.path.getsize(OUT+'/'+k+'.ogg')/1024:5.0f} KB  media {20*np.log10(np.sqrt((x**2).mean())):6.1f} dB")
print('grabaciones usadas:',', '.join(sorted(USADOS)))
