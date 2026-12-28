/* ===== GESTOS (25-dic, pedido del dueño): los dinos y Alan reaccionan =====
   Los gestos se suman ENCIMA de la animación que ya corre (Idle, Run, Jump…): son giros de unos pocos huesos calculados en cada cuadro.
   No agregan modelos, texturas ni llamadas de dibujo. En reposo solo cuestan guardar y devolver esos huesos.
   Antes de que el mezclador escriba se devuelven los huesos a como él los dejó (pre) y después se suma el gesto (post): three.js no reescribe
   un hueso cuyo valor no cambió, y sin eso el giro se acumularía.
   - drGestos(alan,{monta,riendas}) → {pre,post(dt),pon(nombre,seg),cola(nombre,seg),corta(),en(),calla}  Alan, a pie o montado.
   - drGestosDino(dino,clave) → lo mismo para el cuerpo del dino (inicio): mira, olfatea, cola, sacude, manos o patita, ruge.
   - envuelve(mezclador,...g): pre y post alrededor de cada mix.update.
   Cuándo se usa cada uno: en el inicio, jurasico/escena.js; en la carrera, gestos_inmodule.js.
   Alan: x a su izquierda, y arriba, z al frente; grados. Pestañear y mover la boca quedan para más adelante (decisión del dueño). */
(function(){
const G=Math.PI/180,S=Math.sin,C=Math.cos,ola=(t,f)=>.5-.5*C(t*f*Math.PI*2),suave=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
/* brazo l: b cuánto baja (0 en cruz, 90 pegado, negativo arriba) · a hacia adelante · c codo al frente · s codo hacia arriba · d dedos (0 abiertos, 1 cerrados) */
const brazo=(o,l,b,a,c,s,d)=>{const g=l==="L"?1:-1;o["w"+l]=1;o["d"+l]=d||0;o[l+"_Upperarm"]=[-(a||0),0,-g*b];o[l+"_Forearm"]=[0,-g*(c||0),g*(s||0)];o[l+"_Hand"]=[0,0,0];o[l+"_Clavicle"]=[0,0,-g*Math.max(-16,Math.min(6,b*.1))]};
const dos=(o,...x)=>{brazo(o,"L",...x);brazo(o,"R",...x)};
/* mirar hacia atrás: el giro se reparte entre cintura, pecho, cuello y cabeza. l: 1 por la izquierda, -1 por la derecha · k: cuánto */
const atras=(o,l,k)=>{o.Waist=[0,l*7*k,0];o.Spine01=[0,l*15*k,0];o.Spine02=[0,l*20*k,0];o.NeckTwist01=[0,l*30*k,0];o.Head=[2*k,l*58*k,l*-6*k]};
const pierna=(o,l,k)=>{o[l+"_Thigh"]=[-84*k,0,0];o[l+"_Calf"]=[104*k,0,0];o[l+"_Foot"]=[-14*k,0,0]};
/* cada gesto: (o, segundos desde que empezó, lado ±1, duración) */
const ALAN={
 /* ---- en la carrera y montado ---- */
 arranca:(o,t,l,d)=>{if(t<d*.42){dos(o,-40+S(t*17)*9,6,0,6);o.Head=[-10,0,S(t*9)*4]}else{brazo(o,l>0?"L":"R",-34+S(t*13)*12,-8,0,16);atras(o,l,suave((t-d*.42)/.25))}},
 mira:(o,t,l)=>atras(o,l,1),
 puno:(o,t)=>{const k=ola(t,2.4);brazo(o,"L",-14-30*k,6,0,62-46*k,1);o.Head=[-8,14,-5];o.Spine02=[-4,0,-4*k]},
 arriba:(o,t)=>{dos(o,-38+S(t*14)*11,4,0,6);o.Head=[-12,S(t*4)*12,S(t*9)*5];o.Spine02=[-6,0,S(t*7)*4]},
 festeja:(o,t,l,d)=>{const k=ola(t,2.2);if(t<d*.55){dos(o,-14-30*k,6,0,58-46*k,1);o.Head=[-12,0,0]}else{brazo(o,l>0?"L":"R",-24-16*k,-8,0,30-14*k,1);atras(o,l,.95)}},
 susto:(o,t)=>{const v=S(t*34)*3;dos(o,6+v,34,30,84+v);o.Head=[-10,S(t*30)*5,0];o.Spine01=[-9,0,0];o.Spine02=[-9,v,0];o.NeckTwist01=[-6,0,0]},
 golpe:(o,t)=>{if(t<.32){dos(o,-18,-22,0,18);o.Spine01=[20,0,0];o.Spine02=[16,0,0];o.Head=[24,0,0]}else{const k=Math.exp(-(t-.32)*1.5);brazo(o,"L",20,42,40,112,.4);o.Head=[8,S(t*13)*24*k,S(t*13+1)*13*k];o.Waist=[0,0,S(t*8)*6*k];o.Spine01=[-4,0,0]}},
 panico:(o,t,l)=>{if(t<.8){ALAN.susto(o,t)}else{atras(o,l,1);o.Head[1]+=S(t*22)*4;brazo(o,l>0?"R":"L",30,48,60,60+S(t*30)*4)}},
 gana:(o,t,l)=>{const f=t%2.6,k=ola(t,2.3);if(f<1.5){dos(o,-12-32*k,4,0,60-48*k,1);o.Head=[-14,0,S(t*8)*6];o.Spine02=[-8,0,S(t*7)*5]}else{dos(o,-38+S(t*15)*11,0,0,6);atras(o,l,.95)}},
 pierde:(o,t)=>{const v=S(t*2.6);dos(o,14,40,34,122);o.Head=[26,v*16,0];o.Spine01=[12,0,0];o.Spine02=[13,v*4,0];o.NeckTwist01=[8,0,0]},
 aplaude:(o,t)=>{const k=ola(t,3.2);dos(o,46,0,88-30*k,0);o.L_Upperarm[1]=-46+16*k;o.R_Upperarm[1]=46-16*k;o.Head=[-4,S(t*3)*10,S(t*6)*4];o.Spine02=[-3,S(t*3)*5,0]},
 acaricia:(o,t)=>{const k=ola(t,1.5);brazo(o,"L",50,64+12*k,10,0);o.Waist=[10,0,0];o.Spine01=[13,0,0];o.Spine02=[13,6,0];o.Head=[16,8,0]},
 /* ---- a pie, preparándose para la carrera ---- */
 salta:(o,t)=>{const f=t%.92/.92,a=Math.max(0,S((f-.24)/.6*Math.PI))*(f>.24&&f<.84?1:0),e=f<.24?S(f/.24*Math.PI):f>.84?S((f-.84)/.16*Math.PI)*.8:0;o.ya=1;o.alto=a*.17-e*.035;
  for(const l of["L","R"]){o[l+"_Thigh"]=[-34*e-16*a,0,0];o[l+"_Calf"]=[66*e+30*a,0,0];o[l+"_Foot"]=[-32*e+26*a,0,0]}const b=62-104*suave(a*1.6);dos(o,b,b>0?-26*e:6,0,8);o.Head=[10*e-12*a,0,0];o.Spine01=[12*e,0,0]},
 trota:(o,t)=>{const v=S(t*11);pierna(o,v>0?"L":"R",Math.abs(v)*.85);brazo(o,"L",74,-6-32*v,82,0,1);brazo(o,"R",74,-6+32*v,82,0,1);o.Head=[2,S(t*2)*10,0];o.Spine01=[8,v*7,0];o.ya=1;o.alto=Math.abs(C(t*11))*.022},
 estira:(o,t,l,d)=>{const m=t<d*.5?1:-1,e=suave(Math.min(t%(d*.5),d*.5-t%(d*.5))/.35);brazo(o,m>0?"L":"R",-52,0,0,34);brazo(o,m>0?"R":"L",50,-6,0,-86);o.Waist=[0,0,m*11*e];o.Spine01=[0,0,m*10*e];o.Spine02=[0,0,m*8*e];o.Head=[2,0,m*8*e]},
 punos:(o,t)=>{const v=S(t*9);o.wL=o.wR=1;brazo(o,"L",62,34+26*v,86,0,1);brazo(o,"R",62,34-26*v,86,0,1);o.Spine02=[4,v*13,0];o.Head=[6,-v*6,0];o.ya=1;o.alto=Math.abs(S(t*9))*.012}};
/* Alan solo en el inicio: qué hace entre saludo y saludo, y cuánto dura */
const SOLO=[["salta",1.84],["aplaude",2.4],["arriba",2],["trota",2.4],["estira",2.8],["punos",2.2]];
/* Alan montado en el inicio */
const MONTADO=[["arriba",1.8],["acaricia",2.2],["aplaude",2.2],["puno",1.7]];

/* guarda y devuelve los huesos que se tocan */
function base(H){let hay=false;return{
 pre(){if(hay)for(const x of H)x.b.quaternion.copy(x.m)},
 toma(){hay=true;for(const x of H)x.m.copy(x.b.quaternion)},
 suelta(){if(hay)for(const x of H)x.b.quaternion.copy(x.m);hay=false}}}
/* turno: qué gesto toca. azar = [[nombre, seg]…] para el inicio; hueco = segundos de descanso entre gestos */
function turnos(g,POSES,azar,hueco){let ult="",sig=hueco?hueco[0]*.6:0;g.t=0;g.d=0;g.n="";g.lado=1;g.q=[];
 g.pon=(n,d)=>{if(!POSES[n])return;if(n!==g.n)g.lado=-g.lado;g.n=n;g.t=0;g.d=d||1.6;g.q.length=0};
 g.cola=(n,d)=>{if(g.n){if(POSES[n])g.q[0]=[n,d]}else g.pon(n,d)};
 g.en=()=>g.n;
 return dt=>{if(g.n){g.t+=dt;if(g.t>=g.d){const x=g.q.shift();g.n="";if(x)g.pon(x[0],x[1]);else if(hueco)sig=hueco[0]+Math.random()*(hueco[1]-hueco[0])}}
  else if(azar&&!g.calla&&(sig-=dt)<=0){const L=azar.filter(x=>x[0]!==ult),x=L[Math.floor(Math.random()*L.length)];ult=x[0];g.pon(x[0],x[1])}}}

window.drGestos=function(m,op){const T=window.THREE;if(!T||!m)return null;op=op||{};
 /* reposo (en cruz) y ejes de cada hueso: hay que llamarla con el modelo recién leído, antes de posarlo o animarlo */
 const q=new T.Quaternion,q2=new T.Quaternion,e=new T.Euler,H=[],P={},inv=new T.Quaternion;m.updateMatrixWorld(true);m.getWorldQuaternion(inv).invert();
 const BR=/^([LR])_(Clavicle|Upperarm|Forearm|Hand|UpperarmTwist|ForearmTwist|ElbowShare|Index|Mid|Ring|Pinky|Thumb)/,CU=/^(Waist|Spine01|Spine02|NeckTwist01|Head|[LR]_(Thigh|Calf|Foot))$/;
 m.traverse(b=>{if(!b.isBone||P[b.name])return;const a=BR.exec(b.name),c=CU.test(b.name);if(!a&&!c)return;if(c&&op.monta&&/^[LR]_/.test(b.name))return;
  const p=b.parent.getWorldQuaternion(new T.Quaternion).premultiply(inv),x={b,n:b.name,m:new T.Quaternion,p,pi:p.clone().invert(),r:b.quaternion.clone(),v:[0,0,0],l:a?a[1]:"",dedo:a&&/Index|Mid|Ring|Pinky/.test(a[2])?(/1$/.test(b.name)?16:22)*(a[1]==="L"?-1:1):0};P[b.name]=x;H.push(x)});
 if(!P.L_Upperarm||!P.R_Upperarm)return null;
 const B=base(H),g={alto:0,calla:false,pre:B.pre},pasa=turnos(g,ALAN,op.azar,op.hueco),w={L:0,R:0},d={L:0,R:0},x0={L:true,R:true};
 g.corta=()=>{B.suelta();g.n="";g.q.length=0;w.L=w.R=0;g.alto=0;for(const x of H)x.v[0]=x.v[1]=x.v[2]=0;op.riendas&&op.riendas(0,0)};
 g.post=function(dt){pasa(dt);const o={};if(g.n&&!g.calla)ALAN[g.n](o,g.t,g.lado,g.d);
  B.toma();const k=1-Math.exp(-dt*(o.ya?34:g.calla?20:13)),kb=1-Math.exp(-dt*(g.calla?20:11));
  for(const l of["L","R"]){const a=w[l];w[l]+=((o["w"+l]?1:0)-a)*kb;if(w[l]<.004&&!o["w"+l])w[l]=0;if(o["d"+l]!=null)d[l]+=(o["d"+l]-d[l])*k;x0[l]=a<.02}
  g.alto+=((o.alto||0)-g.alto)*(o.ya?1-Math.exp(-dt*30):k);
  for(const x of H){const s=o[x.n];
   if(x.l){const a=w[x.l];if(!a)continue;
    if(s){const f=x0[x.l]?1:k;for(let i=0;i<3;i++)x.v[i]+=(s[i]-x.v[i])*f}
    if(x.dedo)q.setFromEuler(e.set(0,0,x.dedo*(1.1+d[x.l]*2.4)*G));else q.setFromEuler(e.set(x.v[0]*G,x.v[1]*G,x.v[2]*G));
    q2.copy(x.pi).multiply(q).multiply(x.p).multiply(x.r);x.b.quaternion.slerp(q2,a*a*(3-2*a))}
   else{let mv=false;for(let i=0;i<3;i++){x.v[i]+=((s?s[i]:0)-x.v[i])*k;if(Math.abs(x.v[i])>.03)mv=true;else if(!s)x.v[i]=0}
    if(mv){q.setFromEuler(e.set(x.v[0]*G,x.v[1]*G,x.v[2]*G));x.b.quaternion.premultiply(x.p).premultiply(q).premultiply(x.pi)}}}
  op.riendas&&op.riendas(w.L,w.R)};
 g.rie=op.riendas;g.baile=window.drBaile&&window.drBaile.alan(m,op);/* baile de victoria (baile/baile.js): necesita el mismo reposo */
 return g};

/* ---------- el cuerpo del dino (inicio). Sus huesos parten derechos, así que se gira directo en x izquierda, y arriba, z al frente ----------
   n = cuello, h = cabeza, c = cola: una función por hueso con f = 0 en la base y 1 en la punta */
const env=(t,d,a)=>suave(t/(a||.35))*suave((d-t)/(a||.45));
const DINO={
 mira:(o,t,l,d,k)=>{const e=env(t,d,.5),v=S(t*1.9);o.n=()=>[-5*e,l*v*15*k.cuello*e,0];o.h=[-4*e,l*v*22*e,l*S(t*3.1)*8*e]},
 olfatea:(o,t,l,d,k)=>{const e=env(t,d,.6);o.n=f=>[(k.baja||17)*(1+.2*f)*k.cuello*e,l*7*e*S(t*1.3),0];o.h=[(14+S(t*15)*5)*e,l*10*e*S(t*1.3),0];o.c=f=>[5*e,S(t*2.4-f*2)*8*e,0]},
 cola:(o,t,l,d,k)=>{const e=env(t,d,.4);o.c=f=>[-4*e,l*S(t*7-f*2.6)*(10+15*f)*k.cola*e,0];o.H=[0,-l*S(t*7+.5)*3.2*e,0];o.n=()=>[0,l*9*k.cuello*e,0];o.h=[0,l*18*e,l*6*e]},
 sacude:(o,t,l,d,k)=>{const e=env(t,d,.28),w=t*25;o.h=[4*e,S(w)*9*e,S(w)*22*e];o.n=f=>[2*e,S(w-.7+f*.7)*5*e,S(w-.7+f*.7)*7*k.cuello*e];o.p=[0,0,S(w-1.3)*4.2*e];o.H=[0,0,S(w-2)*2.6*e];o.c=f=>[0,S(w-2.4-f*2.2)*(6+9*f)*k.cola*e,S(w-2.4-f*2.2)*5*e]},
 manos:(o,t,l,d,k)=>{const e=env(t,d,.35);if(k.brazos){const v=S(t*13);o.L1=[(-58+v*24)*e,0,16*e];o.R1=[(-58-v*24)*e,0,-16*e];o.L2=[(-34-v*18)*e,0,0];o.R2=[(-34+v*18)*e,0,0];o.n=()=>[-6*e,0,0];o.h=[-8*e,S(t*4)*10*e,0]}
  else{const p=ola(t,1.45)*e,L=l>0?"L":"R";o[L+"1"]=[-60*p,0,0];o[L+"2"]=[94*p,0,0];o[L+"3"]=[-14*p,0,0];o.H=[-1.5*e,0,l*-1.6*e];o.n=()=>[-3*e,l*-6*e,0];o.h=[10*e,l*14*e,0]}},
 ruge:(o,t,l,d,k)=>{const e=env(t,d,.45);o.n=f=>[(-15+7*f)*k.cuello*e,S(t*20)*1.2*e,0];o.h=[-14*e,S(t*20)*3*e,0];o.p=[-4*e,0,0];o.c=f=>[-6*e,S(t*5-f*2)*10*e,0]}};
/* cuello y cola: cuánto se exagera según lo largo que es · brazos: manos libres (los demás se apoyan en cuatro patas y levantan una) */
const DK={tripo:{cuello:1,cola:1,brazos:1},atacamatitan:{cuello:1,cola:1,baja:13},meshy:{cuello:.85,cola:1,baja:13},stego:{cuello:1.7,cola:1.1},gonkoken:{cuello:1.35,cola:1}};
window.drGestosDino=function(m,clave,op){const T=window.THREE;if(!T||!m)return null;op=op||{};const k=DK[clave]||DK.tripo,H=[],q=new T.Quaternion,e=new T.Euler,re=/^(Hips|Chest|Head|Neck\d|Tail\d|[LR]_(Arm|Front)\d)$/;
 m.traverse(b=>{if(b.isBone&&re.test(b.name)&&!H.some(x=>x.n===b.name))H.push({b,n:b.name,m:new T.Quaternion,v:[0,0,0]})});
 const N=H.filter(x=>/^Neck/.test(x.n)).length,K=H.filter(x=>/^Tail/.test(x.n)).length;
 for(const x of H){const i=+x.n.slice(-1)||0;x.t=/^Neck/.test(x.n)?"n":/^Tail/.test(x.n)?"c":x.n==="Head"?"h":x.n==="Chest"?"p":x.n==="Hips"?"H":x.n[0]+i;x.f=x.t==="n"?i/N:x.t==="c"?i/K:0}
 const B=base(H),g={alto:0,calla:false,pre:B.pre},pasa=turnos(g,DINO,op.azar?[["mira",3.2],["olfatea",3],["cola",2.8],["sacude",1.5],["manos",2.4],["ruge",1.8]]:null,op.hueco||[.9,2.2]);let r=0;
 g.corta=()=>{B.suelta();g.n="";for(const x of H)x.v[0]=x.v[1]=x.v[2]=0};
 g.post=function(dt){pasa(dt);r+=dt;const o={};if(g.n&&!g.calla)DINO[g.n](o,g.t,g.lado,g.d,k);
  B.toma();const s=1-Math.exp(-dt*28);
  for(const x of H){let a=o[x.t];if(typeof a==="function")a=a(x.f);const v=x.v;
   /* siempre: la cola se mece y el cuello respira un poco */
   const y=x.t==="c"?S(r*1.7-x.f*2.2)*(2+4*x.f)*k.cola:0,p=x.t==="n"?S(r*1.5+x.f)*1.1*k.cuello:0;
   v[0]+=((a?a[0]:0)+p-v[0])*s;v[1]+=((a?a[1]:0)+y-v[1])*s;v[2]+=((a?a[2]:0)-v[2])*s;
   if(Math.abs(v[0])+Math.abs(v[1])+Math.abs(v[2])>.02){q.setFromEuler(e.set(v[0]*G,v[1]*G,v[2]*G));x.b.quaternion.premultiply(q)}}};
 return g};
window.drGestos.SOLO=SOLO;window.drGestos.MONTADO=MONTADO;window.drGestos.poses=ALAN;
window.drGestos.envuelve=(mix,...g)=>{const u=mix.update;mix.update=function(dt){for(const x of g)x&&x.pre();const r=u.call(this,dt);for(const x of g)x&&x.post(dt);return r};return mix};
})();
