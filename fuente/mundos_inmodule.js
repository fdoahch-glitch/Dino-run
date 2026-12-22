/* ===== CADA MUNDO CON SU PROPIA IDENTIDAD (22-dic, propuesta aprobada, etapa 2) — dentro del módulo del juego =====
   1) OBSTÁCULOS PROPIOS: cada mundo tiene sus 4 obstáculos con otra silueta y otro material (misma colisión que siempre):
        log (saltar) · boulder (cambiar de carril) · stump (cambiar de carril) · vine (agacharse por debajo, ahora en TODOS los mundos).
        0 Hornitos: columna de basalto caída · bomba volcánica con grietas de lava · hornito (chimenea) humeante · estalactitas de obsidiana.
        1 Atacama: costillar fósil · cardón · hongo de arenisca · arco natural de arenisca.
        2 Toqui: tronco de araucaria · piña gigante de araucaria · cícada jurásica · rama baja de araucaria.
        3 Loma Koken: tronco varado · cairn de cantos rodados · amonite gigante · cristales de agua colgantes.
        4 Cerro Guido: tronco petrificado · pila de lajas · monolito con líquenes · dintel de lajas con coirón.
      Se construyen con código (formas simples con color por vértice, una sola malla por obstáculo; lo que brilla va en otra malla sin luz).
      Los módulos de cada mundo 2.0 piden la piel con window.drObstSkin(tipo, medidas, marca).
   2) REGLA PROPIA: Hornitos suelo caliente (un carril brilla y quema) · Atacama viento (te empuja de carril: agáchate para resistir) ·
      Toqui seguidillas (saltar-agacharse-saltar) · Loma Koken géiseres con ritmo (olas de chorros) · Cerro Guido derrumbe en cadena.
      Solo en carreras de un jugador y fuera de la pelea con el jefe. La frecuencia sube con la dificultad. Siempre queda un carril libre. */
(()=>{const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}},POS=()=>window.drPos|0,R=Math.random;
 const X=()=>window.drFx2||{},S=()=>window.drSfx||{};
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 const J=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)};
 const PI=Math.PI;

 /* ---------- mini constructor: partes → una geometría con color por vértice (y otra sin luz para lo que brilla) ---------- */
 const _m=new T.Matrix4,_q=new T.Quaternion,_e=new T.Euler,_v=new T.Vector3,_s=new T.Vector3,_c=new T.Color;
 const nuevo=()=>({P:[],C:[],GP:[],GC:[]});
 function jit(g,a){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x+(J(x,y,z)-.5)*a,y+(J(y,z,x)-.5)*a,z+(J(z,x,y)-.5)*a)}return g}
 /* o: p posición, r giro (x,y,z), q cuaternión, s escala, j desorden, glow: brilla, t variación de tono por cara */
 function add(b,g0,hex,o){o=o||{};let g=g0.clone();if(o.j)jit(g,o.j);
  if(o.q)_q.copy(o.q);else _q.setFromEuler(_e.set(...(o.r||[0,0,0])));
  _m.compose(_v.set(...(o.p||[0,0,0])),_q,_s.set(...(o.s||[1,1,1])));g.applyMatrix4(_m);if(g.index)g=g.toNonIndexed();
  const a=g.attributes.position.array,P=o.glow?b.GP:b.P,C=o.glow?b.GC:b.C,tn=o.t==null?.16:o.t;_c.setHex(hex);
  for(let i=0;i<a.length;i+=9){const cx=(a[i]+a[i+3]+a[i+6])/3,cy=(a[i+1]+a[i+4]+a[i+7])/3,cz=(a[i+2]+a[i+5]+a[i+8])/3,f=o.glow?1:1+(J(cx*3.1,cy*5.7,cz*2.3)-.5)*2*tn;
   for(let k=0;k<9;k+=3){P.push(a[i+k],a[i+k+1],a[i+k+2]);C.push(Math.min(1,_c.r*f),Math.min(1,_c.g*f),Math.min(1,_c.b*f))}}}
 function geo(P,C,H){const g=new T.BufferGeometry,c=C.slice();if(H)for(let i=0;i<P.length;i+=3){const k=.64+.36*Math.min(1,Math.max(0,P[i+1]/H));c[i]*=k;c[i+1]*=k;c[i+2]*=k}
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("color",new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();return g}
 const matS=new T.MeshLambertMaterial({vertexColors:true}),matG=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const cil=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||8),caja=(x,y,z)=>new T.BoxGeometry(x,y,z),cono=(r,h,n)=>new T.ConeGeometry(r,h,n||6),ico=(r,d)=>new T.IcosahedronGeometry(r,d==null?1:d),toro=(R_,r,a)=>new T.TorusGeometry(R_,r,6,14,a||PI*2);
 const dirQ=(x,y,z)=>new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,y,z).normalize());

 /* ---------- diseños ---------- */
 const D=[{},{},{},{},{}],NEG=PI;
 /* 0 · HORNITOS: basalto negro con lava */
 D[0].log=b=>{for(const z of[-.5,.5])add(b,cil(.5,.5,3.5,6),z>0?0x3a373b:0x2e2b30,{p:[0,.5,z],r:[0,0,PI/2],j:.05});add(b,cil(.3,.3,.04,6),0xff7a1a,{p:[1.76,.5,.5],r:[0,0,PI/2],glow:true});add(b,cil(.3,.3,.04,6),0xffb02a,{p:[-1.76,.5,-.5],r:[0,0,PI/2],glow:true});add(b,caja(3,.05,.1),0xff8a2a,{p:[0,.93,0],glow:true})};
 D[0].boulder=b=>{add(b,ico(1,1),0x2b2527,{p:[0,.95,0],s:[1.15,.95,1.1],j:.14});for(let i=0;i<9;i++){const a=i*2.4,e=.2+.65*J(i,1,2),x=Math.cos(a)*Math.cos(e),y=Math.sin(e),z=Math.sin(a)*Math.cos(e);add(b,ico(.2,0),i%2?0xffb02a:0xff6a14,{p:[x*1.12,.95+y*.9,z*1.07],s:[1,.55,1],glow:true})}};
 D[0].stump=b=>{add(b,cil(.4,1.05,1.9,9),0x463f42,{p:[0,.95,0],j:.07});add(b,cil(.65,1.1,.5,9),0x34302f,{p:[0,.25,0],j:.08});add(b,cil(.36,.36,.07,9),0xff7a1a,{p:[0,1.9,0],glow:true});add(b,cil(.18,.18,.09,7),0xffd23a,{p:[0,1.92,0],glow:true});for(let i=0;i<3;i++){const a=i*2.1+.4;add(b,caja(.1,.8,.06),0xff6a14,{p:[Math.cos(a)*.55,1.45,Math.sin(a)*.55],r:[0,-a,.2],glow:true})}};
 D[0].vine=b=>{for(const x of[-1.5,1.5])add(b,cil(.36,.48,4.5,6),0x2f2b2f,{p:[x,2.25,0],j:.05});add(b,caja(3.5,.8,.9),0x2b272b,{p:[0,4.1,0],j:.06});for(let i=0;i<8;i++){const x=-1.3+i*.37,L=1.5+1.1*J(i,3,1),z=i%2?.14:-.14;add(b,cono(.2,L,5),0x3a343c,{p:[x,4-L/2,z],r:[PI,0,0],j:.03});add(b,cono(.075,.38,5),0xff7a1a,{p:[x,4-L+.14,z],r:[PI,0,0],glow:true})}};
 /* 1 · ATACAMA: arenisca, hueso y cactus */
 D[1].log=b=>{add(b,cil(.2,.2,3.3,7),0xe3d3b0,{p:[0,.26,0],r:[0,0,PI/2],j:.03});for(let i=0;i<7;i++){const x=-1.45+i*.48;add(b,ico(.27,0),0xd9c8a0,{p:[x,.34,0],s:[.9,.8,.9],j:.04})}
  for(let i=0;i<6;i++){const x=-1.25+i*.5;add(b,toro(.72,.1,PI),i%2?0xeadcbc:0xd6c49c,{p:[x,.05,0],r:[0,PI/2,0],s:[1,1.05,1.05]})}add(b,ico(.38,1),0xe9dcc0,{p:[1.65,.38,.1],s:[1,.85,.8],j:.06})};
 D[1].boulder=b=>{const g=0x5b9a45,g2=0x4a8238;add(b,cil(.44,.52,1.45,8),g,{p:[0,.72,0],j:.03});add(b,ico(.44,1),g,{p:[0,1.45,0],s:[1,.9,1]});for(const s of[-1,1]){add(b,cil(.26,.28,.9,7),g2,{p:[s*.62,.95,0],r:[0,0,s*PI/2]});add(b,cil(.24,.26,.75,7),g2,{p:[s*.98,1.3,0]});add(b,ico(.25,1),g2,{p:[s*.98,1.7,0]})}
  for(let i=0;i<10;i++){const a=i*.63;add(b,caja(.05,1.2,.05),0xf3e9b8,{p:[Math.cos(a)*.47,.8,Math.sin(a)*.47],t:.02})}};
 D[1].stump=b=>{add(b,cil(.6,.85,.9,9),0xc77a4a,{p:[0,.45,0],j:.05});add(b,cil(.55,.62,.35,9),0xd9a068,{p:[0,1.05,0],j:.05});add(b,cil(1.05,.62,.55,9),0xb8683c,{p:[0,1.5,0],j:.06});add(b,ico(.55,1),0xd69a64,{p:[0,1.78,0],s:[1,.5,1],j:.06})};
 D[1].vine=b=>{for(const s of[-1,1]){add(b,caja(.7,3.4,1.1),s>0?0xc7794a:0xd08a58,{p:[s*1.5,1.7,0],j:.06});add(b,ico(.55,1),0xbf6f40,{p:[s*1.5,3.45,0],s:[1.1,.7,1.1],j:.08})}
  add(b,caja(3.4,1.2,1.1),0xd9a068,{p:[0,2.65,0],j:.05});add(b,caja(3.5,.7,1.15),0xc7794a,{p:[0,3.4,0],j:.06});add(b,ico(1.1,1),0xcf8a58,{p:[0,3.55,0],s:[1.7,.55,.62],j:.08})};
 /* 2 · TOQUI: araucaria, piña y cícada */
 D[2].log=b=>{add(b,cil(.5,.5,3.5,9),0x5b4a3c,{p:[0,.5,0],r:[0,0,PI/2],j:.03});for(let i=0;i<8;i++)add(b,cil(.52,.52,.1,9),0x75604a,{p:[-1.5+i*.43,.5,0],r:[0,0,PI/2]});add(b,cil(.46,.46,.06,9),0xd2b58a,{p:[1.76,.5,0],r:[0,0,PI/2]});add(b,toro(.25,.04),0xa88858,{p:[1.8,.5,0],r:[0,PI/2,0]});
  for(let i=0;i<5;i++){const a=-.9+i*.45;add(b,cono(.07,.9,4),i%2?0x3f8a3a:0x4f9e44,{p:[-.5+Math.sin(a)*.1,1.25,.05],r:[0,0,a*.9],t:.1})}};
 D[2].boulder=b=>{add(b,ico(1,1),0x6a4a2c,{p:[0,.95,0],s:[.95,1.1,.95],j:.05});const N=46;for(let i=0;i<N;i++){const y=1-(i+.5)/N*2,r=Math.sqrt(1-y*y),a=i*2.39996,x=Math.cos(a)*r,z=Math.sin(a)*r;add(b,cono(.27,.5,4),i%3?0x8a7430:0x57401f,{p:[x*.98,.95+y*1.05,z*.98],q:dirQ(x,y,z),t:.12})}};
 D[2].stump=b=>{add(b,cil(.5,.66,1.25,9),0x5d4a35,{p:[0,.62,0],j:.04});for(let i=0;i<4;i++)add(b,cil(.52,.68,.1,9),0x77614a,{p:[0,.25+i*.28,0]});
  for(let i=0;i<9;i++){const a=i*.7,e=.5+.12*J(i,2,2);add(b,cono(.13,1.7,4),i%2?0x3f9a3a:0x2f7e2f,{p:[Math.cos(a)*.5,1.55,Math.sin(a)*.5],q:dirQ(Math.cos(a)*Math.sin(e*1.4),Math.cos(e*1.2),Math.sin(a)*Math.sin(e*1.4)),s:[1,1,.35],t:.1})}};
 D[2].vine=b=>{add(b,cil(.45,.62,4.6,8),0x5b4a3c,{p:[-1.55,2.3,0],j:.04});for(let i=0;i<6;i++)add(b,cil(.47,.64,.1,8),0x75604a,{p:[-1.55,.7+i*.7,0]});add(b,cil(.3,.4,3.6,7),0x5b4a3c,{p:[.1,4.15,0],r:[0,0,PI/2],j:.04});
  for(let i=0;i<6;i++){const x=-1+i*.42;for(let k=0;k<3;k++)add(b,cono(.34-k*.04,.95,6),k%2?0x3b7d3a:0x2f6a34,{p:[x+(k%2?.06:-.06),3.85-k*.8,(i%2?.1:-.1)],r:[PI,0,0],j:.03})}};
 /* 3 · LOMA KOKEN: agua, cantos rodados, amonite y cristal */
 D[3].log=b=>{add(b,cil(.44,.52,3.5,7),0xc2b9a6,{p:[0,.5,0],r:[0,0,PI/2],j:.09});add(b,cil(.14,.2,.8,5),0xa89f8d,{p:[.7,.98,.1],r:[.3,0,.4]});add(b,cil(.12,.18,.7,5),0xa89f8d,{p:[-.9,.95,-.1],r:[-.3,0,-.5]});
  for(let i=0;i<6;i++)add(b,caja(.08,.5,.04),i%2?0x4f8a5a:0x3d7a4c,{p:[-1.4+i*.55,.28,.5],r:[0,0,(J(i,1,1)-.5)*.5],t:.05});add(b,ico(.3,0),0xeaf6f6,{p:[1.2,.4,.45],s:[1.3,.6,1],glow:false,t:.04})};
 D[3].boulder=b=>{add(b,ico(1,1),0x7d8f98,{p:[0,.52,0],s:[1.15,.52,1],j:.07});add(b,ico(.75,1),0x6c818d,{p:[.08,1.1,0],s:[1,.62,.95],j:.07});add(b,ico(.45,1),0x8da3ad,{p:[-.05,1.52,0],s:[1,.75,.95],j:.05});add(b,ico(.3,0),0x5aa08a,{p:[.2,1.38,.35],s:[1.2,.5,1],t:.08});add(b,ico(.35,0),0x5aa08a,{p:[-.4,.92,.5],s:[1.2,.45,1],t:.08})};
 D[3].stump=b=>{add(b,cil(1,1,.7,18),0xd8c7a0,{p:[0,1.02,0],r:[PI/2,0,0]});for(let i=0;i<5;i++){const r=.22+i*.17;for(const z of[-.35,.35])add(b,toro(r,.075),i%2?0xc4ac7e:0xe8d9b4,{p:[0,1.02,z]})}add(b,ico(.2,1),0xbfa575,{p:[0,1.02,.4]});add(b,ico(.2,1),0xbfa575,{p:[0,1.02,-.4]});add(b,ico(.7,1),0x6f8791,{p:[0,.1,0],s:[1.5,.3,.9],j:.06})};
 D[3].vine=b=>{for(const x of[-1.5,1.5])add(b,cil(.4,.55,4.5,6),0x6f8791,{p:[x,2.25,0],j:.07});add(b,caja(3.5,.8,.9),0x7d95a0,{p:[0,4.1,0],j:.07});for(let i=0;i<8;i++){const x=-1.3+i*.37,L=1.5+1.1*J(i,5,2),z=i%2?.14:-.14;add(b,cono(.2,L,6),i%2?0x7fe0f0:0x4fc4de,{p:[x,4-L/2,z],r:[PI,0,0],j:.03});add(b,ico(.09,0),0xbff6ff,{p:[x,4-L-.1,z],glow:true})}};
 /* 4 · CERRO GUIDO: lajas, madera petrificada y monolito */
 D[4].log=b=>{const C=[0xb58a5a,0x8f6b4a,0xc9a36c,0x9a7a52];for(let i=0;i<7;i++)add(b,cil(.5,.5,.52,10),C[i%4],{p:[-1.5+i*.5,.5,0],r:[0,0,PI/2],j:.03});add(b,cono(.5,.5,7),0xa07a50,{p:[1.78,.5,0],r:[0,0,-PI/2],j:.1});add(b,cil(.26,.26,.05,8),0xe9d8b4,{p:[-1.78,.5,0],r:[0,0,PI/2]})};
 D[4].boulder=b=>{const C=[0x9a8f7e,0xb59a72,0x8a8174,0xa8946c,0x7f776a],W=[2.3,2,1.65,1.3,.9],H=[.48,.38,.36,.3,.26];let y=0;for(let i=0;i<5;i++){add(b,caja(W[i],H[i],1.5-i*.1),C[i],{p:[(i%2?.1:-.08),y+H[i]/2,(i%2?.05:-.05)],r:[0,(J(i,4,4)-.5)*.35,0],j:.05});y+=H[i]-.02}};
 D[4].stump=b=>{add(b,cil(.62,.95,1.9,5),0x8b8a86,{p:[0,.95,0],j:.07});add(b,cil(.52,.66,.35,5),0x76746f,{p:[0,2,0],j:.06});for(let i=0;i<6;i++){const a=i*1.1;add(b,ico(.2,0),i%2?0xd98a2e:0xe3b24a,{p:[Math.cos(a)*.7,.6+J(i,6,6)*1.1,Math.sin(a)*.7],s:[1,.35,1],t:.05})}for(let i=0;i<7;i++){const a=i*.9;add(b,cono(.07,.55,4),0xc9a640,{p:[Math.cos(a)*1.0,.25,Math.sin(a)*1.0],r:[.1,0,.12],t:.1})}};
 D[4].vine=b=>{for(const x of[-1.5,1.5])for(let i=0;i<5;i++)add(b,caja(1-i*.04,.9,1.1),i%2?0x8a8174:0x9a8f7e,{p:[x+(i%2?.05:-.05),.45+i*.9,0],j:.04});add(b,caja(3.6,.7,1.1),0x8f877a,{p:[0,4.15,0],j:.05});add(b,caja(3.1,.35,1),0xb59a72,{p:[0,3.7,0],j:.04});
  for(let i=0;i<10;i++){const x=-1.35+i*.3,L=1.4+1.2*J(i,7,3),z=(i%3-1)*.15;add(b,cono(.12,L,4),i%2?0xd2b050:0xb8933a,{p:[x,3.9-L/2,z],r:[PI,(i%3)*.4,0],t:.1})}};

 /* una piel por tipo y mundo, guardada para no repetirla */
 const CA={};const hechas=[];
 const piel=(pos,k)=>{const id=pos+k;if(CA[id])return CA[id];const b=nuevo();D[pos][k](b);const H={log:1.2,boulder:2.1,stump:2.1,vine:4.6}[k];
  const g=new T.Group,s=new T.Mesh(geo(b.P,b.C,H),matS);s.castShadow=true;g.add(s);if(b.GP.length){const l=new T.Mesh(geo(b.GP,b.GC,0),matG);g.add(l)}return CA[id]={geo:g}};
 /* piel de un obstáculo: grupo con una malla por mundo (se crea al usarse) */
 function crea(k,Z,tag){const g=new T.Group;g.userData[tag||"m6"]=1;g.userData.drSkin=k;g.userData.vars={};const B=window.DR_OBJ_BOOST||1;g.scale.setScalar(k==="vine"?1:B);hechas.push(g);muestra(g,POS());return g}
 function muestra(g,pos){const k=g.userData.drSkin,v=g.userData.vars;for(const q in v)v[q].visible=false;let n=v[pos];if(!n){const base=piel(pos,k).geo;n=new T.Group;for(const m of base.children){const c=new T.Mesh(m.geometry,m.material);c.castShadow=m.castShadow;n.add(c)}for(const q of["m2","m3","m4","m5","m6"])n.userData[q]=1;g.add(n);v[pos]=n}n.visible=true;g.userData.pos=pos}
 window.drObstSkin=function(k,Z,tag){if(!D[0][k])return null;try{return crea(k,Z,tag)}catch(e){console.warn("mundos piel",e);return null}};
 /* la enredadera de todos los mundos se cambia por la del mundo (hay que agacharse) */
 function pielVine(o){if(o.vsk)return;o.vsk=1;for(const c of[...o.m.children])c.visible=false;const g=crea("vine",null,"m6");o.m.add(g)}
 /* si cambia el mundo, cada piel muestra la suya */
 let posV=-1;function refresca(){const p=POS();if(p===posV)return;posV=p;for(const g of hechas)if(g.userData.pos!==p)muestra(g,p)}
 const _go=window.drGo;window.drGo=function(p){const r=_go.apply(this,arguments);try{refresca()}catch(e){}return r};

 /* ---------- reglas de cada mundo ---------- */
 const dif=()=>{try{return window.drDifNow()}catch(e){return"easy"}},DF={easy:1,medium:.8,hard:.65,extreme:.52};
 const jefe=()=>{try{return window.drBossOn&&window.drBossOn()}catch(e){return false}};
 /* hay una regla por cada mundo; fuera de la pelea con el jefe */
 const PROB=[0,0,.2,.2,.2];/* probabilidad por fila de la regla que va por filas: Toqui, Loma Koken y Cerro Guido */
 const _sr=spawnRow;
 /* cur = metros hasta la próxima fila: cada patrón largo la atrasa para que no se le monte otra fila y tape los 3 carriles */
 const fRegla=z=>{const p=POS(),f=Math.floor(R()*3);
  if(p===2){/* Toqui: seguidilla en un carril: salta, agáchate, salta */
   const ks=R()<.5?["log","vine","log"]:["vine","log","vine"];ks.forEach((k,i)=>put(k,f,z+i*Math.max(9,speed*.62)));cur+=2*Math.max(9,speed*.62);for(let i=0;i<4;i++)put("coin",f,z+3+i*1.3,2.6);return true}
  if(p===3){/* Loma Koken: olas de géiseres, cada carril un compás distinto; siempre hay uno apagado */
   const ph=R()<.5?[0,.66,1.32]:[1.32,.66,0];for(let l=0;l<3;l++){const o=put2("hgeis",l,z,0);if(o){o.ph=ph[l];o.done=0;o.alt=0}}for(let i=0;i<4;i++)put("coin",f,z-3+i*1.9,.8);try{if(!window._drGeiTut){window._drGeiTut=1;toast("💦 ¡Géiseres con ritmo! Siempre hay un carril apagado",3)}}catch(e){}return true}
  if(p===4){/* Cerro Guido: derrumbe en cadena, tres filas de piedras con un camino libre que se mueve de a un carril */
   let libre=f;for(let i=0;i<3;i++){for(let l=0;l<3;l++){if(l===libre)continue;const o=put2("hroca",l,z+i*Math.max(11,speed*.78),0);if(o){o.done=0;o.ph=R()*2}}libre=Math.max(0,Math.min(2,libre+(R()<.5?-1:1)))}cur+=2*Math.max(11,speed*.78);
   try{if(!window._drDerTut){window._drDerTut=1;toast("🪨 ¡Derrumbe en cadena! Mira las sombras y sigue el camino libre",3)}}catch(e){}return true}
  return false};
 spawnRow=function(z){if(solo()&&dist>160&&!jefe()&&POS()>=2&&R()<PROB[POS()]*(1.5-DF[dif()||"easy"]*.5)){try{if(fRegla(z))return}catch(e){}}return _sr(z)};

 /* Hornitos: suelo caliente · Atacama: viento. Se calculan en cada cuadro, pegados al corredor */
 const tapado=l=>{const lejos=Math.max(16,speed*.9);for(const o of all)if(o.on&&(o.y1>0||(o.k&&o.k[0]==="h"))&&o.z>-2&&o.z<lejos&&Math.abs(o.baseX-LANES[l])<.4)return true;return false};/* ¿hay algo que golpee en ese carril dentro del próximo segundo? */
 const reg={pisa:0,t:0,cd:12,fase:0,l:1,tipo:0,ph:0,gol:0,sig:0,tut:{}};
 const franja=new T.Mesh(new T.PlaneGeometry(2.3,60).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));franja.visible=false;franja.renderOrder=2;sc.add(franja);
 const viento=document.createElement("div");viento.id="drViento";viento.style.cssText="position:fixed;inset:0;z-index:54;pointer-events:none;opacity:0;transition:opacity .5s;background:repeating-linear-gradient(8deg,rgba(255,240,200,0) 0 38px,rgba(255,236,190,.42) 40px 43px,rgba(255,240,200,0) 44px 90px);mix-blend-mode:screen";document.body.appendChild(viento);
 const _fa=window.drFrameTick;
 const reinicia=()=>{reg.t=0;reg.cd=14+R()*6;reg.fase=0;franja.visible=false;viento.style.opacity=0;reg.gol=0};
 window.drFrameTick=function(dt){_fa&&_fa(dt);try{refresca();
  if(state!=="play"||paused||!solo()||jefe()||dist<150){franja.visible=false;viento.style.opacity=0;if(reg.fase&&state!=="play")reinicia();return}
  const p=POS(),real=dt/(window.drTS||1),F=DF[dif()||"easy"]||1;if(p>1){franja.visible=false;viento.style.opacity=0;return}
  reg.t+=real;
  if(p===0){/* HORNITOS: un carril se pone al rojo; se salta o se cambia de carril */
   if(reg.fase===0&&reg.t>=reg.cd){reg.fase=1;reg.t=0;reg.l=Math.floor(R()*3);reg.gol=0;const S_=S();S_.golpe&&S_.golpe(70,45,.8,.14,"sine");S_.aire&&S_.aire(300,120,1.2,.05,.8);if(!reg.tut.h){reg.tut.h=1;toast("🔥 ¡Suelo caliente! El carril rojo quema: salta o cámbiate",3)}}
   else if(reg.fase===1&&reg.t>=1.3*(.6+.4*F)){reg.fase=2;reg.t=0;const S_=S();S_.aire&&S_.aire(1800,500,.5,.09,1.4);vib(25)}
   else if(reg.fase===2&&reg.t>=2.4){reg.fase=0;reg.t=0;reg.cd=(12+R()*5)*F}
   const on=reg.fase>0;franja.visible=on;if(on){const x=LANES[reg.l]+drCurveAt(25,speed),warn=reg.fase===1;franja.position.set(x,.2,24);franja.material.opacity=warn?.28+.16*Math.sin(clock*18):.72+.18*Math.sin(clock*30);franja.material.color.setHex(warn?0xff3a1a:0xff8a2a);
    if(!warn){const F2=X();if(F2.chispa&&R()<dt*40)F2.chispa(x+(R()-.5)*1.8,.2,R()*6-1,0,2.5+R()*2,-1,R()<.5?"#ff8a2a":"#ffd04a",.5);
     if(lane===reg.l&&py<.12)reg.pisa+=real;else reg.pisa=0;
     if(!reg.gol&&reg.pisa>.35&&inv<=0&&[lane-1,lane+1].some(l=>l>=0&&l<=2&&!tapado(l))){reg.gol=1;try{toast("🔥 ¡Quema! Salta o cambia de carril",1.8)}catch(e){}hurt(null)}}}}
  else{/* ATACAMA: viento de costado; agacharse resiste */franja.visible=false;
   if(reg.fase===0&&reg.t>=reg.cd){reg.fase=1;reg.t=0;reg.l=R()<.5?-1:1;reg.gol=0;const S_=S();S_.aire&&S_.aire(500,1400,1.4,.09,.7);if(!reg.tut.w){reg.tut.w=1;toast("🌬️ ¡Viento! Agáchate para resistir o te empuja de carril",3.2)}}
   else if(reg.fase===1&&reg.t>=1.4){reg.fase=2;reg.t=0;reg.sig=0}
   else if(reg.fase===2){reg.sig-=real;if(reg.sig<=0){reg.sig=.9;if(duckT>0){const S_=S();S_.nota&&S_.nota(330,.12,.05,"triangle");try{window.drPop&&window.drPop("¡Resistes!","#ffe9a0")}catch(e){}}
     else{const nl=lane+reg.l;const libre=nl>=0&&nl<=2&&!tapado(nl);
      if(libre){lane=nl;const S_=S();S_.aire&&S_.aire(900,400,.25,.09,1);vib(20);const F2=X();if(F2.estalla)F2.estalla(px,1,.2,"#ecc98a",14,4)}}}
     if(reg.t>=3){reg.fase=0;reg.t=0;reg.cd=(11+R()*5)*F}}
   viento.style.opacity=reg.fase===1?.55:reg.fase===2?.9:0;if(reg.fase){viento.style.transform="scaleX("+reg.l+")";viento.style.backgroundPositionX=(clock*-900*reg.l)%90+"px"}}
 }catch(e){if(!window._drMunErr){window._drMunErr=1;console.warn("mundos",e)}}};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();reinicia();posV=-1;refresca()};
 /* la enredadera de cada mundo: se prepara al empezar */
 const _fx=window.drFxCam;window.drFxCam=function(dt){_fx&&_fx(dt);if(pools.vine&&!pools.vine._ok){pools.vine._ok=1;try{for(const o of pools.vine)pielVine(o)}catch(e){console.warn("vine",e)}}};
 window.drMundos={reg,fRegla,refresca,piel:(p,k)=>piel(p,k)};
})();
