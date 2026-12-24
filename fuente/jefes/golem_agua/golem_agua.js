/* ===== JEFE DE LOMA KOKEN · "Golem de Agua" (gigante de marea del estuario, tiene prisionero a Gonkoken) =====
   Modelo: frost-giant-light.glb que subió el usuario (400 mil triángulos, sin huesos). En Blender se volvió de agua: textura
   azul mar/espuma, mazo de agua translúcido con un amonite adentro, amonites y conchas incrustados (fauna real de la Formación
   Dorotea), gotas y un remolino en el mazo. Aligerado a ~58 mil triángulos, 20 huesos y 7 animaciones (fuente/jefes/golem_agua/blender/).
   Clips: Quieto, Avanzar, Golpear (golpe al suelo a 0,7 s), Lanzar (suelta a 0,5 s), Golpe, Furia, Caer.
   Pelea (solo Alan, siempre queda un carril libre):
     1) 3 RONDAS: en cada una sale del estuario un GOLEM DE AGUA PEQUEÑO (mismo modelo, ~25 mil triángulos, más claro, ojos
        grandes y cabeza grande: golem_agua_mini.glb). Lanza rocas de agua chicas que revientan en un chorro.
     2) Luego sale el Golem grande: golpea el suelo con el mazo y manda una OLA por un carril (no se salta: cambia de carril),
        lanza ROCAS DE AGUA que caen con aviso y revientan en un CHORRO, y AMONITES que ruedan por el carril (esos sí se saltan).
     3) En la pista salen ARPONES DE HUESO TALLADO: al recogerlos Alan los lanza solo. Si tienes la pieza "Hueso de Dinosaurio
        Tallado" (z9, piezas especiales) cada arpón hace el doble de daño. A media vida se enfurece: más rápido y dos olas.
     4) Sin vida se desarma en agua y vuelve al estuario: premio del jefe y Gonkoken queda libre.
   Pruebas: drGolemAgua.prueba(), drGolemAgua.saltarRondas(), drGolemAgua.estado(), drGolemAgua.golpe(n), drGolemAgua.ola(l),
   drGolemAgua.roca(l), drGolemAgua.amonite(l), drGolemAgua.ver(clip). */
(function(){
const MUNDO=4; /* índice WIN de Loma Koken / Magallanes en el juego (si se reordenan los mundos, cambiar aquí) */
const CFG={easy:{hp:10,gap:2.9,arp:1.9,mhp:3,mgap:3.2},medium:{hp:14,gap:2.5,arp:2.1,mhp:4,mgap:2.8},hard:{hp:18,gap:2.1,arp:2.3,mhp:5,mgap:2.4},extreme:{hp:24,gap:1.7,arp:2.5,mhp:6,mgap:2}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const tieneHueso=()=>{try{const s=window.drSV;return!!(s&&s.shopOwn&&s.shopOwn.indexOf("z9")>=0)}catch(e){return false}};
const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4]/* el MISMO arreglo del juego: en el teléfono los carriles se ensanchan (≈3,56) */,ZC=30,ZM=22,EST_X=19; /* distancia del grande / de los pequeños; x del estuario (drM6 rcx ≈ 20,5) */
const C={on:false,mundo:MUNDO};window.drGolemAgua=C;
let M=null,U=null,pend=false,state="off",stT=0,t=0,hp=0,max=0,cfg=CFG.easy,ronda=0,atkT=0,arT=0,gT=0,hit=0,enojo=false,f3=false,last=0,raf=0,d0=null,nAtk=0,gap=16;
let rocas=[],chorros=[],olas=[],amos=[],warns=[],shots=[],fx=[],bar=null,fillEl=null,brillo=1;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer};
function parse(id){const GL=window.GLTFLoaderLocal,bin=b64(id);if(!GL||!bin)return Promise.reject("sin "+id);return new Promise((r,j)=>{try{new GL().parse(bin,"",r,j)}catch(e){j(e)}})}
function grad(stops,size){const cv=document.createElement("canvas");cv.width=cv.height=size||64;const c=cv.getContext("2d"),h=cv.width/2,g=c.createRadialGradient(h,h,0,h,h,h);for(const[p,col]of stops)g.addColorStop(p,col);c.fillStyle=g;c.fillRect(0,0,cv.width,cv.width);return cv}
/* ---------- modelo, animaciones y piezas ---------- */
function actor(T,gl,h,mini){
  const m=gl.scene,mats=[],agua=[];m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;const mt=o.material;if(mt){mt.side=T.DoubleSide;mats.push(mt);if(!/Concha/.test(mt.name)&&mt.vertexColors){mt.vertexColors=false;mt.needsUpdate=true} /* el color por vértice es solo de las conchas */
    
    if(/Agua/.test(mt.name)){mt.transparent=true;mt.depthWrite=false;agua.push(mt);o.renderOrder=2}}}});m.updateMatrixWorld(true);
  const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  const g=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);g.add(piv);g.visible=false;
  piv.scale.setScalar(h/Math.max(sz.y,.01));piv.rotation.y=Math.PI; /* mira hacia Alan */
  const mix=new T.AnimationMixer(m),A={};for(const c of gl.animations)A[c.name]=mix.clipAction(c);
  for(const k of["Golpear","Lanzar","Golpe","Furia","Caer"])if(A[k]){A[k].setLoop(T.LoopOnce,1);A[k].clampWhenFinished=k==="Caer"}
  let cabeza=null,punta=null;m.traverse(o=>{if(!o.isBone)return;if(o.name==="cabeza")cabeza=o;if(o.name==="mazo"){punta=new T.Object3D;punta.position.set(0,.97,0);o.add(punta)}});
  return{g,piv,mix,A,cabeza,punta,mats,agua,h,mini,cur:null,base:mats.map(x=>x.emissiveIntensity||1)}}
/* amonite (concha en espiral con costillas), el mismo dibujo que en Blender */
function amoniteGeo(T,R){const nu=40,nv=7,b=.18,vu=2.3,pos=[],col=[],idx=[];const th0=-vu*2*Math.PI;
 for(let i=0;i<=nu;i++){const th=th0*(1-i/nu),Rs=R*Math.exp(b*th),rt=Rs*.42,rib=1+.1*Math.max(0,Math.sin(i*1.6)),cx=Math.cos(th),cz=Math.sin(th);
  for(let j=0;j<nv;j++){const ph=2*Math.PI*j/nv,r=rt*rib;pos.push(cx*Rs*.78+cx*Math.cos(ph)*r,Math.sin(ph)*r*.85,cz*Rs*.78+cz*Math.cos(ph)*r);
   const k=(i%2?.78:1)*(.75+.25*i/nu);if(i%7===0)col.push(.45,.3,.2);else col.push(.86*k,.72*k,.52*k)}}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*nv+j,b2=i*nv+(j+1)%nv,c=a+nv,d=b2+nv;idx.push(a,b2,d,a,d,c)}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.rotateX(Math.PI/2);g.rotateZ(Math.PI/2);return g}
/* ola: rompiente con volumen (perfil cerrado extruido a lo ancho del carril); colores por altura: azul abajo, espuma en la cresta */
function olaGeo(T){const P=[[-2.2,0],[-1.5,.45],[-.85,1.15],[-.3,1.85],[.25,2.35],[.8,2.55],[1.3,2.35],[1.5,1.95],[1.3,1.75],[1.05,1.85],[.75,1.7],[.5,1.3],[.42,.8],[.55,.3],[.9,0]],sh=new T.Shape;
 P.forEach(([u,v],i)=>i?sh.lineTo(u,v):sh.moveTo(u,v));
 const g=new T.ExtrudeGeometry(sh,{depth:2.2,bevelEnabled:false,steps:10,curveSegments:4});g.translate(0,0,-1.1);g.rotateY(Math.PI/2);
 const p=g.attributes.position,col=[];for(let i=0;i<p.count;i++){const x=p.getX(i),e=Math.abs(x)/1.1,y0=p.getY(i),y=y0*(1-.45*e*e);
  p.setY(i,y);p.setZ(i,p.getZ(i)+.28*Math.sin(x*2.6+y0*.8)-.3*e*e*y0/2.5);
  const f=Math.max(0,Math.min(1,(y-1.35)/.75)),w=.5+.5*Math.sin(x*3.1+y*2);col.push(.04+.9*f+.05*w,.3+.66*f+.06*w,.7+.3*f)}
 g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}
/* arpón de hueso tallado: asta color hueso, punta con púas y anillo de cuerda */
function arponGeo(T){const parts=[],add=(g,x,y,z,rx,rz)=>{if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);parts.push(g)};
 add(new T.CylinderGeometry(.06,.075,1.25,8),0,0,0);add(new T.SphereGeometry(.11,8,6),0,-.66,0);
 add(new T.ConeGeometry(.12,.38,8),0,.8,0);add(new T.ConeGeometry(.05,.22,5),.09,.56,0,0,-.6);add(new T.ConeGeometry(.05,.22,5),-.09,.56,0,0,.6);
 add(new T.TorusGeometry(.085,.025,5,10),0,.2,0,Math.PI/2);add(new T.TorusGeometry(.085,.025,5,10),0,.3,0,Math.PI/2);
 let n=0;for(const p of parts)n+=p.index?p.index.count:p.attributes.position.count;
 const pos=[],nor=[],col=[],idx=[];let off=0;parts.forEach((p,pi)=>{const P=p.attributes.position,N=p.attributes.normal,c=pi>=5?[.45,.3,.18]:pi>=2?[.96,.92,.8]:[.92,.86,.72];
  for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(N.getX(i),N.getY(i),N.getZ(i));col.push(...c)}
  if(p.index)for(let i=0;i<p.index.count;i++)idx.push(p.index.getX(i)+off);else for(let i=0;i<P.count;i++)idx.push(i+off);off+=P.count});
 const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(nor,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g}
function load(T){if(M)return Promise.resolve(M);if(load.p)return load.p;
 /* 23-dic: los 3 mini jefes son el mismo golem, más verdoso y a media altura; golem_agua_mini.glb queda solo para los atacantes que corren */
 return load.p=parse("drGolemAguaGLB").then(gl=>{const gm={scene:window.drCopiaJefe(gl.scene,[.62,1,.72]),animations:gl.animations};
  const big=actor(T,gl,14.6,false),mini=actor(T,gm,7,true);
  const tx=c=>{const x=new T.CanvasTexture(c);if(T.SRGBColorSpace)x.colorSpace=T.SRGBColorSpace;return x};
  const glowT=tx(grad([[0,"rgba(235,252,255,1)"],[.35,"rgba(110,210,255,.75)"],[1,"rgba(30,120,255,0)"]]));
  const espT=tx(grad([[0,"rgba(255,255,255,.95)"],[.5,"rgba(225,245,255,.5)"],[1,"rgba(210,235,250,0)"]]));
  const gotT=tx(grad([[0,"rgba(235,250,255,1)"],[.4,"rgba(90,190,255,.8)"],[1,"rgba(40,120,255,0)"]]));
  const aguaM=new T.MeshStandardMaterial({color:0x3aa0e8,emissive:0x1a6fd0,emissiveIntensity:.45,roughness:.08,metalness:.1,transparent:true,opacity:.72,depthWrite:false});
  const rocaG=new T.IcosahedronGeometry(.9,2);{const p=rocaG.attributes.position;for(let i=0;i<p.count;i++){const k=.9+.12*Math.sin(p.getX(i)*5+p.getY(i)*3);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}rocaG.computeVertexNormals()}
  const amoG=amoniteGeo(T,.75),amoM=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.05});
  const chG=new T.CylinderGeometry(.28,.78,1,16,8,true).translate(0,.5,0);{const p=chG.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.16*Math.sin(a*5+y*9)+.1*Math.sin(a*3-y*14);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}chG.computeVertexNormals()}const chM=new T.MeshStandardMaterial({color:0x6cc8ff,emissive:0x2a8cff,emissiveIntensity:.5,roughness:.05,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});
  const olG=olaGeo(T),olM=new T.MeshStandardMaterial({vertexColors:true,emissive:0x0a3f8a,emissiveIntensity:.4,roughness:.1,metalness:.05,transparent:true,opacity:.9});
  const wG=new T.RingGeometry(1.05,1.4,32).rotateX(-Math.PI/2),wM=()=>new T.MeshBasicMaterial({color:0x20a8ff,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide});
  const arG=arponGeo(T),arM=new T.MeshStandardMaterial({vertexColors:true,roughness:.55}),arMO=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,emissive:0xffb020,emissiveIntensity:.55});
  M={big,mini,aguaM,rocaG,amoG,amoM,chG,chM,olG,olM,wG,wM,arG,arM,arMO,glowT,espT,gotT};return M})}
function play(n,fade){if(!U||!U.A[n])return;const a=U.A[n];if(U.cur===a&&(n==="Quieto"||n==="Avanzar"))return;a.reset().setEffectiveWeight(1).play();if(U.cur&&U.cur!==a)U.cur.crossFadeTo(a,fade||.2,false);U.cur=a}
function idle(){if(!U)return;const a=U.A.Quieto;a.reset().play();if(U.cur&&U.cur!==a)U.cur.crossFadeTo(a,.3,false);U.cur=a}
function setBrillo(k,X){X=X||U;if(!X)return;X.mats.forEach((mt,i)=>{mt.emissiveIntensity=X.base[i]*k})}
function quieto(X){X.g.visible=false;X.mix.stopAllAction();X.cur=null;setBrillo(1,X);X.piv.scale.y=X.piv.scale.x;X.g.position.y=0}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drGABar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(72vw,300px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#e6f7ff;text-shadow:0 1px 2px #000;text-align:center;display:none}#drGABar .bk{height:18px;border:2px solid #0a3050;border-radius:10px;background:#04162acc;overflow:hidden;margin-top:2px;box-shadow:0 0 10px #2aa8ff88}#drGABar .bf{height:100%;background:linear-gradient(90deg,#c8f4ff,#3aaeff 55%,#0b4fc4);transition:width .25s}#drGABar.rd .bf{background:linear-gradient(90deg,#9af0ff,#36c6e8)}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drGABar";bar.innerHTML='<div class="tt"></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf")}
const setBar=(txt,k)=>{if(!bar)return;if(txt!=null)bar.querySelector(".tt").innerHTML=txt;if(fillEl)fillEl.style.width=Math.max(0,Math.min(1,k))*100+"%"};
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
/* ---------- carriles: siempre uno libre ---------- */
function ocupados(z,win){const s=new Set;for(const a of[olas,chorros,amos])for(const c of a)if(c.on&&Math.abs(c.z-z)<win)s.add(c.l);for(const r of rocas)if(r.on&&Math.abs(r.tz-z)<win)s.add(r.l);return s}
function carril(z,pref){const oc=ocupados(z,8),A=window.drBossAPI,me=A?A.lane():1;let c=[0,1,2].filter(l=>{const s=new Set(oc);s.add(l);return s.size<3});if(!c.length)return -1;
 if(pref&&c.includes(me)&&Math.random()<.6)return me;return c[Math.floor(Math.random()*c.length)]}
function pool(arr,mk,maxN){let x=arr.find(o=>!o.on);if(!x){if(arr.length>=maxN)return null;x=mk();arr.push(x)}return x}
/* ---------- ataques ---------- */
function roca(G,from,l,tz,T,sz){const r=pool(rocas,()=>{const g=new G.T.Group,m=new G.T.Mesh(M.rocaG,M.aguaM),s=new G.T.Sprite(new G.T.SpriteMaterial({map:M.glowT,transparent:true,blending:G.T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(2.8);m.frustumCulled=s.frustumCulled=false;g.add(m,s);g.visible=false;G.sc.add(g);return{m:g,in:m,on:false}},10);if(!r)return;
 r.on=true;r.l=l;r.tz=tz;r.k=0;r.T=T;r.x0=from.x;r.y0=from.y;r.z0=from.z;r.sz=sz||1;r.m.scale.setScalar(r.sz);r.m.visible=true;r.m.position.copy(from);
 const w=pool(warns,()=>{const m=new G.T.Mesh(M.wG,M.wM());m.frustumCulled=false;G.sc.add(m);return{m,on:false}},12);if(w){w.on=true;w.m.visible=true;r.w=w}}
function chorro(G,l,z,sz){const c=pool(chorros,()=>{const m=new G.T.Group,col=new G.T.Mesh(M.chG,M.chM),cr=new G.T.Sprite(new G.T.SpriteMaterial({map:M.espT,transparent:true,depthWrite:false})),bs=new G.T.Sprite(new G.T.SpriteMaterial({map:M.espT,transparent:true,depthWrite:false,opacity:.85}));
  col.frustumCulled=cr.frustumCulled=bs.frustumCulled=false;col.renderOrder=2;bs.scale.set(3.2,1.3,1);bs.position.y=.35;m.add(col,cr,bs);G.sc.add(m);return{m,col,cr,on:false}},12);if(!c)return;
 c.on=true;c.l=l;c.z=z;c.t=0;c.sz=sz||1;c.hit=false;c.m.visible=true;c.m.position.set(LANES[l],0,z);c.m.scale.setScalar(c.sz);c.col.scale.set(1,.01,1);gotas(G,{x:LANES[l],y:.6,z},"gota",8);gotas(G,{x:LANES[l],y:.6,z},"espuma",4)}
function ola(G,l,z,v){const o=pool(olas,()=>{const m=new G.T.Mesh(M.olG,M.olM);m.frustumCulled=false;m.renderOrder=2;G.sc.add(m);return{m,on:false}},6);if(!o)return;
 o.on=true;o.l=l;o.z=z;o.v=v||8;o.t=0;o.hit=false;o.m.visible=true;o.m.position.set(LANES[l],0,z);o.m.scale.set(1,.2,1)}
function amonite(G,from,l,tz){const a=pool(amos,()=>{const m=new G.T.Mesh(M.amoG,M.amoM);m.frustumCulled=false;G.sc.add(m);return{m,on:false}},6);if(!a)return;
 a.on=true;a.l=l;a.z=from.z;a.tz=tz;a.k=0;a.x0=from.x;a.y0=from.y;a.z0=from.z;a.rod=false;a.hit=false;a.m.visible=true;a.m.position.copy(from)}
function gotas(G,pos,tipo,n){for(let i=0;i<n;i++){const f=pool(fx,()=>{const s=new G.T.Sprite(new G.T.SpriteMaterial({map:M.espT,transparent:true,depthWrite:false}));s.frustumCulled=false;G.sc.add(s);return{s,on:false}},70);if(!f)return;
 const mt=f.s.material;mt.map=tipo==="espuma"?M.espT:M.gotT;mt.blending=tipo==="espuma"?G.T.NormalBlending:G.T.AdditiveBlending;mt.needsUpdate=true;
 f.on=true;f.tipo=tipo;f.t=0;f.life=tipo==="espuma"?1:.6;f.s.visible=true;f.s.position.set(pos.x+(Math.random()-.5)*1.2,pos.y+(Math.random()-.5)*1,pos.z+(Math.random()-.5)*.8);
 f.v={x:(Math.random()-.5)*(tipo==="gota"?8:2),y:tipo==="espuma"?1.6+Math.random():3+Math.random()*6,z:(Math.random()-.5)*3};f.s0=tipo==="espuma"?1.3+Math.random():.45+Math.random()*.4;f.s.scale.setScalar(f.s0);mt.opacity=tipo==="espuma"?.8:1}}
/* ---------- arpones de hueso en la pista ---------- */
function arponar(o,oro){if(!o||!M)return;const m=o.m,u=m.userData;if(u.gaArp)return;u.gaArp=true;
 if(m.isMesh){u.gaG=m.geometry;u.gaM=m.material;u.gaR=m.rotation.z;m.geometry=M.arG;m.material=oro?M.arMO:M.arM;m.rotation.z=.5}
 else{u.gaVis=m.children.map(c=>c.visible);for(const c of m.children)c.visible=false;const e=new (window.drGet().T.Mesh)(M.arG,oro?M.arMO:M.arM);e.name="gaArpon";e.rotation.z=.5;if(oro)e.scale.setScalar(1.3);m.add(e)}}
function desarponar(){try{const G=window.drGet();for(const k of["bone","gbone"])for(const o of(G.pools[k]||[])){const m=o.m,u=m.userData;if(!u.gaArp)continue;u.gaArp=false;
 if(u.gaG){m.geometry=u.gaG;m.material=u.gaM;m.rotation.z=u.gaR||0;u.gaG=u.gaM=null}else{const e=m.getObjectByName("gaArpon");if(e)m.remove(e);(u.gaVis||[]).forEach((v,i)=>{if(m.children[i])m.children[i].visible=v})}o.on=false;m.visible=false}}catch(e){}}
function arponMesh(T,oro){const g=new T.Group,e=new T.Mesh(M.arG,oro?M.arMO:M.arM);e.rotation.x=-Math.PI/2;g.add(e);g.scale.setScalar(oro?2.8:2);return g}
/* ---------- empezar / terminar ---------- */
C.start=function(sinRondas){if(C.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;cfg=CFG[dif()]||CFG.easy;t=0;stT=0;hit=0;enojo=false;f3=false;ronda=sinRondas?4:1;nAtk=0;d0=null;pend=true;mkBar();
 const B=window.drPteroBoss;if(B)B.on=true; /* el resto del juego sabe que hay jefe (sin meteoritos ni T-Rex de frente) */
 load(G.T).then(m=>{pend=false;for(const X of[m.big,m.mini]){if(!X.g.parent)G.sc.add(X.g);quieto(X)}C.on=true;
  if(sinRondas)entra(G);else{entraMini(G);setTimeout(()=>C.on&&state!=="esp"&&toast("🌊 Vence a los 3 golems menores con 🦴 arpones de hueso",3),2400)}
  last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}).catch(e=>{pend=false;if(B)B.on=false;console.warn("golem agua",e)})};
function sale(X,x,z){const g=X.g;g.visible=true;g.position.set(x,-X.h*.85,z);g.rotation.set(0,-.5,0);setBrillo(1,X);X.piv.scale.y=X.piv.scale.x}
function entraMini(G){U=M.mini;state="min";stT=0;hp=max=cfg.mhp;brillo=1;nAtk=0;bar.classList.add("rd");sale(U,EST_X-3,52+ronda*4);play("Furia");
 bar.style.display="block";setBar("🌊 Golem menor "+ronda+" de 3 · <span class=\"h\">recoge 🦴 arpones de hueso</span>",1);
 try{window.drEntrada.mini(ronda,"Golem menor","#0f8a8a")}catch(e){}}
function entra(G){U=M.big;state="esp";stT=0;hp=max=cfg.hp;brillo=1;nAtk=0;bar.classList.remove("rd");sale(U,0,ZC);U.g.position.y=0;U.g.rotation.y=0;play("Quieto");
 setBar("🌊 Golem de Agua · guardián de Loma Koken · <span class=\"h\">recoge 🦴 arpones de hueso</span>",1);
 bar.style.display="none";const va=()=>{if(!C.on||state!=="esp")return;state="fight";stT=0;t=0;atkT=2.2;arT=.4;gT=8;bar.style.display="block";toast("🌊 Tiene prisionero a Gonkoken. Recoge 🦴 arpones de hueso para vencerlo",3.4);
 setTimeout(()=>C.on&&toast(tieneHueso()?"🦴 Tu Hueso de Dinosaurio Tallado hace el doble de daño con cada arpón":"🦴 Consigue el Hueso de Dinosaurio Tallado (piezas especiales) para hacer el doble de daño",3),3800)};
 window.drEntrada.run({g:U.g,h:14.6,ancho:15,foco:.7,desde:-13,nombre:"Golem de Agua",sub:"Guardián de Loma Koken",color:"#0b4fc4",ruge:()=>play("Furia",.12)},va)}
C.stop=function(){const was=C.on||pend;C.on=false;pend=false;state="off";U=null;if(M){quieto(M.big);quieto(M.mini)}
 for(const s of shots)if(s.m.parent)s.m.parent.remove(s.m);shots=[];for(const a of[rocas,chorros,olas,amos,warns])for(const x of a){x.on=false;x.m.visible=false}for(const f of fx){f.on=false;f.s.visible=false}
 desarponar();if(bar)bar.style.display="none";if(was&&window.drPteroBoss)window.drPteroBoss.on=false};
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!C.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
 if(G.state!=="play"&&G.state!=="ready"){C.stop();return}
 if(G.paused){d0=A.dist();return}
 const d=A.dist();let ds=d0==null?0:d-d0;d0=d;if(!(ds>=0&&ds<8))ds=0;
 if(U)U.mix.update(dt);
 step(dt,ds,G,A)}
const pelea=()=>state==="fight"||state==="mfight";
function arpones(dt,A){arT-=dt;if(arT<=0){arT=cfg.arp;arponar(A.put2("bone",Math.floor(Math.random()*3),70,.9),false)}
 gT-=dt;if(gT<=0){gT=11+Math.random()*4;arponar(A.put2("gbone",Math.floor(Math.random()*3),70,1),true)}}
function manoPos(G){const p=new G.T.Vector3();if(U.punta)U.punta.getWorldPosition(p);else p.set(U.g.position.x+1,U.h*.6,U.g.position.z);return p}
function lanza(G,n,tz0,sz,T,conAmonite){for(let i=0;i<n;i++){const p=manoPos(G),tz=tz0+Math.random()*5,l=carril(tz,i===0);if(l<0)continue;
 if(conAmonite&&Math.random()<.45)amonite(G,p,l,tz);else roca(G,p,l,tz,T,sz)}}
function golpeSuelo(G,n,sz){const p=manoPos(G);gotas(G,{x:p.x,y:.8,z:p.z},"gota",10);gotas(G,{x:p.x,y:.5,z:p.z},"espuma",6);
 for(let i=0;i<n;i++){const l=carril(U.g.position.z-4,i===0);if(l>=0)ola(G,l,U.g.position.z-4,(sz||1)*8)}}
function step(dt,ds,G,A){t+=dt;stT+=dt;if(!U)return;const g=U.g;
 if(U.cur&&U.cur!==U.A.Quieto&&U.cur!==U.A.Avanzar&&U.cur!==U.A.Caer&&!U.cur.isRunning())idle();
 if(pelea()){for(const mt of U.agua)mt.emissiveIntensity=(.6+.4*Math.sin(t*4))*Math.max(.3,brillo)}
 /* salir del estuario: sube desde el agua con espuma, luego camina a su puesto */
 const subir=(z1,x1,tSub,tCam,nxt)=>{if(stT<tSub){const k=stT/tSub;g.position.y=-U.h*.85*(1-k*(2-k));if(Math.random()<dt*14)gotas(G,{x:g.position.x,y:.3,z:g.position.z},Math.random()<.5?"espuma":"gota",2)}
  else{if(stT-dt<tSub)play("Avanzar");const k=Math.min(1,(stT-tSub)/tCam),e=k*k*(3-2*k);g.position.y=0;g.position.x+=(x1-g.position.x)*Math.min(1,dt*2.2*(.4+e));g.position.z+=(z1-g.position.z)*Math.min(1,dt*1.6*(.4+e));g.rotation.y=-.5*(1-e);
   if(k>=1){state=nxt;stT=0;atkT=1.4;arT=.5;gT=nxt==="fight"?8:99;play("Furia",.25)}}};
 /* --- golems pequeños (3 rondas) --- */
 if(state==="min")subir(ZM,(ronda-2)*-1.6,1.6,2.4,"mfight");
 else if(state==="mfight"){g.position.x=(ronda-2)*-1.6*Math.cos(t*.5)+Math.sin(t*.9)*1.1;g.position.z=ZM+Math.sin(t*.7)*.8;
  atkT-=dt;if(atkT<=0){atkT=cfg.mgap;play("Lanzar",.12);setTimeout(()=>{if(C.on&&state==="mfight")lanza(G,1,9,.5,.8,false)},500)}
  arpones(dt,A);
  if(stT>45){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El golem menor volvió al estuario. ¡Vuelve a intentarlo!",2.6);g.rotation.y=Math.PI;play("Avanzar")}}
 else if(state==="mdead"){deshacer(G,dt,1.4,3);if(stT>3.2){quieto(U);bar.style.display="none";if(ronda<3){state="pausa";stT=0;gap=14+Math.random()*6}else{state="espera";stT=0;gap=24;toast("🌊 ¡Venciste a los 3 golems menores! Sigue corriendo... algo grande anda cerca",3)}}}
 else if(state==="pausa"){if(stT>gap){ronda++;entraMini(G)}}
 else if(state==="espera"){if(stT>gap)entra(G)}
 /* --- Golem grande --- */
 else if(state==="esp"){} /* entrada con cámara cercana (entrada_inmodule.js) */
 else if(state==="fight"){
  g.position.set(Math.sin(t*.45)*1.3,0,ZC+Math.sin(t*.6)*1.2);g.rotation.y=-Math.sin(t*.45)*.06;
  atkT-=dt;if(atkT<=0){atkT=cfg.gap*(f3?.6:enojo?.72:1);nAtk++;
   if(nAtk%3===0){play("Golpear",.15);setTimeout(()=>{if(C.on&&state==="fight")golpeSuelo(G,enojo?2:1)},700);if(f3)setTimeout(()=>{if(C.on&&state==="fight"){play("Golpear",.1);golpeSuelo(G,2)}},2100)}
   else{play("Lanzar",.12);setTimeout(()=>{if(C.on&&state==="fight")lanza(G,enojo&&Math.random()<.6?2:1,13,1,.95,true)},500);if(f3)for(const dly of[1100,1700])setTimeout(()=>{if(C.on&&state==="fight")lanza(G,2,13,1,.95,true)},dly)}}
  arpones(dt,A);
  if(stT>100){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El Golem de Agua volvió al estuario. ¡Vuelve a intentarlo!",2.6);g.rotation.y=Math.PI;play("Avanzar")}}
 else if(state==="dead"){deshacer(G,dt,2.2,4);if(stT>4.4)C.stop()}
 else if(state==="flee"){g.position.z+=dt*(ds/Math.max(dt,1e-3)+9);if(stT>3)C.stop()}
 if(hit>0){hit-=dt;g.position.x+=Math.sin(hit*50)*.08}
 /* arpones lanzados por Alan */
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.6;const k=Math.min(1,s.t),tp=g.position,hy=U.h*.6;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(tp.y+hy-s.y0)*k+Math.sin(k*Math.PI)*2.2,s.z0+(tp.z-1.2-s.z0)*k);
  s.m.rotation.x=-.5+k*.9;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(pelea()){hp-=s.d;window.drFases&&window.drFases.golpe(g,hy,"#d8f4ff",hp<=0);hit=.4;brillo=.3+.7*Math.max(0,hp)/max;setBar(null,hp/max);play("Golpe",.08);
   const p={x:tp.x,y:tp.y+hy,z:tp.z-1.5};gotas(G,p,"gota",9);gotas(G,p,"espuma",s.d>1?6:3);
   if(state==="fight"&&!enojo&&hp<=max*2/3){enojo=true;setTimeout(()=>C.on&&state==="fight"&&play("Furia",.15),650);try{window.drFases.cambio("Golem de Agua",2,"Ataca más rápido y manda dos olas")}catch(e){}}
   else if(state==="fight"&&enojo&&!f3&&hp<=max/3){f3=true;setTimeout(()=>C.on&&state==="fight"&&play("Furia",.2),650);try{window.drFases.cambio("Golem de Agua",3,"Olas en cadena y golpes dobles: lee el chorro")}catch(e){}}
   if(hp<=0)(state==="mfight"?venceMini:win)(G)}}}
 const enC=l=>Math.abs(LANES[l]-A.px())<1.2,py=A.py?A.py():0;
 /* rocas de agua: caen con aviso y revientan en un chorro */
 for(const r of rocas){if(!r.on)continue;r.tz-=ds;r.k+=dt/r.T;const k=Math.min(1,r.k),m=r.m,tx=LANES[r.l];
  m.position.set(r.x0+(tx-r.x0)*k,r.y0+(.5-r.y0)*k+Math.sin(k*Math.PI)*5,r.z0+(r.tz-r.z0)*k);r.in.rotation.x+=dt*4;r.in.rotation.y+=dt*3;
  if(r.w){r.w.m.position.set(tx,.2,r.tz);const s=(.5+.6*k)*r.sz;r.w.m.scale.set(s,1,s);r.w.m.material.opacity=.45+.4*Math.abs(Math.sin(t*9))}
  if(k>=1){r.on=false;m.visible=false;if(r.w){r.w.on=false;r.w.m.visible=false;r.w=null}chorro(G,r.l,r.tz,r.sz)}}
 /* chorros: columna de agua que sube y baja (no se salta: cambia de carril) */
 for(const c of chorros){if(!c.on)continue;c.t+=dt;c.z-=ds;const L=1.5,k=c.t/L,h=k<.2?k/.2:k<.75?1:1-(k-.75)/.25;const hh=Math.max(.01,h*3.6);c.col.scale.set(1+.08*Math.sin(t*20),hh,1+.08*Math.cos(t*17));c.cr.position.y=hh;c.cr.scale.setScalar((1.4+.5*Math.sin(t*13))*Math.min(1,h*1.5));c.cr.material.opacity=Math.min(1,h*1.4);c.m.position.set(LANES[c.l],0,c.z);
  if(Math.random()<dt*8)gotas(G,{x:LANES[c.l],y:h*3*c.sz,z:c.z},"gota",1);
  if(!c.hit&&h>.4&&Math.abs(c.z)<.9*c.sz&&enC(c.l)){c.hit=true;try{A.hurt(null,"un chorro de agua|cambia de carril")}catch(e){}}
  if(k>=1||c.z<-9){c.on=false;c.m.visible=false}}
 /* olas: corren por el carril hacia Alan (no se saltan) */
 for(const o of olas){if(!o.on)continue;o.t+=dt;o.z-=ds+o.v*dt;const gr=Math.min(1,.2+o.t*2.5);o.m.scale.set(1,gr*(1+.06*Math.sin(t*9)),1);o.m.position.set(LANES[o.l],0,o.z);
  if(Math.random()<dt*10)gotas(G,{x:LANES[o.l],y:1.7*gr,z:o.z-.6},"espuma",1);
  if(!o.hit&&Math.abs(o.z)<1.1&&enC(o.l)){o.hit=true;try{A.hurt(null,"una ola|cambia de carril")}catch(e){}}
  if(o.z<-10){o.on=false;o.m.visible=false}}
 /* amonites: caen al carril y ruedan hacia Alan (se pueden saltar) */
 for(const a of amos){if(!a.on)continue;const m=a.m,tx=LANES[a.l];
  if(!a.rod){a.tz-=ds;a.k+=dt/.9;const k=Math.min(1,a.k);m.position.set(a.x0+(tx-a.x0)*k,a.y0+(.75-a.y0)*k+Math.sin(k*Math.PI)*4,a.z0+(a.tz-a.z0)*k);m.rotation.x+=dt*6;if(k>=1){a.rod=true;a.z=a.tz;gotas(G,{x:tx,y:.5,z:a.z},"espuma",3)}}
  else{a.z-=ds+6*dt;m.position.set(tx,.75,a.z);m.rotation.x-=dt*(ds/Math.max(dt,1e-3)+6)/.75;
   if(!a.hit&&Math.abs(a.z)<.8&&enC(a.l)&&py<1.1){a.hit=true;try{A.hurt(null,"un amonite rodante|salta")}catch(e){}}
   if(a.z<-9){a.on=false;m.visible=false}}}
 for(const f of fx){if(!f.on)continue;f.t+=dt;const k=f.t/f.life;if(k>=1){f.on=false;f.s.visible=false;continue}
  f.s.position.x+=f.v.x*dt;f.s.position.y+=f.v.y*dt;f.s.position.z+=f.v.z*dt-ds;if(f.tipo==="gota")f.v.y-=18*dt;
  f.s.scale.setScalar(f.s0*(f.tipo==="espuma"?1+k*1.4:1-k*.5));f.s.material.opacity=(f.tipo==="espuma"?.8:1)*(1-k)}
}
/* al vencerlo se desarma en agua: se encoge hacia abajo con espuma y vuelve al estuario */
function deshacer(G,dt,t0,t1){const g=U.g;if(stT>t0){const k=Math.min(1,(stT-t0)/(t1-t0));U.piv.scale.y=U.piv.scale.x*(1-.85*k);g.position.y=-k*.4}
 if(Math.random()<dt*(stT>t0?22:8))gotas(G,{x:g.position.x+(Math.random()-.5)*U.h*.4,y:Math.random()*U.h*.6*(stT>t0?.4:1),z:g.position.z-.5},Math.random()<.5?"espuma":"gota",1);
 brillo=Math.max(0,brillo-dt*.6);setBrillo(brillo)}
function limpiaAtaques(){for(const a of[rocas,warns,amos])for(const x of a){x.on=false;x.m.visible=false}desarponar()}
function venceMini(G){try{window.drM100("n")}catch(e){}state="mdead";stT=0;limpiaAtaques();U.mix.stopAllAction();U.cur=null;play("Caer",.1);setBar("🌊 Golem menor "+ronda+" de 3 · <span class=\"h\">¡Vencido!</span>",0);
 toast(ronda<3?"🦴 ¡Venciste al golem menor "+ronda+"! Sigue corriendo: faltan "+(3-ronda):"🦴 ¡Venciste al tercer golem menor!",2.6)}
function win(G){try{window.drFases&&window.drFases.final()}catch(e){}state="dead";stT=0;limpiaAtaques();U.mix.stopAllAction();U.cur=null;play("Caer",.1);setBar("🌊 Golem de Agua · <span class=\"h\">¡Vencido!</span>",0);
 try{localStorage.setItem("drGolemAguaWins",String((+(localStorage.getItem("drGolemAguaWins")||0))+1))}catch(e){}
 try{window.drBossEsc&&window.drBossEsc()}catch(e){}
 try{window.drEntrada.derrota({g:U.g,h:14.6,ancho:15,foco:.66,nombre:"Golem de Agua",color:"#0b4fc4",libre:"Gonkoken queda libre",mundo:3})}catch(e){console.warn(e)}}
/* ---------- pruebas ---------- */
C.prueba=()=>{C.stop();C.start()};
C.saltarRondas=()=>{if(!C.on)return C.start(true);if(["min","mfight","mdead","pausa","espera"].includes(state)){limpiaAtaques();quieto(M.mini);entra(window.drGet())}};
C.entre=()=>C.on&&(state==="pausa"||state==="espera")&&stT<gap-4; /* carrera entre jefes: siguen los atacantes */
C.estado=()=>({on:C.on,state,ronda,hp,max,enojo,huesoTienda:tieneHueso(),anim:U&&U.cur?U.cur.getClip().name:null,olas:olas.filter(o=>o.on).length,chorros:chorros.filter(c=>c.on).length,rocas:rocas.filter(r=>r.on).length,amonites:amos.filter(a=>a.on).length});
C.ola=l=>{const G=window.drGet();if(M&&G&&U)ola(G,l==null?1:l,U.g.position.z-4,8)};
C.roca=l=>{const G=window.drGet();if(M&&G&&U)roca(G,manoPos(G),l==null?1:l,12,.95,1)};
C.amonite=l=>{const G=window.drGet();if(M&&G&&U)amonite(G,manoPos(G),l==null?1:l,12)};
C.ver=n=>play(n,.1);
C.golpe=n=>{for(let i=0;i<(n||1);i++)window.drBoneGot&&window.drBoneGot(false)};
/* ---------- enganches: arpones recogidos, parar y precarga ---------- */
const iv=setInterval(()=>{const B=window.drPteroBoss;if(!B||!window.drBoneGot)return;clearInterval(iv);
 const bone0=window.drBoneGot,sp0=B.stop;
 window.drBoneGot=function(strong){if(!C.on)return bone0.apply(this,arguments);if(!pelea())return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
  const m=arponMesh(G.T,strong);m.position.set(A.px(),1.4,0);G.sc.add(m);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:(strong?3:1)*(tieneHueso()?2:1)})};
 B.stop=function(){if(C.on||pend){C.stop();return}return sp0.apply(this,arguments)};
 const pre=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal||G.WIN!==MUNDO)return;clearInterval(pre);load(G.T).then(m=>{for(const X of[m.big,m.mini]){X.g.visible=false;if(!X.g.parent)G.sc.add(X.g)}}).catch(()=>{})},2000)},400);
})();
