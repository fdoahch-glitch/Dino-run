/* ===== PELEA FINAL · "Tiranosaurio Rex" (enfrentamiento final de todo el juego) =====
   Se activa cuando Alan ya venció a los 5 guardianes (Coloso de Lava, Pterodáctilo de Fuego, Árbol Guardián, Golem de Agua y
   Guardián de Roca) y llega a la distancia del jefe en cualquier mundo del Modo Historia. El T-Rex gigante usa el modelo de Blender con mandíbula
   real (trex.js: drRexNew). Pelea (solo Alan, siempre queda un carril libre):
     1) Vienen T-Rex MÁS CHICOS de frente (con la mandíbula nueva), uno por carril a la vez, pocos al inicio. Alan no los salta:
        hay que cambiar de carril.
     2) El gigante además suelta rocas desde el cielo (aviso rojo en el carril, 1 s antes).
     3) En la pista salen los objetos de TODOS los mundos anteriores y se lanzan solos al gigante: 💧 huevo de agua, 🦴 arpón de hueso,
        🪨 roca del guardián, 🐚 amonite, 🔥 bola de fuego, 🥚 huevo dorado, 💎 cristal, 🍃 hoja y ☄️ meteorito (cada uno daña distinto).
     4) A media vida el gigante se enfurece: los T-Rex chicos vienen más seguidos y a veces de a dos carriles (nunca los tres).
     5) Sin vida, el gigante cae: premio grande y se marca la pelea final como superada (SV.rexFinal).
   Pruebas: drTrexFinal.prueba() (empieza ya), .golpe(n,tipo), .enojar(), .estado(); localStorage.drRexFinalSiempre="1" lo
   activa aunque no se hayan vencido los 5 jefes. */
(function(){
const CFG={easy:{hp:16,gap:3.6,egg:1.6,rock:7},medium:{hp:22,gap:3.1,egg:1.8,rock:6.2},hard:{hp:28,gap:2.6,egg:2,rock:5.4},extreme:{hp:36,gap:2.2,egg:2.2,rock:4.6}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4]/* el MISMO arreglo del juego: en el teléfono los carriles se ensanchan (≈3,56) */,ZC=30,GS=4.8,SPAWN=78,NMINI=4;
let ZCv=ZC;const F={on:false};F.zc=v=>{ZCv=v};window.drTrexFinal=F;
/* tipos de objeto (daño y color de chispa) */
const TIPOS={agua:{n:"💧 Huevo de agua",d:1,c:0x5ab8ff},hueso:{n:"🦴 Arpón de hueso",d:1.5,c:0xfff0c8},roca:{n:"🪨 Roca del guardián",d:2,c:0x9ab0b8},
 amonite:{n:"🐚 Amonite",d:1,c:0xf0c890},fuego:{n:"🔥 Bola de fuego",d:1.5,c:0xff7a20},oro:{n:"🥚 Huevo dorado",d:3,c:0xffd24a},
 cristal:{n:"💎 Cristal",d:2,c:0xb07aff},hoja:{n:"🍃 Hoja",d:.75,c:0x6adf5a},meteoro:{n:"☄️ Meteorito",d:2.5,c:0xff5a2a}};
const NORM=["agua","hueso","roca","amonite","fuego","cristal","hoja","meteoro"],FUERTE=["oro","oro","meteoro","cristal"];
let G0=null,M=null,gi=null,minis=[],pend=false,state="off",stT=0,t=0,hp=0,max=0,cfg=CFG.easy,atkT=0,egT=0,gT=0,rkT=0,hit=0,enojo=false,last=0,raf=0,d0=null,roar=0,nSpawn=0;
let shots=[],rocks=[],warns=[],fx=[],bar=null,fillEl=null,lastTipo=null;
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
function grad(stops,size){const cv=document.createElement("canvas");cv.width=cv.height=size||64;const c=cv.getContext("2d"),h=cv.width/2,g=c.createRadialGradient(h,h,0,h,h,h);for(const[p,col]of stops)g.addColorStop(p,col);c.fillStyle=g;c.fillRect(0,0,cv.width,cv.width);return cv}
/* ---------- piezas compartidas (una sola vez) ---------- */
function piezas(T){if(M)return M;
 const tx=c=>{const x=new T.CanvasTexture(c);if(T.SRGBColorSpace)x.colorSpace=T.SRGBColorSpace;return x};
 const glow=tx(grad([[0,"rgba(255,255,255,1)"],[.4,"rgba(255,255,255,.6)"],[1,"rgba(255,255,255,0)"]])),smoke=tx(grad([[0,"rgba(190,175,150,.85)"],[1,"rgba(190,175,150,0)"]]));
 const mat=(c,e,ei,r)=>new T.MeshStandardMaterial({color:c,emissive:e||0,emissiveIntensity:ei||0,roughness:r==null?.6:r});
 const geo={},mt={};
 geo.huevo=new T.SphereGeometry(.34,16,12).scale(1,1.3,1);mt.agua=mat(0x3aa6ff,0x1660c8,.55,.25);mt.oro=mat(0xffd24a,0xc88a10,.7,.25);
 geo.hueso=new T.CylinderGeometry(.09,.09,1.5,8);geo.punta=new T.ConeGeometry(.2,.5,8);geo.nudo=new T.SphereGeometry(.17,8,6);mt.hueso=mat(0xf2e8cf,0x4a3a20,.2,.7);
 geo.roca=new T.DodecahedronGeometry(.62,0);mt.roca=mat(0x7a8a90,0x20c0c8,.55,.9);
 {const pts=[];for(let i=0;i<=40;i++){const a=i/40*Math.PI*3.4,r=.07+i/40*.4;pts.push(new T.Vector3(Math.cos(a)*r*2.2,Math.sin(a)*r*2.2,0))}
  geo.amonite=new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.11,7,false)}mt.amonite=mat(0xd9a766,0x3a2410,.25,.6);
 geo.bola=new T.SphereGeometry(.42,14,10);mt.fuego=new T.MeshBasicMaterial({color:0xff7a20});
 geo.cristal=new T.OctahedronGeometry(.45,0).scale(.7,1.5,.7);mt.cristal=mat(0x9b6aff,0x6a30ff,.7,.2);
 geo.hoja=new T.SphereGeometry(.5,10,8).scale(.55,.07,1);mt.hoja=mat(0x4fbf3e,0x1a5a10,.3,.6);
 geo.meteoro=new T.IcosahedronGeometry(.6,1);mt.meteoro=mat(0x3a2e2a,0xff4a0a,.8,.9);
 geo.anillo=new T.RingGeometry(.95,1.4,28).rotateX(-Math.PI/2);geo.roc=new T.IcosahedronGeometry(1.1,1);
 M={glow,smoke,geo,mt,mk:{}};
 /* cada objeto es un grupo pequeño; las geometrías y materiales se comparten */
 const A=(g,m,x,y,z)=>{const o=new T.Mesh(geo[g],mt[m]);o.position.set(x||0,y||0,z||0);o.frustumCulled=false;return o};
 const glowS=(c,s)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:glow,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));sp.scale.setScalar(s);sp.frustumCulled=false;return sp};
 M.mk.agua=()=>{const g=new T.Group;g.add(A("huevo","agua"),glowS(0x66ccff,1.5));return g};
 M.mk.oro=()=>{const g=new T.Group;g.add(A("huevo","oro"),glowS(0xffd24a,1.9));g.scale.setScalar(1.4);return g};
 M.mk.hueso=()=>{const g=new T.Group,c=A("hueso","hueso");c.rotation.z=Math.PI/2;const p=A("punta","hueso",.95,0,0);p.rotation.z=-Math.PI/2;g.add(c,p,A("nudo","hueso",-.78,.12,0),A("nudo","hueso",-.78,-.12,0));return g};
 M.mk.roca=()=>{const g=new T.Group;g.add(A("roca","roca"),glowS(0x40e0e8,1.6));return g};
 M.mk.amonite=()=>{const g=new T.Group;g.add(A("amonite","amonite"));g.rotation.x=.25;return g};
 M.mk.fuego=()=>{const g=new T.Group;g.add(A("bola","fuego"),glowS(0xff6a10,2.4));return g};
 M.mk.cristal=()=>{const g=new T.Group;g.add(A("cristal","cristal"),glowS(0xa070ff,1.7));return g};
 M.mk.hoja=()=>{const g=new T.Group,h=A("hoja","hoja");h.rotation.z=.4;g.add(h);g.scale.setScalar(1.3);return g};
 M.mk.meteoro=()=>{const g=new T.Group;g.add(A("meteoro","meteoro"),glowS(0xff5a1a,2.6));return g};
 return M}
/* ---------- barra de vida ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drTFBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 124px);transform:translateX(-50%);z-index:60;width:min(76vw,320px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#ffe9b0;text-shadow:0 1px 2px #000;text-align:center;display:none}#drTFBar .bk{height:18px;border:2px solid #3a1606;border-radius:10px;background:#1e0a04cc;overflow:hidden;margin-top:2px;box-shadow:0 0 10px #c8300088}#drTFBar .bf{height:100%;background:linear-gradient(90deg,#ffd04a,#e8501a 55%,#8c1408);transition:width .25s}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drTFBar";bar.innerHTML='<div class="tt"></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf")}
const setBar=(txt,k)=>{if(!bar)return;if(txt!=null)bar.querySelector(".tt").innerHTML=txt;if(fillEl)fillEl.style.width=Math.max(0,Math.min(1,k))*100+"%"};
/* ---------- chispas ---------- */
function chispa(G,pos,col,n,tipo){for(let i=0;i<n;i++){let f=fx.find(x=>!x.on);if(!f){if(fx.length>=70)return;const mt=new G.T.SpriteMaterial({map:M.glow,transparent:true,depthWrite:false});f={s:new G.T.Sprite(mt),on:false};f.s.frustumCulled=false;G.sc.add(f.s);fx.push(f)}
 const mt=f.s.material,humo=tipo==="humo";mt.map=humo?M.smoke:M.glow;mt.color.setHex(col);mt.blending=humo?G.T.NormalBlending:G.T.AdditiveBlending;mt.needsUpdate=true;
 f.on=true;f.humo=humo;f.t=0;f.life=humo?1.2:.5;f.s.visible=true;f.s.position.set(pos.x+(Math.random()-.5)*1.6,pos.y+(Math.random()-.5)*1.4,pos.z+(Math.random()-.5)*1);
 f.v={x:(Math.random()-.5)*(humo?2:9),y:humo?1.5+Math.random()*1.5:Math.random()*6,z:(Math.random()-.5)*3};f.s0=humo?2+Math.random()*1.6:.6+Math.random()*.6;f.s.scale.setScalar(f.s0);mt.opacity=humo?.7:1}}
/* ---------- objetos de la pista: se visten de los elementos de los mundos anteriores ---------- */
function vestir(o,tipo){if(!o||!M)return;const m=o.m,u=m.userData;if(u.fnTipo)desvestir(o);u.fnTipo=tipo;
 u.fnVis=m.children.map(c=>c.visible);for(const c of m.children)c.visible=false;const e=M.mk[tipo]();e.name="fnItem";m.add(e);u.fnObj=e}
function desvestir(o){const m=o.m,u=m.userData;if(!u.fnTipo)return;const e=m.getObjectByName("fnItem");if(e)m.remove(e);(u.fnVis||[]).forEach((v,i)=>{if(m.children[i])m.children[i].visible=v});u.fnTipo=null;u.fnVis=null}
function limpiaItems(){try{const G=window.drGet();for(const k of["bone","gbone"])for(const o of(G.pools[k]||[])){if(!o.m.userData.fnTipo)continue;desvestir(o);o.on=false;o.m.visible=false}}catch(e){}}
function tipoAzar(fuerte){const a=fuerte?FUERTE:NORM;let t=a[Math.floor(Math.random()*a.length)];if(t===lastTipo&&!fuerte)t=a[(a.indexOf(t)+1)%a.length];lastTipo=t;return t}
/* ---------- carriles: siempre uno libre ---------- */
function ocupados(z){const s=new Set;for(const r of minis)if(r.on&&Math.abs(r.z-z)<26)s.add(r.l);for(const k of rocks)if(k.on)s.add(k.l);return s}
function libres(z){const oc=ocupados(z);return[0,1,2].filter(l=>!oc.has(l))}
/* ---------- T-Rex chicos de frente ---------- */
function lanzaMini(G,A){const lib=libres(SPAWN);if(lib.length<2&&minis.some(r=>r.on&&r.z>SPAWN-20))return; /* nunca cerrar los 3 carriles */
 let n=1;if(enojo&&Math.random()<.4&&lib.length>=3)n=2;
 const me=A.lane();for(let i=0;i<n;i++){const l0=lib.length?lib:[0,1,2];const pool=(i===0&&l0.includes(me)&&Math.random()<.6)?[me]:l0;const l=pool[Math.floor(Math.random()*pool.length)];
  const r=minis.find(x=>!x.on);if(!r)return;r.on=true;r.l=l;r.z=SPAWN+i*3;r.hit=false;r.sp=14*(enojo?1.15:1);r.g.visible=true;r.g.position.set(LANES[l],0,r.z);nSpawn++;lib.splice(lib.indexOf(l),1)}}
/* ---------- empezar / terminar ---------- */
F.listo=()=>{try{return localStorage.getItem("drRexFinalSiempre")==="1"||(window.drFinalListo&&window.drFinalListo())}catch(e){return false}};
F.start=function(){if(F.on||pend)return;const G=window.drGet&&window.drGet();if(!G||!window.drRexNew)return;cfg=CFG[dif()]||CFG.easy;G0=G;t=0;stT=0;hit=0;enojo=false;nSpawn=0;d0=null;pend=true;mkBar();
 const B=window.drPteroBoss;if(B)B.on=true;piezas(G.T);
 if(!gi){gi=window.drRexNew(G.T);gi.g.scale.setScalar(GS);gi.g.rotation.y=Math.PI;gi.g.visible=false;G.sc.add(gi.g);
  for(let i=0;i<NMINI;i++){const r=window.drRexNew(G.T);r.g.scale.setScalar(1.05);r.g.rotation.y=Math.PI;r.g.visible=false;G.sc.add(r.g);minis.push({r,g:r.g,on:false,l:1,z:0,hit:false,sp:14})}}
 const w0=performance.now(),iv=setInterval(()=>{if(gi.ready||performance.now()-w0>8000){clearInterval(iv);pend=false;if(!gi.ready){F.stop();return}empieza()}},150);
 function empieza(){F.on=true;state="in";hp=max=cfg.hp;bar.style.display="block";gi.g.visible=true;gi.g.position.set(0,0,100);gi.g.rotation.set(0,Math.PI,0);
  setBar("🦖 Tiranosaurio Rex · <span style='color:#fff'>recoge los objetos de todos los mundos</span>",1);
  toast("🦖 ¡EL TIRANOSAURIO REX! La pelea final. Esquiva a sus crías y recoge los objetos de todos los mundos",3.8);
  last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}};
F.stop=function(){const was=F.on||pend;F.on=false;pend=false;state="off";for(const s of shots)if(s.m.parent)s.m.parent.remove(s.m);shots=[];
 if(gi){gi.g.visible=false;gi.g.rotation.set(0,Math.PI,0)}for(const r of minis){r.on=false;r.g.visible=false}for(const k of rocks){k.on=false;k.m.visible=false}for(const w of warns){w.on=false;w.m.visible=false}for(const f of fx){f.on=false;f.s.visible=false}
 limpiaItems();if(bar)bar.style.display="none";if(was&&window.drPteroBoss)window.drPteroBoss.on=false};
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!F.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
 if(G.state!=="play"&&G.state!=="ready"){F.stop();return}
 if(G.paused){d0=A.dist();return}
 const d=A.dist();let ds=d0==null?0:d-d0;d0=d;if(!(ds>=0&&ds<8))ds=0;step(dt,ds,G,A)}
const pelea=()=>state==="fight";
function caeRoca(G,l){let k=rocks.find(x=>!x.on);if(!k){if(rocks.length>=4)return;const m=new G.T.Mesh(M.geo.roc,M.mt.roca);m.frustumCulled=false;G.sc.add(m);k={m,on:false};rocks.push(k)}
 let w=warns.find(x=>!x.on);if(!w){const m=new G.T.Mesh(M.geo.anillo,new G.T.MeshBasicMaterial({color:0xff3a10,transparent:true,opacity:.8,depthWrite:false,side:G.T.DoubleSide}));m.frustumCulled=false;G.sc.add(m);w={m,on:false};warns.push(w)}
 k.on=true;k.l=l;k.t=0;k.z=10+Math.random()*4;k.hit=false;k.m.visible=true;k.m.scale.setScalar(1);w.on=true;w.m.visible=true;k.w=w}
function step(dt,ds,G,A){t+=dt;stT+=dt;const g=gi.g;
 /* el gigante: mandíbula abierta al rugir; la carrera mueve las patas en su sitio */
 roar=Math.max(0,roar-dt);const open=roar>0?1:(.25+.2*Math.sin(t*3));
 if(state!=="dead")gi.anim(t*(enojo?13:9),open);
 if(state==="in"){const k=Math.min(1,stT/3.6),e=1-(1-k)*(1-k);g.position.set(0,0,100-(100-ZC)*e);if(k>=1){state="fight";stT=0;atkT=2.4;egT=.6;gT=7;rkT=cfg.rock;roar=1.4;lastTipo=null}}
 else if(state==="fight"){
  g.position.set(Math.sin(t*.5)*1.4,0,ZCv+Math.sin(t*.7)*1.2);g.rotation.y=Math.PI+Math.sin(t*.5)*.08;g.rotation.z=hit>0?Math.sin(hit*40)*.03:0;
  atkT-=dt;if(atkT<=0){atkT=cfg.gap*(enojo?.55:1)*(.85+Math.random()*.3);roar=.7;lanzaMini(G,A)}
  rkT-=dt;if(rkT<=0){rkT=cfg.rock*(enojo?.7:1);const lib=libres(10);const l=lib.length?lib[Math.floor(Math.random()*lib.length)]:-1;if(l>=0&&lib.length>=2)caeRoca(G,l)}
  egT-=dt;if(egT<=0){egT=cfg.egg;vestir(A.put2("bone",Math.floor(Math.random()*3),70,.9),tipoAzar(false))}
  gT-=dt;if(gT<=0){gT=10+Math.random()*4;vestir(A.put2("gbone",Math.floor(Math.random()*3),70,1),tipoAzar(true))}
  if(enojo&&Math.random()<dt*6)chispa(G,{x:g.position.x,y:GS*2.4,z:g.position.z-1},0xff3010,1);
  if(stT>130){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El T-Rex se fue rugiendo. ¡Vuelve a intentarlo!",2.6);g.rotation.y=0}}
 else if(state==="dead"){const k=Math.min(1,stT/2.2);g.rotation.z=k*1.45;g.position.y=-k*1.2;g.position.x+=dt*.4;if(stT<2.6&&Math.random()<dt*16)chispa(G,{x:g.position.x,y:1+Math.random()*3,z:g.position.z-2},0xc8b890,1,"humo");
  if(stT>4.6)F.stop()}
 else if(state==="flee"){g.position.z+=dt*(ds/Math.max(dt,1e-3)+10);if(stT>3)F.stop()}
 if(hit>0)hit-=dt;
 /* objetos lanzados al gigante */
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.62;const k=Math.min(1,s.t),tp=g.position,hy=GS*1.9;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(tp.y+hy-s.y0)*k+Math.sin(k*Math.PI)*2.8,s.z0+(tp.z-2-s.z0)*k);s.m.rotation.z+=dt*9;s.m.rotation.y+=dt*5;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(pelea()){const T0=TIPOS[s.tipo];hp-=s.d;hit=.45;roar=.5;setBar("🦖 Tiranosaurio Rex · <span style='color:#fff'>"+T0.n+" −"+s.d+"</span>",hp/max);
   const p={x:tp.x,y:tp.y+hy,z:tp.z-2.5};chispa(G,p,T0.c,10);chispa(G,p,0xffffff,3);
   if(!enojo&&hp<=max/2){enojo=true;roar=2;toast("😡 ¡El T-Rex se enfurece! Vienen más crías, más seguidas y a veces de a dos carriles",3.2)}
   if(hp<=0)win(G)}}}
 /* crías de T-Rex: vienen de frente (hay que cambiar de carril) */
 for(const r of minis){if(!r.on)continue;r.z-=ds+r.sp*dt;r.g.position.set(LANES[r.l],0,r.z);
  r.r.anim(t*11+r.l*2,.55+.45*Math.sin(t*4+r.l));
  if(!r.hit&&r.z<1.3&&r.z>-1.4&&Math.abs(LANES[r.l]-A.px())<1.3){r.hit=true;try{A.hurt(null,"una cría de T-Rex|cambia de carril")}catch(e){}}
  if(r.z<-10){r.on=false;r.g.visible=false}}
 /* rocas del cielo */
 for(const k of rocks){if(!k.on)continue;k.t+=dt;k.z-=ds;const tx=LANES[k.l];
  if(k.w){k.w.m.position.set(tx,.2,k.z);const s=.5+.8*Math.min(1,k.t/1.1);k.w.m.scale.set(s,1,s);k.w.m.material.opacity=.4+.4*Math.abs(Math.sin(t*10))}
  const f=Math.min(1,k.t/1.1);k.m.position.set(tx,24*(1-f*f)+.9,k.z);k.m.rotation.x+=dt*4;
  if(k.t>=1.1&&!k.hit){k.hit=true;chispa(G,{x:tx,y:.8,z:k.z},0xb0a090,6,"humo");if(Math.abs(k.z)<1.3&&Math.abs(LANES[k.l]-A.px())<1.3){try{A.hurt(null,"una roca del cielo|sal del círculo")}catch(e){}}}
  if(k.t>1.1&&k.w){k.w.on=false;k.w.m.visible=false;k.w=null}
  if(k.t>2.6||k.z<-9){k.on=false;k.m.visible=false;if(k.w){k.w.on=false;k.w.m.visible=false}}}
 for(const f of fx){if(!f.on)continue;f.t+=dt;const k=f.t/f.life;if(k>=1){f.on=false;f.s.visible=false;continue}
  f.s.position.x+=f.v.x*dt;f.s.position.y+=f.v.y*dt;f.s.position.z+=f.v.z*dt-ds;if(!f.humo)f.v.y-=14*dt;
  f.s.scale.setScalar(f.s0*(f.humo?1+k*1.4:1-k*.5));f.s.material.opacity=(f.humo?.7:1)*(1-k)}
}
function win(G){state="dead";stT=0;roar=0;for(const r of minis){r.on=false;r.g.visible=false}for(const k of rocks){k.on=false;k.m.visible=false;if(k.w){k.w.on=false;k.w.m.visible=false}}limpiaItems();
 setBar("🦖 Tiranosaurio Rex · <span style='color:#fff'>¡Vencido!</span>",0);
 try{window.drBossEsc&&window.drBossEsc()}catch(e){}const PR=Object.assign({monedas:150,oro:1},((window.DR_CFG||{}).economia||{}).jefePremio);let primera=true;try{primera=!window.drFinalWin||window.drFinalWin()!==false}catch(e){}
 setTimeout(()=>toast("🏆 ¡VENCISTE AL TIRANOSAURIO REX! "+(primera?"Eres el campeón de Dino Run. +1000 monedas y +5 huevos dorados":"Sigues siendo el campeón de Dino Run. +"+PR.monedas+" monedas y +"+PR.oro+(PR.oro===1?" huevo dorado":" huevos dorados")),4.5),2600)}
/* ---------- pruebas ---------- */
F.prueba=()=>{F.stop();F.start()};
F.estado=()=>({on:F.on,state,hp,max,enojo,crias:minis.filter(r=>r.on).map(r=>[r.l,Math.round(r.z)]),rocas:rocks.filter(k=>k.on).length,tiros:shots.length,listo:F.listo()});
F.golpe=(n,tipo)=>{for(let i=0;i<(n||1);i++)window.drBoneGot&&window.drBoneGot(false,{m:{userData:{fnTipo:tipo||"agua"}}})};
F.dbg=()=>{if(!gi)return null;const T=window.drGet().T,b=new T.Box3().setFromObject(gi.g);return{vis:gi.g.visible,pos:gi.g.position.toArray(),sc:gi.g.scale.toArray(),box:[b.min.toArray(),b.max.toArray()],ready:gi.ready,par:!!gi.g.parent}};
F.dbg2=()=>{const o=[];gi.g.traverse(m=>{if(m.isMesh||m.isSkinnedMesh)o.push({n:m.name,sk:!!m.isSkinnedMesh,vis:m.visible,mat:[].concat(m.material).map(x=>({t:x.type,op:x.opacity,tr:x.transparent,v:x.visible,dw:x.depthWrite,side:x.side,col:x.color&&x.color.getHexString()})),cnt:m.geometry.attributes.position.count,lay:m.layers.mask})});return{o,lay:gi.g.layers.mask,rootvis:gi.root&&gi.root.visible}};
F.enojar=()=>{if(pelea()&&!enojo){hp=Math.min(hp,max/2);enojo=true;roar=2}};
/* ---------- enganches: objeto recogido, parar ---------- */
const iv=setInterval(()=>{const B=window.drPteroBoss;if(!B||!window.drBoneGot)return;clearInterval(iv);
 const bone0=window.drBoneGot,sp0=B.stop;
 window.drBoneGot=function(strong,o){if(!F.on)return bone0.apply(this,arguments);if(!pelea())return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
  const tipo=(o&&o.m&&o.m.userData&&o.m.userData.fnTipo)||(strong?"oro":"agua"),T0=TIPOS[tipo]||TIPOS.agua;
  const m=M.mk[tipo]();m.position.set(A.px(),1.4,0);G.sc.add(m);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:T0.d,tipo})};
 B.stop=function(){if(F.on||pend){F.stop();return}return sp0.apply(this,arguments)}},400);
})();
