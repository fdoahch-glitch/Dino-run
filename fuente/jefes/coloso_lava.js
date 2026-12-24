/* ===== JEFE DE HORNITOS · "Coloso de Lava" (guardián del volcán, tiene prisionero a Arackar) =====
   Modelo: magma-elemental.glb que subió la usuaria (800 mil triángulos), aligerado en Blender a ~54 mil, textura 2048 con la lava
   brillante, 19 huesos y 7 animaciones (fuente/jefes/blender_coloso/). Clips: Respirar, Avanzar, Pisoton, Lanzar, Golpe, Furia, Derrumbe.
   Pelea (solo Alan, siempre queda un carril libre):
     1) 3 RONDAS: en cada una llega un COLOSO PEQUEÑO (el mismo modelo aligerado a ~9 mil triángulos, cabeza grande y lava dorada,
        más amigable: coloso_mini.glb). Lanza bombitas que dejan cráteres chicos; se apaga con pocos huevos de agua.
     2) Tras el tercero llega el Coloso grande: lanza bombas volcánicas con la mano y con un pisotón abre cráteres que corren por los carriles hacia Alan.
     3) En la pista salen HUEVOS DE AGUA (💧, y uno grande dorado de vez en cuando): al recogerlos Alan se los lanza solo.
        Cada huevo apaga un poco la lava (brilla menos y echa vapor). A media vida se enfurece: ataca más rápido y doble.
     4) Sin vida, la lava se apaga del todo y el Coloso se derrumba: premio del jefe y Arackar queda libre.
   Pruebas: drColoso.prueba() (empieza ya en el mundo actual), drColoso.saltarRondas(), drColoso.estado(), drColoso.golpe(n). */
(function(){
const MUNDO=3; /* índice WIN de Hornitos en el juego (si se reordenan los mundos, cambiar aquí) */
const CFG={easy:{hp:10,gap:2.9,egg:1.9,mhp:3,mgap:3.2},medium:{hp:14,gap:2.5,egg:2.1,mhp:4,mgap:2.8},hard:{hp:18,gap:2.1,egg:2.3,mhp:5,mgap:2.4},extreme:{hp:24,gap:1.7,egg:2.5,mhp:6,mgap:2}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4]/* el MISMO arreglo del juego: en el teléfono los carriles se ensanchan (≈3,56) */,ZC=29,ZM=22; /* distancia a la que pelea el Coloso grande / los pequeños */
const C={on:false,mundo:MUNDO};window.drColoso=C;
let M=null,U=null,pend=false,state="off",stT=0,t=0,hp=0,max=0,cfg=CFG.easy,ronda=0,atkT=0,egT=0,gT=0,hit=0,enojo=false,f3=false,last=0,raf=0,d0=null,nAtk=0,forzar=false,gap=16;
let bombs=[],craters=[],warns=[],shots=[],fx=[],bar=null,fillEl=null,lava=1,lavaTo=1;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer};
function parse(id){const GL=window.GLTFLoaderLocal,bin=b64(id);if(!GL||!bin)return Promise.reject("sin "+id);return new Promise((r,j)=>{try{new GL().parse(bin,"",r,j)}catch(e){j(e)}})}
function grad(stops,size){const cv=document.createElement("canvas");cv.width=cv.height=size||64;const c=cv.getContext("2d"),h=cv.width/2,g=c.createRadialGradient(h,h,0,h,h,h);for(const[p,col]of stops)g.addColorStop(p,col);c.fillStyle=g;c.fillRect(0,0,cv.width,cv.width);return cv}
/* ---------- modelo, animaciones y piezas ---------- */
/* un actor = un Coloso con su mezclador de animaciones (h = alto en la pista) */
function actor(T,gl,h,mini){
  const m=gl.scene,mats=[];m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;if(o.material){o.material.side=T.DoubleSide;mats.push(o.material)}}});m.updateMatrixWorld(true);
  const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  const g=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);g.add(piv);g.visible=false;
  piv.scale.setScalar(h/Math.max(sz.y,.01));piv.rotation.y=Math.PI; /* mira hacia Alan */
  const mix=new T.AnimationMixer(m),A={};for(const c of gl.animations)A[c.name]=mix.clipAction(c);
  for(const k of["Lanzar","Pisoton","Golpe","Furia","Derrumbe"])if(A[k]){A[k].setLoop(T.LoopOnce,1);A[k].clampWhenFinished=k==="Derrumbe"}
  let mano=null,cabeza=null;const punos=[];m.traverse(o=>{if(!o.isBone)return;if(o.name==="puno.D")mano=o;if(o.name==="cabeza")cabeza=o;if(/^puno/.test(o.name))punos.push(o)});
  if(mini)for(const mt of mats)if(mt.emissive)mt.emissive.setRGB(1,.86,.45); /* lava dorada, más amable */
  return{g,mix,A,mano,cabeza,punos,mats,h,mini,cur:null,base:mats.map(x=>x.emissiveIntensity||1)}}
function load(T){if(M)return Promise.resolve(M);if(load.p)return load.p;
 /* 23-dic: los 3 mini jefes son el mismo Coloso de lava dorada y a media altura; coloso_mini.glb queda solo para los atacantes que corren */
 return load.p=parse("drColosoGLB").then(gl=>{const gm={scene:window.drCopiaJefe(gl.scene),animations:gl.animations};
  const big=actor(T,gl,15.5,false),mini=actor(T,gm,7,true);
  const tx=c=>{const x=new T.CanvasTexture(c);if(T.SRGBColorSpace)x.colorSpace=T.SRGBColorSpace;return x};
  const glowT=tx(grad([[0,"rgba(255,240,170,1)"],[.35,"rgba(255,130,30,.75)"],[1,"rgba(255,60,0,0)"]]));
  const vapT=tx(grad([[0,"rgba(255,255,255,.9)"],[.5,"rgba(235,242,250,.45)"],[1,"rgba(220,230,240,0)"]]));
  const gotT=tx(grad([[0,"rgba(235,250,255,1)"],[.4,"rgba(90,190,255,.8)"],[1,"rgba(40,120,255,0)"]]));
  /* bomba volcánica: roca oscura con grietas de lava (una geometría compartida) */
  const bg=new T.IcosahedronGeometry(.95,1),p=bg.attributes.position;for(let i=0;i<p.count;i++){const k=.82+Math.random()*.32;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}bg.computeVertexNormals();
  const bm=new T.MeshStandardMaterial({color:0x3a2e2a,emissive:0xff4a0a,emissiveIntensity:.75,roughness:.9,flatShading:true});
  const mkBomb=()=>{const b=new T.Group,r=new T.Mesh(bg,bm),s=new T.Sprite(new T.SpriteMaterial({map:glowT,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(3.6);r.frustumCulled=s.frustumCulled=false;b.add(r,s);b.userData={r,s};b.visible=false;return b};
  /* cráter: disco con anillos de color por vértice (sin textura): centro amarillo, lava naranja, borde de roca oscura */
  const crG=(()=>{const R=[[0,[1,.93,.55]],[.3,[1,.6,.12]],[.58,[.9,.25,.04]],[.72,[.17,.11,.09]],[.9,[.24,.17,.13]],[1,[.4,.33,.26]]],S=26,pos=[],col=[],idx=[];
   for(let i=0;i<R.length;i++)for(let j=0;j<S;j++){const a=j/S*Math.PI*2,r=R[i][0]*1.4*(i>=3?1+.08*Math.sin(a*5+i):1);pos.push(Math.cos(a)*r,0,Math.sin(a)*r);col.push(...R[i][1])}
   for(let i=0;i<R.length-1;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S,c=a+S,d=b+S;idx.push(a,c,b,b,c,d)}
   const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g})();
  const crM=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const wG=new T.RingGeometry(1.05,1.4,32).rotateX(-Math.PI/2),wM=()=>new T.MeshBasicMaterial({color:0xff3a10,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide});
  /* huevo de agua (pista y lanzado) */
  const eG=new T.SphereGeometry(.34,18,14).scale(1,1.3,1);
  const eM=new T.MeshStandardMaterial({color:0x3aa6ff,emissive:0x1660c8,emissiveIntensity:.55,roughness:.25,metalness:.05});
  const eMG=new T.MeshStandardMaterial({color:0xffd24a,emissive:0x2a8cff,emissiveIntensity:.6,roughness:.25});
  M={big,mini,mkBomb,crG,crM,wG,wM,eG,eM,eMG,glowT,vapT,gotT};return M})}
function play(n,fade){if(!U||!U.A[n])return;const a=U.A[n];if(U.cur===a&&(n==="Respirar"||n==="Avanzar"))return;a.reset().setEffectiveWeight(1).play();if(U.cur&&U.cur!==a)U.cur.crossFadeTo(a,fade||.2,false);U.cur=a}
function idle(){if(!U)return;const a=U.A.Respirar;a.reset().play();if(U.cur&&U.cur!==a)U.cur.crossFadeTo(a,.3,false);U.cur=a}
function setLava(k,X){X=X||U;if(!X)return;X.mats.forEach((mt,i)=>{mt.emissiveIntensity=X.base[i]*k})}
function quieto(X){X.g.visible=false;X.mix.stopAllAction();X.cur=null;setLava(1,X)}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drCLBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(72vw,300px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#ffe9b0;text-shadow:0 1px 2px #000;text-align:center;display:none}#drCLBar .bk{height:18px;border:2px solid #4a1606;border-radius:10px;background:#1e0a04cc;overflow:hidden;margin-top:2px;box-shadow:0 0 10px #ff5a0088}#drCLBar .bf{height:100%;background:linear-gradient(90deg,#ffd04a,#ff6a1a 55%,#c41c0c);transition:width .25s}#drCLBar.rd .bf{background:linear-gradient(90deg,#ff9a3a,#ff4a1a)}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drCLBar";bar.innerHTML='<div class="tt"></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf")}
const setBar=(txt,k)=>{if(!bar)return;if(txt!=null)bar.querySelector(".tt").innerHTML=txt;if(fillEl)fillEl.style.width=Math.max(0,Math.min(1,k))*100+"%"};
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
/* ---------- carriles: siempre uno libre ---------- */
function ocupados(z,win){const s=new Set;for(const c of craters)if(c.on&&Math.abs(c.z-z)<win)s.add(c.l);for(const b of bombs)if(b.on&&Math.abs(b.tz-z)<win)s.add(b.l);return s}
function carril(z,pref){const oc=ocupados(z,7),A=window.drBossAPI,me=A?A.lane():1;let c=[0,1,2].filter(l=>{const s=new Set(oc);s.add(l);return s.size<3});if(!c.length)return -1;
 if(pref&&c.includes(me)&&Math.random()<.6)return me;return c[Math.floor(Math.random()*c.length)]}
/* ---------- bombas, avisos y cráteres ---------- */
function bomba(G,from,l,tz,T,sz){sz=sz||1;let b=bombs.find(x=>!x.on);if(!b){if(bombs.length>=10)return;b={m:M.mkBomb(),on:false};G.sc.add(b.m);bombs.push(b)}
 b.on=true;b.l=l;b.tz=tz;b.k=0;b.T=T;b.x0=from.x;b.y0=from.y;b.z0=from.z;b.sz=sz;b.m.scale.setScalar(sz);b.m.visible=true;b.m.position.copy(from);
 let w=warns.find(x=>!x.on);if(!w){const m=new G.T.Mesh(M.wG,M.wM());m.frustumCulled=false;G.sc.add(m);w={m,on:false};warns.push(w)}w.on=true;w.b=b;w.m.visible=true;b.w=w}
function crater(G,l,z,v,largo,sz){sz=sz||1;let c=craters.find(x=>!x.on);if(!c){if(craters.length>=14)return;const m=new G.T.Mesh(M.crG,M.crM);m.frustumCulled=false;G.sc.add(m);c={m,on:false};craters.push(c)}
 c.on=true;c.l=l;c.z=z;c.v=v||0;c.hit=false;c.t=0;c.sz=sz;c.m.visible=true;c.m.scale.set(.2,1,.2*(largo||1));c.lg=largo||1;c.m.position.set(LANES[l],.16,z)}
function chispa(G,pos,tipo,n){for(let i=0;i<n;i++){let f=fx.find(x=>!x.on);if(!f){if(fx.length>=60)return;const mt=new G.T.SpriteMaterial({map:M.vapT,transparent:true,depthWrite:false});f={s:new G.T.Sprite(mt),on:false};f.s.frustumCulled=false;G.sc.add(f.s);fx.push(f)}
 const mt=f.s.material;mt.map=tipo==="vapor"?M.vapT:tipo==="gota"?M.gotT:M.glowT;mt.blending=tipo==="vapor"?G.T.NormalBlending:G.T.AdditiveBlending;mt.needsUpdate=true;
 f.on=true;f.tipo=tipo;f.t=0;f.life=tipo==="vapor"?1.1:tipo==="gota"?.55:.4;f.s.visible=true;f.s.position.set(pos.x+(Math.random()-.5)*1.2,pos.y+(Math.random()-.5)*1.2,pos.z+(Math.random()-.5)*.8);
 f.v={x:(Math.random()-.5)*(tipo==="gota"?9:2),y:tipo==="vapor"?2.4+Math.random()*1.5:(Math.random()*6),z:(Math.random()-.5)*3};f.s0=tipo==="vapor"?1.4+Math.random():tipo==="gota"?.5+Math.random()*.4:1.4;f.s.scale.setScalar(f.s0);mt.opacity=tipo==="vapor"?.75:1}}
/* ---------- huevos de agua en la pista ---------- */
function mojar(o,oro){if(!o||!M)return;const m=o.m,u=m.userData;if(u.clAgua)return;u.clAgua=true;
 if(m.isMesh){u.clG=m.geometry;u.clM=m.material;m.geometry=M.eG;m.material=oro?M.eMG:M.eM}
 else{u.clVis=m.children.map(c=>c.visible);for(const c of m.children)c.visible=false;const e=new (window.drGet().T.Mesh)(M.eG,oro?M.eMG:M.eM);e.name="clHuevo";if(oro)e.scale.setScalar(1.25);m.add(e)}}
function secar(){try{const G=window.drGet();for(const k of["bone","gbone"])for(const o of(G.pools[k]||[])){const m=o.m,u=m.userData;if(!u.clAgua)continue;u.clAgua=false;
 if(u.clG){m.geometry=u.clG;m.material=u.clM;u.clG=u.clM=null}else{const e=m.getObjectByName("clHuevo");if(e)m.remove(e);(u.clVis||[]).forEach((v,i)=>{if(m.children[i])m.children[i].visible=v})}o.on=false;m.visible=false}}catch(e){}}
function huevoMesh(T,oro){const g=new T.Group,e=new T.Mesh(M.eG,oro?M.eMG:M.eM),s=new T.Sprite(new T.SpriteMaterial({map:M.gotT,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(1.3);g.add(e,s);g.scale.setScalar(oro?2.8:2);return g}
/* ---------- empezar / terminar ---------- */
C.start=function(sinRondas){if(C.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;cfg=CFG[dif()]||CFG.easy;t=0;stT=0;hit=0;enojo=false;f3=false;ronda=sinRondas?4:1;nAtk=0;d0=null;pend=true;mkBar();
 const B=window.drPteroBoss;if(B)B.on=true; /* el resto del juego sabe que hay jefe (sin meteoritos ni T-Rex de frente) */
 load(G.T).then(m=>{pend=false;for(const X of[m.big,m.mini]){if(!X.g.parent)G.sc.add(X.g);quieto(X)}C.on=true;
  if(sinRondas)entra(G);else{entraMini(G);setTimeout(()=>C.on&&state!=="esp"&&toast("🌋 Apaga a los 3 Colosos menores con 💧 huevos de agua",3),2400)}
  last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}).catch(e=>{pend=false;if(B)B.on=false;console.warn("coloso",e)})};
function entraMini(G){U=M.mini;state="min";stT=0;hp=max=cfg.mhp;lava=lavaTo=1;nAtk=0;bar.classList.add("rd");const g=U.g;g.visible=true;g.position.set((ronda-2)*-1.6,0,80);g.rotation.set(0,0,0);setLava(1);play("Avanzar");
 bar.style.display="block";setBar("🌋 Coloso menor "+ronda+" de 3 · <span class=\"h\">recoge 💧 huevos de agua</span>",1);
 try{window.drEntrada.mini(ronda,"Coloso menor","#b8860b")}catch(e){}}
function entra(G){U=M.big;state="esp";stT=0;hp=max=cfg.hp;lava=lavaTo=1;nAtk=0;bar.classList.remove("rd");const g=U.g;g.visible=true;g.position.set(0,0,ZC);g.rotation.set(0,0,0);setLava(1);play("Respirar");
 setBar("🌋 Coloso de Lava · guardián de Hornitos · <span class=\"h\">recoge 💧 huevos de agua</span>",1);
 bar.style.display="none";const va=()=>{if(!C.on||state!=="esp")return;state="fight";stT=0;t=0;atkT=2.2;egT=.4;gT=8;bar.style.display="block";toast("🌋 Tiene prisionero a Arackar. Recoge 💧 huevos de agua para apagar su lava",3.4)};
 window.drEntrada.run({g,h:15.5,ancho:15,foco:.7,desde:-13,nombre:"Coloso de Lava",sub:"Guardián de Hornitos",color:"#c4310c",ruge:()=>play("Furia",.12)},va)}
C.stop=function(){const was=C.on||pend;C.on=false;pend=false;state="off";U=null;if(M){quieto(M.big);quieto(M.mini)}
 for(const s of shots)if(s.m.parent)s.m.parent.remove(s.m);shots=[];for(const a of[bombs,craters,warns])for(const x of a){x.on=false;x.m.visible=false}for(const f of fx){f.on=false;f.s.visible=false}
 secar();if(bar)bar.style.display="none";if(was&&window.drPteroBoss)window.drPteroBoss.on=false};
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!C.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
 if(G.state!=="play"&&G.state!=="ready"){C.stop();return}
 if(G.paused){d0=A.dist();return}
 const d=A.dist();let ds=d0==null?0:d-d0;d0=d;if(!(ds>=0&&ds<8))ds=0;
 if(U)U.mix.update(dt);
 step(dt,ds,G,A)}
const pelea=()=>state==="fight"||state==="mfight";
function huevos(dt,A){egT-=dt;if(egT<=0){egT=cfg.egg;mojar(A.put2("bone",Math.floor(Math.random()*3),70,.9),false)}
 gT-=dt;if(gT<=0){gT=11+Math.random()*4;mojar(A.put2("gbone",Math.floor(Math.random()*3),70,1),true)}}
function lanza(G,n,tz0,sz,T){const g=U.g;for(let i=0;i<n;i++){const p=new G.T.Vector3();if(U.mano)U.mano.getWorldPosition(p);else p.set(g.position.x,U.h*.5,g.position.z);const tz=tz0+Math.random()*5,l=carril(tz,i===0);if(l>=0)bomba(G,p,l,tz,T,sz)}}
function step(dt,ds,G,A){t+=dt;stT+=dt;if(!U)return;const g=U.g;
 if(U.cur&&U.cur!==U.A.Respirar&&U.cur!==U.A.Avanzar&&U.cur!==U.A.Derrumbe&&!U.cur.isRunning())idle();
 if(pelea()){lava+=(lavaTo-lava)*Math.min(1,dt*3);setLava(lava*(1+.12*Math.sin(t*5.3)+.06*Math.sin(t*13)))}
 /* --- colosos pequeños (3 rondas) --- */
 if(state==="min"){const k=Math.min(1,stT/2.6),e=1-(1-k)*(1-k);g.position.z=80-(80-ZM)*e;if(k>=1){state="mfight";stT=0;atkT=1.6;egT=.5;gT=99;play("Furia",.25)}}
 else if(state==="mfight"){g.position.x=(ronda-2)*-1.6*Math.cos(t*.5)+Math.sin(t*.9)*1.1;g.position.z=ZM+Math.sin(t*.7)*.8;
  atkT-=dt;if(atkT<=0){atkT=cfg.mgap;play("Lanzar",.12);setTimeout(()=>{if(C.on&&state==="mfight")lanza(G,1,10,.55,.8)},530)}
  huevos(dt,A);
  if(stT>45){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El Coloso menor volvió al volcán. ¡Vuelve a intentarlo!",2.6);g.rotation.y=Math.PI;play("Avanzar")}}
 else if(state==="mdead"){lava=Math.max(0,lava-dt*.9);setLava(lava);if(stT<1.6&&Math.random()<dt*10)chispa(G,{x:g.position.x,y:1+Math.random()*2,z:g.position.z-.5},"vapor",1);
  if(stT>2)g.position.y-=dt*(1+stT);
  if(stT>3.2){quieto(U);bar.style.display="none";if(ronda<3){state="pausa";stT=0;gap=14+Math.random()*6}else{state="espera";stT=0;gap=24;toast("🌋 ¡Apagaste a los 3 Colosos menores! Sigue corriendo... algo grande anda cerca",3)}}}
 else if(state==="pausa"){if(stT>gap){ronda++;entraMini(G)}}
 else if(state==="espera"){if(stT>gap)entra(G)}
 /* --- Coloso grande --- */
 else if(state==="esp"){} /* entrada con cámara cercana (entrada_inmodule.js) */
 else if(state==="fight"){
  g.position.set(Math.sin(t*.45)*1.3,0,ZC+Math.sin(t*.6)*1.2);g.rotation.y=-Math.sin(t*.45)*.06;
  atkT-=dt;if(atkT<=0){atkT=cfg.gap*(f3?.6:enojo?.72:1);nAtk++;
   if(nAtk%3===0){play("Pisoton",.15);setTimeout(()=>{if(!C.on||state!=="fight")return;const n=enojo?2:1;for(let i=0;i<n;i++){const l=carril(ZC-3,i===0);if(l>=0)crater(G,l,ZC-3,9,1.7)}for(let i=0;i<4;i++)chispa(G,{x:g.position.x,y:.6,z:ZC-2},"lava",1);if(f3)setTimeout(()=>{if(!C.on||state!=="fight")return;play("Pisoton",.1);for(let i=0;i<2;i++){const l=carril(ZC-3,i===0);if(l>=0)crater(G,l,ZC-3,9,1.7)}},1150)},500)}
   else{play("Lanzar",.12);setTimeout(()=>{if(C.on&&state==="fight")lanza(G,enojo&&Math.random()<.6?2:1,13,1,.95)},530);if(f3)for(const dly of[1150,1770])setTimeout(()=>{if(C.on&&state==="fight")lanza(G,2,13,1,.95)},dly)}}
  huevos(dt,A);
  if(stT>100){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El Coloso de Lava volvió a su volcán. ¡Vuelve a intentarlo!",2.6);g.rotation.y=Math.PI;play("Avanzar")}}
 else if(state==="dead"){lava=Math.max(0,lava-dt*.7);setLava(lava);if(stT<2&&Math.random()<dt*14)chispa(G,{x:g.position.x,y:2+Math.random()*3,z:g.position.z-1},"vapor",1);
  if(stT>2.4)g.position.y-=dt*(1.5+stT);if(stT>4.2){C.stop()}}
 else if(state==="flee"){g.position.z+=dt*(ds/Math.max(dt,1e-3)+9);if(stT>3)C.stop()}
 if(hit>0){hit-=dt;g.position.x+=Math.sin(hit*50)*.08}
 /* huevos lanzados */
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.6;const k=Math.min(1,s.t),tp=g.position,hy=U.h*.62;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(tp.y+hy-s.y0)*k+Math.sin(k*Math.PI)*2.6,s.z0+(tp.z-1.2-s.z0)*k);s.m.rotation.z+=dt*9;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(pelea()){hp-=s.d;window.drFases&&window.drFases.golpe(g,hy,"#7fd0ff",hp<=0);hit=.4;lavaTo=.15+.85*Math.max(0,hp)/max;setBar(null,hp/max);play("Golpe",.08);
   const p={x:tp.x,y:tp.y+hy,z:tp.z-1.5};chispa(G,p,"gota",8);chispa(G,p,"vapor",s.d>1?7:4);
   if(state==="fight"&&!enojo&&hp<=max*2/3){enojo=true;setTimeout(()=>C.on&&state==="fight"&&play("Furia",.15),650);try{window.drFases.cambio("Coloso de Lava",2,"Lanza más rápido y abre dos cráteres")}catch(e){}}
   else if(state==="fight"&&enojo&&!f3&&hp<=max/3){f3=true;setTimeout(()=>C.on&&state==="fight"&&play("Furia",.2),650);try{window.drFases.cambio("Coloso de Lava",3,"Lluvia de bombas en cadena y pisotones dobles")}catch(e){}}
   if(hp<=0)(state==="mfight"?apagaMini:win)(G)}}}
 /* bombas volcánicas */
 for(const b of bombs){if(!b.on)continue;b.tz-=ds;b.k+=dt/b.T;const k=Math.min(1,b.k),m=b.m,tx=LANES[b.l];
  m.position.set(b.x0+(tx-b.x0)*k,b.y0+(0.4-b.y0)*k+Math.sin(k*Math.PI)*(b.y0>20?4:5),b.z0+(b.tz-b.z0)*k);m.userData.r.rotation.x+=dt*5;m.userData.r.rotation.y+=dt*3;m.userData.s.material.opacity=.7+.3*Math.sin(t*27+b.tz);
  if(b.w){b.w.m.position.set(tx,.2,b.tz);const s=(.5+.6*k)*b.sz;b.w.m.scale.set(s,1,s);b.w.m.material.opacity=.45+.4*Math.abs(Math.sin(t*9))}
  if(k>=1){b.on=false;m.visible=false;if(b.w){b.w.on=false;b.w.m.visible=false;b.w=null}crater(G,b.l,b.tz,0,1,b.sz);chispa(G,{x:tx,y:.8,z:b.tz},"lava",5)}}
 /* cráteres de lava (Alan no los puede saltar: hay que cambiar de carril) */
 for(const c of craters){if(!c.on)continue;c.t+=dt;c.z-=ds+c.v*dt;const gr=Math.min(1,.2+c.t*4)*c.sz;c.m.scale.set(gr,1,gr*c.lg);c.m.position.set(LANES[c.l],.16,c.z);
  if(!c.hit&&Math.abs(c.z)<.9*c.lg*c.sz&&Math.abs(LANES[c.l]-A.px())<1.2){c.hit=true;try{A.hurt(null,"un cráter de lava|cambia de carril")}catch(e){}}
  if(c.z<-9){c.on=false;c.m.visible=false}}
 for(const f of fx){if(!f.on)continue;f.t+=dt;const k=f.t/f.life;if(k>=1){f.on=false;f.s.visible=false;continue}
  f.s.position.x+=f.v.x*dt;f.s.position.y+=f.v.y*dt;f.s.position.z+=f.v.z*dt-ds;if(f.tipo==="gota")f.v.y-=18*dt;
  f.s.scale.setScalar(f.s0*(f.tipo==="vapor"?1+k*1.6:1-k*.5));f.s.material.opacity=(f.tipo==="vapor"?.75:1)*(1-k)}
}
function limpiaAtaques(){for(const b of bombs){b.on=false;b.m.visible=false}for(const w of warns){w.on=false;w.m.visible=false}secar()}
function apagaMini(G){try{window.drM100("n")}catch(e){}state="mdead";stT=0;limpiaAtaques();U.mix.stopAllAction();U.cur=null;play("Derrumbe",.1);setBar("🌋 Coloso menor "+ronda+" de 3 · <span class=\"h\">¡Apagado!</span>",0);
 toast(ronda<3?"💧 ¡Apagaste al Coloso menor "+ronda+"! Sigue corriendo: faltan "+(3-ronda):"💧 ¡Apagaste al tercer Coloso menor!",2.6)}
function win(G){try{window.drFases&&window.drFases.final()}catch(e){}state="dead";stT=0;limpiaAtaques();U.mix.stopAllAction();U.cur=null;play("Derrumbe",.1);setBar("🌋 Coloso de Lava · <span class=\"h\">¡Apagado!</span>",0);
 try{localStorage.setItem("drColosoWins",String((+(localStorage.getItem("drColosoWins")||0))+1))}catch(e){}
 try{window.drBossEsc&&window.drBossEsc()}catch(e){}
 try{window.drEntrada.derrota({g:U.g,h:15.5,ancho:15,foco:.66,nombre:"Coloso de Lava",color:"#c4310c",libre:"Arackar queda libre",mundo:0})}catch(e){console.warn(e)}}
/* ---------- pruebas ---------- */
C.prueba=()=>{C.stop();C.start()};
C.saltarRondas=()=>{if(!C.on)return C.start(true);if(["min","mfight","mdead","pausa","espera"].includes(state)){limpiaAtaques();quieto(M.mini);entra(window.drGet())}};
C.entre=()=>C.on&&(state==="pausa"||state==="espera")&&stT<gap-4; /* carrera entre jefes: siguen los atacantes */
C.estado=()=>({on:C.on,state,ronda,hp,max,enojo,lava:Math.round(lava*100)/100,crateres:craters.filter(c=>c.on).length,bombas:bombs.filter(b=>b.on).length});
C.crater=(l,z)=>{const G=window.drGet();if(M&&G)crater(G,l==null?1:l,z||14,0,1)};
C.golpe=n=>{for(let i=0;i<(n||1);i++)window.drBoneGot&&window.drBoneGot(false)};
/* ---------- enganches: huevos recogidos, parar y precarga ---------- */
const iv=setInterval(()=>{const B=window.drPteroBoss;if(!B||!window.drBoneGot)return;clearInterval(iv);
 const bone0=window.drBoneGot,sp0=B.stop;
 window.drBoneGot=function(strong){if(!C.on)return bone0.apply(this,arguments);if(!pelea())return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
  const m=huevoMesh(G.T,strong);m.position.set(A.px(),1.4,0);G.sc.add(m);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:strong?3:1})};
 B.stop=function(){if(C.on||pend){C.stop();return}return sp0.apply(this,arguments)};
 const pre=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal||G.WIN!==MUNDO)return;clearInterval(pre);load(G.T).then(m=>{for(const X of[m.big,m.mini])if(!X.g.parent)G.sc.add(X.g)}).catch(()=>{})},2000)},400);
})();
