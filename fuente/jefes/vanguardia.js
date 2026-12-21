/* ===== VANGUARDIA DEL JEFE (todos los mundos) =====
   Estructura uniforme de cada mundo (21-dic, pedido del usuario):
     1) VANGUARDIA: atacantes de frente = versiones en miniatura del jefe de ese mundo, hechos BOLITA, que ruedan por los carriles
        hacia Alan (este archivo). Se esquivan cambiando de carril o saltando; siempre queda un carril libre. No se vencen: se esquivan.
     2) Los 3 mini jefes del mundo (cada uno se vence con el elemento de ese mundo).
     3) El jefe real, bastante más grande que los mini.
   Este módulo corre ANTES de todo eso: mejoras_inmodule.js llama a drVanguardia.run(posición, arranca) y, cuando pasa el último atacante,
   se llama a "arranca" (el start del jefe de siempre). Reusa las mallas de los modelos pequeños que ya van en el juego (sin modelos nuevos).
   Pruebas: drVanguardia.prueba() (empieza ya, al terminar solo avisa), drVanguardia.estado(). */
(function(){
const LANES=[2.4,0,-2.4];
/* por posición de mundo: modelo pequeño, diámetro de la bolita, color del aura y textos */
const W={
 0:{id:"drColosoMiniGLB",d:2.5,glow:"255,150,40",n:"Colosos de lava pequeños",e:"🌋"},
 1:{id:"drJefeFinalGLB",d:2.7,glow:"255,120,30",n:"pterodáctilos de fuego pequeños",e:"🔥"},
 2:{id:"drArbolChicoGLB",d:2.5,glow:"120,220,90",n:"arbolitos guardianes",e:"🌳"},
 3:{id:"drGolemAguaMiniGLB",d:2.5,glow:"80,180,255",n:"golems de agua pequeños",e:"💧"},
 4:{id:"drGolemMiniGLB",d:2.5,glow:"255,220,150",n:"guardianes de roca pequeños",e:"🪨"}};
const CFG={easy:{n:6,gap:1.9,vz:12},medium:{n:8,gap:1.6,vz:15},hard:{n:10,gap:1.3,vz:18},extreme:{n:12,gap:1.05,vz:21}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const V={on:false};window.drVanguardia=V;
const TPL={};let pool=[],glowT=null,bar=null,fillEl=null,txtEl=null,pend=false,state="off",stT=0,t=0,last=0,raf=0,d0=null,cfg=CFG.easy,w=null,cb=null,pos=0,nSp=0,spT=0,hits=0,B=null;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return(window.drB64?window.drB64(el.textContent.trim()):Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0))).buffer};
function parse(id){const GL=window.GLTFLoaderLocal,bin=b64(id);if(!GL||!bin)return Promise.reject("sin "+id);return new Promise((r,j)=>{try{new GL().parse(bin,"",r,j)}catch(e){j(e)}})}
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
/* plantilla: las mallas del modelo en su pose de reposo (sin esqueleto, sin animar), centradas y escaladas al diámetro de la bolita */
function plantilla(T,pos){const c=W[pos];if(!c)return Promise.reject("sin mundo");if(TPL[c.id])return Promise.resolve(TPL[c.id]);if(plantilla.p&&plantilla.p[c.id])return plantilla.p[c.id];
 plantilla.p=plantilla.p||{};
 return plantilla.p[c.id]=parse(c.id).then(gl=>{const m=gl.scene;m.updateMatrixWorld(true);const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  const parts=[];m.traverse(o=>{if(o.isMesh){const mt=o.material;if(mt){mt.side=T.DoubleSide}parts.push({g:o.geometry,m:mt,mx:o.matrixWorld.clone()})}});
  const s=c.d/Math.max(sz.x,sz.y,sz.z,.01);TPL[c.id]={parts,ctr,s};return TPL[c.id]})}
function glowTex(T){if(glowT)return glowT;const cv=document.createElement("canvas");cv.width=cv.height=64;const x=cv.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,.55)");g.addColorStop(.45,"rgba(255,255,255,.22)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);glowT=new T.CanvasTexture(cv);if(T.SRGBColorSpace)glowT.colorSpace=T.SRGBColorSpace;return glowT}
function mkBall(T,tp,c){const g=new T.Group,rol=new T.Group,piv=new T.Group;
 for(const p of tp.parts){const me=new T.Mesh(p.g,p.m);me.matrixAutoUpdate=false;me.matrix.copy(p.mx);me.frustumCulled=false;me.castShadow=false;piv.add(me)}
 piv.position.set(-tp.ctr.x,-tp.ctr.y,-tp.ctr.z);const sc=new T.Group;sc.add(piv);sc.scale.setScalar(tp.s);rol.add(sc);g.add(rol);
 const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex(T),color:new T.Color("rgb("+c.glow+")"),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));sp.scale.setScalar(c.d*1.9);sp.frustumCulled=false;g.add(sp);
 g.visible=false;return{g,rol,sp,tp,on:false,l:1,z:0,hit:false,ph:0}}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drVgBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(72vw,300px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#fff0c8;text-shadow:0 1px 2px #000;text-align:center;display:none}#drVgBar .bk{height:14px;border:2px solid #3a2a10;border-radius:10px;background:#1a1208cc;overflow:hidden;margin-top:2px}#drVgBar .bf{height:100%;background:linear-gradient(90deg,#ffe27a,#ff9a3a);transition:width .25s}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drVgBar";bar.innerHTML='<div class="tt"></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf");txtEl=bar.querySelector(".tt")}
const setBar=()=>{if(!bar)return;const left=Math.max(0,cfg.n-nSp)+pool.filter(b=>b.on).length;txtEl.innerHTML=w.e+" Vanguardia · esquiva a los "+w.n+" <span style=\"opacity:.85\">("+left+")</span>";fillEl.style.width=Math.max(0,Math.min(1,1-left/cfg.n))*100+"%"};
/* ---------- empezar / terminar ---------- */
V.run=function(p,fn){if(V.on||pend)return true;if(window.drVanguardiaOff)return false;const c=W[p];const G=window.drGet&&window.drGet();if(!c||!G||!window.GLTFLoaderLocal||!document.getElementById(c.id))return false;
 w=c;pos=p;cb=fn;cfg=CFG[dif()]||CFG.easy;pend=true;B=window.drPteroBoss;if(B)B.on=true; /* el resto del juego sabe que hay jefe (sin meteoritos ni T-Rex de frente) */
 mkBar();plantilla(G.T,p).then(tp=>{pend=false;while(pool.length<4){const b=mkBall(G.T,tp,c);G.sc.add(b.g);pool.push(b)}
  for(const b of pool){b.on=false;b.g.visible=false;b.sp.material.color.set("rgb("+c.glow+")");/* partes del mundo actual */ rehacer(b,tp,G.T)}
  V.on=true;state="run";stT=0;t=0;nSp=0;spT=1.4;hits=0;d0=null;bar.style.display="block";setBar();
  toast(c.e+" ¡Atacantes de frente! Los "+c.n+" llegan rodando hechos bolita. ¡Cambia de carril o salta!",3.2);
  last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}).catch(e=>{pend=false;console.warn("vanguardia",e);fin(true)});
 return true};
/* cambia las mallas de una bolita si el mundo cambió (las bolitas se reciclan entre carreras) */
function rehacer(b,tp,T){if(b.tp===tp)return;b.tp=tp;const sc=b.rol.children[0],piv=sc.children[0];while(piv.children.length)piv.remove(piv.children[0]);
 for(const p of tp.parts){const me=new T.Mesh(p.g,p.m);me.matrixAutoUpdate=false;me.matrix.copy(p.mx);me.frustumCulled=false;me.castShadow=false;piv.add(me)}
 piv.position.set(-tp.ctr.x,-tp.ctr.y,-tp.ctr.z);sc.scale.setScalar(tp.s)}
function limpia(){for(const b of pool){b.on=false;b.g.visible=false}if(bar)bar.style.display="none";V.on=false;state="off"}
function fin(sinCb){const f=cb;cb=null;const was=V.on||pend;limpia();pend=false;if(B)B.on=false;if(sinCb&&f){try{f()}catch(e){console.warn(e)}}return was}
V.stop=function(){cb=null;return fin(false)};
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!V.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A)return;
 if(G.state!=="play"&&G.state!=="ready"){V.stop();return}
 if(G.paused){d0=A.dist();return}
 const d=A.dist();let ds=d0==null?0:d-d0;d0=d;if(!(ds>=0&&ds<8))ds=0;step(dt,ds,G,A)}
/* carril de la siguiente bolita: nunca más de 2 carriles ocupados a la vez en la zona de choque (siempre uno libre) */
function carril(A){const oc=new Set;for(const b of pool)if(b.on&&b.z>-3&&b.z<60)oc.add(b.l);const libres=[0,1,2].filter(l=>{const s=new Set(oc);s.add(l);return s.size<3});if(!libres.length)return -1;
 const me=A.lane();if(libres.includes(me)&&Math.random()<.5)return me;return libres[Math.floor(Math.random()*libres.length)]}
function step(dt,ds,G,A){t+=dt;stT+=dt;
 if(state==="run"){spT-=dt;if(nSp<cfg.n&&spT<=0){const l=carril(A);if(l>=0){const b=pool.find(x=>!x.on);if(b){nSp++;spT=cfg.gap*(.85+Math.random()*.3);b.on=true;b.l=l;b.z=78;b.hit=false;b.ph=Math.random()*6;b.g.visible=true;b.g.position.set(LANES[l],1.15,78);setBar()}else spT=.3}else spT=.4}
  if(nSp>=cfg.n&&!pool.some(b=>b.on)){state="fin";stT=0;toast(w.e+" ¡Esquivaste a la vanguardia! Ahora vienen los guardianes...",2.6)}}
 else if(state==="fin"){if(stT>2.4){const f=cb;cb=null;limpia();if(B)B.on=false;try{f&&f()}catch(e){console.warn(e)}return}}
 const px=A.px(),py=A.py?A.py():0;
 for(const b of pool){if(!b.on)continue;b.z-=ds+cfg.vz*dt;const g=b.g;g.position.set(LANES[b.l],1.15+Math.abs(Math.sin((t+b.ph)*5))*.18,b.z);
  b.rol.rotation.x-=dt*(5+cfg.vz*.12); /* rueda hacia Alan */b.sp.material.opacity=.8+.2*Math.sin((t+b.ph)*17);
  if(!b.hit&&Math.abs(b.z)<1.1&&Math.abs(LANES[b.l]-px)<1.15&&py<1.35){b.hit=true;hits++;try{A.hurt(null)}catch(e){}}
  if(b.z<-6){b.on=false;g.visible=false;setBar()}}}
/* ---------- pruebas ---------- */
V.prueba=()=>{V.stop();const G=window.drGet&&window.drGet();return V.run(window.drPos|0,()=>toast("Fin de la vanguardia (prueba)",2))};
V.estado=()=>({on:V.on,pend,state,lanzados:nSp,de:cfg.n,activas:pool.filter(b=>b.on).map(b=>({l:b.l,z:Math.round(b.z)})),golpes:hits});
/* ---------- enganches ---------- */
const iv=setInterval(()=>{const R=window.drReviveReset;if(!R||!window.drPteroBoss)return;clearInterval(iv);
 window.drReviveReset=function(){try{V.stop()}catch(e){}return R.apply(this,arguments)};
 /* precarga de la plantilla del mundo en que estás (sin tirón al aparecer) */
 const pre=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal)return;const p=window.drPos|0,c=W[p];if(!c||TPL[c.id]||!document.getElementById(c.id))return;
  plantilla(G.T,p).catch(()=>{})},2500)},500);
})();
