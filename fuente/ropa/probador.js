/* ===== ALAN EN EL PROBADOR (24-dic, pedido del dueño): se mueve mientras le cambian la ropa =====
   Al abrir está en cruz y baja los brazos. Con cada prenda vuelve a abrir los brazos, ahí se cambia, y después la mira o la toca según el lugar del cuerpo.
   Sin clips: la malla sin animar ya está en cruz; cada gesto son giros de huesos en ejes de Alan (x a su izquierda, y arriba, z al frente), en grados, que se alcanzan con suavidad.
   drProbador(modelo) → {mueve(dt), cambia(lugar, fn), gesto(nombre), en()}.  fn se llama con los brazos abiertos: ahí se pone la prenda. */
(function(){
const G=Math.PI/180,DE=["Index","Mid","Ring","Pinky"];
/* brazos: b = cuánto baja (0 cruz, 90 pegado, negativo arriba) · a = hacia adelante · c = codo al frente · s = codo hacia arriba (negativo: hacia adentro) */
const brazo=(o,l,b,a,c,s,m)=>{const g=l==="L"?1:-1;o[l+"_Upperarm"]=[-(a||0),0,-g*b];o[l+"_Forearm"]=[0,-g*(c||0),g*(s||0)];o[l+"_Clavicle"]=[0,0,-g*Math.max(-14,Math.min(6,b*.08))];if(m)o[l+"_Hand"]=[0,-g*(m[0]||0),g*(m[1]||0)]};
const dos=(o,...x)=>{brazo(o,"L",...x);brazo(o,"R",...x)};
const pierna=(o,l,k)=>{o[l+"_Thigh"]=[-34*k,0,0];o[l+"_Calf"]=[46*k,0,0];o[l+"_Foot"]=[-16*k,0,0]};
const S=Math.sin,ola=(t,f)=>.5-.5*Math.cos(t*f*Math.PI*2);
const POSES={
 cruz:(o,t)=>{dos(o,0,0,0,0);o.Head=[-3,0,0];o.dedos=0},
 quieto:(o,t)=>{dos(o,70+S(t*1.7)*1.5,4,16+S(t*1.7)*2,0);const p=S(t*.8);o.Waist=[0,0,p*2.2];o.Spine01=[0,p*3,-p*2];o.Head=[S(t*.55)*4,S(t*.43)*16,p*2]},
 cabeza:(o,t)=>{const q=S(t*7)*4;dos(o,-22,18,0,104+q);o.Head=[-5,S(t*2.4)*10,S(t*7)*4];o.Spine02=[-4,0,0]},
 ojos:(o,t)=>{brazo(o,"R",12,48,20,112+S(t*8)*3);brazo(o,"L",52,0,0,-82);o.Head=[2,S(t*2.2)*16,S(t*2.2)*5]},
 torso:(o,t)=>{const v=S(t*3);dos(o,58,14,86+v*8,-6);o.Head=[20,v*12,0];o.Spine01=[0,v*12,0];o.Spine02=[2,v*8,0]},
 piernas:(o,t)=>{const v=S(t*3.6);dos(o,50,-6,0,-86);o.Head=[20,v*14,0];o.Waist=[0,v*9,v*4];pierna(o,v>0?"L":"R",Math.abs(v)*.6)},
 pies:(o,t)=>{const v=S(t*5.2);dos(o,46+v*4,0,10,0);o.Head=[22,v*8,0];pierna(o,v>0?"L":"R",Math.abs(v))},
 espalda:(o,t)=>{dos(o,66,20,128+S(t*5)*4,8);o.Spine02=[-6,S(t*2.4)*8,0];o.Head=[-2,S(t*2.4)*24,0];o.alto=ola(t,1.3)*.012},
 alegre:(o,t)=>{dos(o,-58+S(t*11)*7,0,0,12);o.Head=[-10,0,S(t*9)*5];const k=ola(t,1.55);o.alto=k*.075;o.L_Calf=o.R_Calf=[k*34,0,0];o.L_Thigh=o.R_Thigh=[-k*12,0,0];o.dedos=0},
 saludo:(o,t)=>{brazo(o,"R",-34,8,0,52+S(t*10)*20);brazo(o,"L",68,0,14,0);o.Head=[-4,0,7+S(t*5)*3];o.Waist=[0,0,-2];o.dedos=0},
 mira:(o,t)=>{const v=S(t*2.2);dos(o,54,22,74,0);o.Head=[16,v*20,0];o.Spine01=[0,v*7,0]}};
window.drProbador=function(m){const T=window.THREE;if(!T||!m)return null;m.updateMatrixWorld(true);
 const inv=new T.Quaternion,H={},q=new T.Quaternion,e=new T.Euler,y0=m.position.y;m.getWorldQuaternion(inv).invert();
 m.traverse(b=>{if(!b.isBone||H[b.name])return;const p=b.parent.getWorldQuaternion(new T.Quaternion).premultiply(inv);H[b.name]={b,r:b.quaternion.clone(),p,pi:p.clone().invert(),v:[0,0,0]}});
 if(!H.L_Upperarm||!H.R_Upperarm)return null;
 let cola=[["cruz",1.15]],t=0,tg=0,alto=0,ded=0,sig=5,ult="";const n=()=>cola.length?cola[0][0]:"quieto";
 const nuevo=()=>{t=0;const c=cola[0];if(c&&c[2]){const f=c[2];c[2]=null;c[3]=f}};
 return{en:n,
  /* si toca varias prendas seguidas solo se pone la última */
  cambia(l,f){const ya=n()==="cruz"&&t>.3;cola=[["cruz",ya?.55:.95,f],[POSES[l]?l:"mira",2.3]];nuevo();if(ya)t=.4;sig=6},
  gesto(g,s){const p=cola.find(c=>c[3]);if(p&&p[3]){p[3]();p[3]=null}cola=[[g,s||1.9]];nuevo();sig=6},
  mueve(dt){t+=dt;tg+=dt;let c=cola[0];
   if(c&&c[3]&&t>=.4){const f=c[3];c[3]=null;f()}
   if(c&&t>=c[1]){cola.shift();nuevo();c=cola[0]}
   if(!c&&(sig-=dt)<0){sig=5+Math.random()*4;const L=["mira","saludo","torso","pies"].filter(x=>x!==ult);ult=L[Math.floor(Math.random()*L.length)];cola=[[ult,1.9]];nuevo()}
   const g=n(),o={dedos:1};POSES[g](o,g==="quieto"?tg:t);
   const k=1-Math.exp(-dt*(g==="cruz"?13:9));
   for(const h in H){const x=H[h],w=o[h];let mv=false;for(let i=0;i<3;i++){const d=(w?w[i]:0)-x.v[i];if(Math.abs(d)>.01||x.v[i]){x.v[i]+=d*k;mv=true}}
    if(mv||x.s){x.s=mv;q.setFromEuler(e.set(x.v[0]*G,x.v[1]*G,x.v[2]*G));x.b.quaternion.copy(x.pi).multiply(q).multiply(x.p).multiply(x.r)}}
   ded+=(o.dedos-ded)*k;for(const l of["L","R"])for(const d of DE)for(let i=1;i<4;i++){const x=H[l+"_"+d+i];if(x){q.setFromEuler(e.set(0,0,(l==="L"?-1:1)*ded*(i===1?16:22)*G));x.b.quaternion.copy(x.pi).multiply(q).multiply(x.p).multiply(x.r)}}
   alto+=((o.alto||0)-alto)*Math.min(1,dt*22);m.position.y=y0+alto}}};
})();
