/* ===== ATACANTES DE CADA MUNDO (secuaces del jefe) =====
   Secuencia de cada mundo (23-dic, pedido del usuario):
     1) ELEMENTOS DE LA PISTA: obstáculos y premios de siempre.
     2) ATACANTES (este archivo): los secuaces del jefe de ese mundo vienen DE FRENTE CORRIENDO hacia el jugador, con su animación
        (ya no hechos bolita). Primero sueltos durante la carrera ("pista") y, al llegar a los metros del jefe, en una oleada seguida.
        No se vencen: se esquivan. Los que corren se esquivan cambiando de carril (24-dic: miden casi lo mismo que los arcos, ya no se saltan); los que vuelan (pterodáctilos) se pasan agachado o por otro carril.
     3) LOS 3 DESAFÍOS: los 3 mini jefes, cada uno se vence con el elemento de ese mundo.
     4) EL JEFE.
   mejoras_inmodule.js llama a drVanguardia.run(posición, arranca) en los metros del jefe y, cuando pasa el último atacante, se llama a
   "arranca" (los 3 desafíos y el jefe). Usa los modelos pequeños que ya van en el juego, con su esqueleto.
   Justicia: al elegir carril se calcula qué obstáculos habrá donde se crucen con el jugador; siempre queda un carril libre.
   24-dic (pedido del dueño): se distinguen de lejos (más grandes, contorno de color y borde de luz) pero NUNCA son más altos que los arcos (5,1 m):
     al llegar a un arco se barren por debajo y siguen corriendo; los demás obstáculos los saltan.
   Pruebas: drVanguardia.prueba() (oleada ya), drVanguardia.suelto(n) (n atacantes sueltos ya), drVanguardia.estado(). */
(function(){
const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4]/* el MISMO arreglo del juego: en el teléfono los carriles se ensanchan (≈3,56) */;
/* por posición de mundo: modelo, h = alto en metros (d = envergadura en los que vuelan), animación y su ritmo, color del polvo, si vuela b = color del contorno y tinte = multiplica su color (el de Cerro Guido se perdía entre las piedras) */
const W={
 0:{id:"drColosoMiniGLB",h:4.4,b:0xffe03a,clip:"Avanzar",v:1.5,polvo:"255,150,70",n:"Colosos pequeños",u:"un Coloso pequeño|cambia de carril",e:"🌋"},
 1:{id:"drJefeFinalGLB",d:5,b:0xc41208,clip:"Aleteo",v:1.5,vuela:1,polvo:"255,150,60",n:"pterodáctilos de fuego",u:"un pterodáctilo de fuego|agáchate",e:"🔥"},
 2:{id:"drArbolChicoGLB",h:4.5,b:0xf4ff52,clip:"Correr",v:1.1,polvo:"150,140,130",n:"arbolitos guardianes",u:"un arbolito guardián|cambia de carril",e:"🌳"},
 3:{id:"drGolemAguaMiniGLB",h:4.4,b:0xffffff,clip:"Avanzar",v:1.5,polvo:"190,230,255",n:"golems de agua",u:"un golem de agua|cambia de carril",e:"💧"},
 4:{id:"drGolemMiniGLB",h:4.5,b:0xff6a10,tinte:[1.15,.62,.34],clip:"Correr",v:1.1,polvo:"205,180,140",n:"guardianes de roca",u:"un guardián de roca|cambia de carril",e:"🪨"}};
/* n, gap, vz: oleada antes de los 3 desafíos · cada: segundos entre atacantes sueltos · par: probabilidad de que vengan de a dos */
const CFG={easy:{n:6,gap:1.9,vz:9,cada:[13,19],par:0},medium:{n:8,gap:1.6,vz:11,cada:[10,15],par:.2},hard:{n:10,gap:1.3,vz:13,cada:[8,12],par:.4},extreme:{n:12,gap:1.05,vz:15,cada:[6,10],par:.55}};
const ANCHO=4.2,/* tope de ancho: no se mete en el carril del lado */NMAX=4,Z0=78,DURO=["log","boulder","stump","anky","vine"];
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const V={on:false};window.drVanguardia=V;
const MOD={};let pool=[],puffs=[],sombra=null,aviso=null,polvoT=null,bar=null,fillEl=null,txtEl=null,pend=false,state="off",stT=0,t=0,last=0,raf=0,d0=null,cfg=CFG.easy,w=null,cb=null,nSp=0,spT=0,hits=0,B=null;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return(window.drB64?window.drB64(el.textContent.trim()):Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0))).buffer};
function parse(id){const GL=window.GLTFLoaderLocal,bin=b64(id);if(!GL||!bin)return Promise.reject("sin "+id);return new Promise((r,j)=>{try{new GL().parse(bin,"",r,j)}catch(e){j(e)}})}
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
function modelo(T,p){const c=W[p];if(!c)return Promise.reject("sin mundo");const m=MOD[c.id];if(m)return m.p;
 const k=MOD[c.id]={};return k.p=parse(c.id).then(gl=>{const m=gl.scene;m.updateMatrixWorld(true);const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  k.sc=m;k.clip=gl.animations.find(a=>a.name===c.clip)||gl.animations[0];k.s=c.h?Math.min(c.h/Math.max(sz.y,.01),ANCHO/Math.max(sz.x,.01)):c.d/Math.max(sz.x,sz.y,sz.z,.01);k.alto=sz.y*k.s;k.fondo=sz.z*k.s;k.an=Math.max(sz.x,sz.z)*k.s;const vis=new Set;m.traverse(o=>{if(o.isMesh)for(const x of[].concat(o.material))if(!vis.has(x)){vis.add(x);if(c.tinte&&x.color)x.color.setRGB(x.color.r*c.tinte[0],x.color.g*c.tinte[1],x.color.b*c.tinte[2]);window.drBorde(x,c.b,.3)}});k.off=new T.Vector3(-ctr.x,c.vuela?-ctr.y:-bx.min.y,-ctr.z);k.c=c;return k})}
/* copia del modelo con esqueleto propio (comparte geometría y materiales: no gasta más memoria de video) */
function copia(src){const c=src.clone(true),M=new Map;(function par(a,b){M.set(a,b);for(let i=0;i<a.children.length;i++)par(a.children[i],b.children[i])})(src,c);
 src.traverse(a=>{if(!a.isSkinnedMesh)return;const b=M.get(a);b.skeleton=a.skeleton.clone();b.skeleton.bones=a.skeleton.bones.map(x=>M.get(x));b.bindMatrix.copy(a.bindMatrix);b.bind(b.skeleton,b.bindMatrix)});return c}
/* copia para los mini jefes: mismo modelo del jefe con materiales propios (comparte geometría y texturas) y un tinte opcional */
window.drCopiaJefe=(src,c)=>{const m=copia(src),H=new Map;m.traverse(o=>{if(!o.isMesh||!o.material)return;const f=x=>{if(!H.has(x)){const y=x.clone();if(c&&y.color){y.color.r*=c[0];y.color.g*=c[1];y.color.b*=c[2]}H.set(x,y)}return H.get(x)};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)});return m};
/* ---------- que se distingan (24-dic) ----------
   drBorde: borde de luz de un color en la silueta (en el mismo material: ningún dibujo extra). contorno: línea de color alrededor de los atacantes; va 1,6 m más atrás para que solo asome por la silueta. */
window.drBorde=(mt,color,fuerza)=>{if(!mt||!mt.isMeshStandardMaterial&&!mt.isMeshLambertMaterial)return;const n=v=>((v&255)/255)**2.2,C=[n(color>>16),n(color>>8),n(color)].map(v=>(v*(fuerza||1)*2).toFixed(3)).join(",");
 mt.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{float f=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vec3("+C+")*f*f*f+diffuseColor.rgb*.12;}")};mt.customProgramCacheKey=()=>"drBorde"+C;mt.needsUpdate=true};
const LIN={};
function contorno(T,o,color){const g=o.geometry;if((g.index?g.index.count:g.attributes.position.count)<900||!g.attributes.normal)return;/* ojos y dientes no llevan */
 let mt=LIN[color];if(!mt){mt=LIN[color]=new T.MeshBasicMaterial({color,side:T.BackSide,toneMapped:false});mt.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nmvPosition.xy+=normalize(transformedNormal).xy*(.05-.003*mvPosition.z);mvPosition.xyz*=1.-1.6/mvPosition.z;gl_Position=projectionMatrix*mvPosition;")};mt.customProgramCacheKey=()=>"drContorno"}
 const m=new T.SkinnedMesh(g,mt);m.bindMode=o.bindMode;m.bind(o.skeleton,o.bindMatrix);m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.frustumCulled=false;m.castShadow=false;o.parent.add(m)}
/* cuánto hay que agacharse por un arco cerca de (x,z): 0 nada, 1 justo debajo */
window.drBajoArco=(x,z,largo,ancho)=>{const G=window.drGet&&window.drGet();let k=0;for(const o of G&&G.pools.vine||[]){if(!o.on||Math.abs(o.baseX-x)>(ancho||1))continue;const d=Math.abs(o.z-z);if(d<largo)k=Math.max(k,Math.min(1,(largo-d)/(largo*.55)))}return k*k*(3-2*k)};
const lienzo=(T,n,f)=>{const cv=document.createElement("canvas");cv.width=cv.height=n;f(cv.getContext("2d"));const x=new T.CanvasTexture(cv);if(T.SRGBColorSpace)x.colorSpace=T.SRGBColorSpace;return x};
function piezas(T){if(sombra)return;const rad=(a,b)=>x=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,64,64)};
 sombra={g:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m:new T.MeshBasicMaterial({map:lienzo(T,64,rad("rgba(20,14,10,.62)","rgba(20,14,10,0)")),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})};
 polvoT=lienzo(T,64,rad("rgba(255,255,255,.8)","rgba(255,255,255,0)"));
 aviso=lienzo(T,96,x=>{x.translate(48,48);x.beginPath();x.moveTo(0,-42);x.lineTo(43,36);x.lineTo(-43,36);x.closePath();x.lineJoin="round";x.lineWidth=9;x.strokeStyle="#3a1206";x.stroke();x.fillStyle="#ffce2e";x.fill();x.fillStyle="#3a1206";x.font="900 60px 'Trebuchet MS',sans-serif";x.textAlign="center";x.fillText("!",0,30)})}
function crear(T,k){piezas(T);const g=new T.Group,c=k.c,m=copia(k.sc),piv=new T.Group;m.position.add(k.off);piv.add(m);piv.scale.setScalar(k.s);piv.rotation.y=Math.PI;/* mira al jugador */g.add(piv);
 const pieles=[];m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;if(o.isSkinnedMesh)pieles.push(o)}});
 for(const o of pieles)contorno(T,o,c.b);
 const so=new T.Mesh(sombra.g,sombra.m);so.scale.set(k.an*1.05,1,k.an*.8);so.renderOrder=2;so.frustumCulled=false;g.add(so);
 const av=new T.Sprite(new T.SpriteMaterial({map:aviso,transparent:true,depthWrite:false,fog:false}));av.scale.setScalar(2.3);av.frustumCulled=false;g.add(av);
 const mix=new T.AnimationMixer(m),a=mix.clipAction(k.clip);a.play();g.visible=false;return{g,piv,so,av,mix,a,k,on:false,l:1,z:0,y:0,hit:false,ph:0,pt:0,aire:false}}
/* deja listos los atacantes del mundo p (los de otro mundo se sueltan) */
function preparar(G,p){return modelo(G.T,p).then(k=>{for(const b of pool.filter(b=>b.k!==k)){if(b.g.parent)b.g.parent.remove(b.g);b.mix.stopAllAction()}pool=pool.filter(b=>b.k===k);
  while(pool.length<NMAX){const b=crear(G.T,k);G.sc.add(b.g);pool.push(b)}
  while(puffs.length<14){const s=new G.T.Sprite(new G.T.SpriteMaterial({map:polvoT,transparent:true,depthWrite:false,opacity:0}));s.visible=false;s.frustumCulled=false;G.sc.add(s);puffs.push({s,t:9})}
  for(const q of puffs)q.s.material.color.set("rgb("+k.c.polvo+")");return k})}
function puff(x,y,z,e){const q=puffs.find(q=>q.t>=.55);if(!q)return;q.t=0;q.e=e;q.s.visible=true;q.s.position.set(x+(Math.random()-.5)*.8,y,z)}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drVgBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(72vw,300px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#fff0c8;text-shadow:0 1px 2px #000;text-align:center;display:none}#drVgBar .bk{height:14px;border:2px solid #3a2a10;border-radius:10px;background:#1a1208cc;overflow:hidden;margin-top:2px}#drVgBar .bf{height:100%;background:linear-gradient(90deg,#ffe27a,#ff9a3a);transition:width .25s}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drVgBar";bar.innerHTML='<div class="tt"></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf");txtEl=bar.querySelector(".tt")}
const setBar=()=>{if(!bar||!V.on)return;const left=Math.max(0,cfg.n-nSp)+pool.filter(b=>b.on).length;txtEl.innerHTML=w.e+" Esquiva a los "+w.n+" <span style=\"opacity:.85\">("+left+")</span>";fillEl.style.width=Math.max(0,Math.min(1,1-left/cfg.n))*100+"%"};
const COMO=()=>w.vuela?"¡Agáchate o cambia de carril!":"¡Cambia de carril!";
/* ---------- oleada antes de los 3 desafíos ---------- */
V.run=function(p,fn){if(V.on||pend)return true;if(window.drVanguardiaOff)return false;const c=W[p];const G=window.drGet&&window.drGet();if(!c||!G||!window.GLTFLoaderLocal||!document.getElementById(c.id))return false;
 w=c;cb=fn;cfg=CFG[dif()]||CFG.easy;pend=true;B=window.drPteroBoss;if(B)B.on=true; /* el resto del juego sabe que hay jefe (sin meteoritos) */
 mkBar();preparar(G,p).then(()=>{if(!pend)return;pend=false;V.on=true;state="run";stT=0;nSp=0;spT=1.4;hits=0;bar.style.display="block";setBar();
  toast(c.e+" ¡Atacan los "+c.n+"! Vienen de frente. "+COMO(),3.2);arrancar()}).catch(e=>{pend=false;console.warn("atacantes",e);fin(true)});
 return true};
function arrancar(){if(!raf){last=performance.now();d0=null;raf=requestAnimationFrame(loop)}}
function limpia(){for(const b of pool){b.on=false;b.g.visible=false}for(const q of puffs){q.t=9;q.s.visible=false}if(bar)bar.style.display="none";V.on=false;state="off";cola=0}
function fin(sinCb){const f=cb;cb=null;const was=V.on||pend;limpia();pend=false;if(was&&B)B.on=false;if(sinCb&&f){try{f()}catch(e){console.warn(e)}}return was}
V.stop=function(){cb=null;return fin(false)};
/* ---------- atacantes sueltos durante la carrera ---------- */
let cola=0,esp=8,primera=true;
const entre=()=>["drColoso","drGolemAgua","drArbolBoss","drGolemBoss","drJefeFinal"].some(k=>{const J=window[k];return J&&J.entre&&J.entre()});
function vigila(){const G=window.drGet&&window.drGet(),A=window.drBossAPI,S=window.drBossState&&window.drBossState();if(!G||!A||!S||window.drVanguardiaOff)return;
 if(G.state!=="play"){if(G.state!=="ready"){primera=true;esp=4}return}
 if(G.paused||V.on||pend)return;const p=window.drPos|0;if(!W[p]||window.drL2&&window.drL2.on)return;
 const a=(window.DR_CFG&&window.DR_CFG.economia&&window.DR_CFG.economia.jefeMetros)||[1200,1400,1600,1800,2000],J=a[p]||a[a.length-1],m=S.dist,MJ=window.drMetaJ,cerca=MJ&&MJ.activa()?MJ.casi():m>J-140;/* casi: ya solo faltan metros, y pocos */
 /* casi desde la partida; se detienen un poco antes de la oleada, con el T-Rex encima y mientras pelea un jefe. Entre un jefe y otro siguen atacando (23-dic) */
 const en=entre();B=window.drPteroBoss;if(window.drEntrada&&window.drEntrada.on)return;if(m<J*.12||S.chSt>0||(!en&&(S.bossOn||(!S.bossDone&&cerca)||B&&B.on)))return;
 const r=window.drMundos&&window.drMundos.reg;if(r&&r.fase>0)return;
 esp-=en?.6:.25;if(esp>0)return; /* entre un jefe y otro atacan más seguido */cfg=CFG[dif()]||CFG.easy;esp=cfg.cada[0]+Math.random()*(cfg.cada[1]-cfg.cada[0]);V.suelto(Math.random()<cfg.par*(m>J*.5?1:.4)?2:1)}
V.suelto=function(n){const G=window.drGet&&window.drGet(),p=window.drPos|0;if(!G||!W[p]||pend)return;cfg=CFG[dif()]||CFG.easy;preparar(G,p).then(()=>{if(V.on||pend)return;w=W[p];cola=n||1;spT=0;if(state==="off")state="pista";
  if(primera){primera=false;toast(w.e+" ¡Cuidado, un atacante de frente! "+COMO(),2.4)}arrancar()}).catch(e=>console.warn("atacantes",e))};
/* ---------- bucle ---------- */
function loop(now){raf=0;if(state==="off")return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000)*(window.drTS||1);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A)return;/* drTS: el tiempo lento también frena a los atacantes */
 if(G.state!=="play"&&G.state!=="ready"){if(V.on)V.stop();else limpia();return}
 if(G.paused){d0=A.dist();return}
 const d=A.dist();let ds=d0==null?0:d-d0;d0=d;if(!(ds>=0&&ds<8))ds=0;step(dt,ds,G,A)}
/* carril del siguiente: mira los obstáculos que estarán junto al jugador cuando se crucen y deja siempre un carril libre */
function carril(G,A){const sp=A.speed(),tc=Z0/(sp+cfg.vz),z=sp*tc,oc=new Set,mal=new Set;
 for(const k of DURO)for(const o of G.pools[k]||[]){if(!o.on)continue;const l=LANES.findIndex(x=>Math.abs(x-o.baseX)<.6);if(l<0)continue;if(Math.abs(o.z-z)<8)oc.add(l);if(k==="anky"&&o.z>z-8&&o.z<Z0)mal.add(l)}
 for(const b of pool)if(b.on&&Math.abs((b.z/(sp+cfg.vz)-tc)*sp)<11)oc.add(b.l);
 const lib=[0,1,2].filter(l=>!oc.has(l)&&new Set([...oc,l]).size<3);if(!lib.length)return -1;const bien=lib.filter(l=>!mal.has(l)),L=bien.length?bien:lib,me=A.lane();
 /* 24-dic: como ya no se saltan, si viene por el carril de Alan el de al lado tiene que estar libre */
 const sale=[me-1,me+1].some(l=>l>=0&&l<=2&&!oc.has(l));
 if(L.includes(me)&&!sale&&L.length>1)L.splice(L.indexOf(me),1);
 if(L.includes(me)&&(V.alFrente||Math.random()<.55))return me;/* alFrente: lo pide el tutorial */return L[Math.floor(Math.random()*L.length)]}
function lanza(G,A){const b=pool.find(x=>!x.on);if(!b)return false;const l=carril(G,A);if(l<0)return false;
 b.on=true;b.l=l;b.z=Z0;b.y=0;b.hit=false;b.aire=false;b.pt=0;b.ph=Math.random()*6;b.a.time=Math.random()*b.k.clip.duration;b.a.timeScale=b.k.c.v;b.g.visible=true;return true}
function step(dt,ds,G,A){t+=dt;stT+=dt;spT-=dt;
 if(state==="run"){if(nSp<cfg.n&&spT<=0){if(lanza(G,A)){nSp++;spT=cfg.gap*(.85+Math.random()*.3);setBar()}else spT=.2}
  if(nSp>=cfg.n&&!pool.some(b=>b.on)){state="fin";stT=0;toast(w.e+" ¡Los esquivaste! Ahora vienen los 3 desafíos...",2.6)}}
 else if(state==="fin"){if(stT>2.4){const f=cb;cb=null;limpia();if(B)B.on=false;try{f&&f()}catch(e){console.warn(e)}return}}
 else if(state==="pista"){if(cola>0){if(spT<=0){if(lanza(G,A)){cola--;spT=.5}else spT=.2}}else if(!pool.some(b=>b.on)){limpia();return}}
 const px=A.px(),py=A.py?A.py():0,ag=A.duck&&A.duck();
 for(const b of pool){if(!b.on)continue;b.z-=ds+cfg.vz*dt;const c=b.k.c,x=LANES[b.l];let y=0,inc=0;const ba=window.drBajoArco(x,b.z,c.vuela?7:5,1);
  if(c.vuela){const k=Math.max(0,Math.min(1,(b.z-16)/40));y=1.75+3.2*k*k*(3-2*k)+Math.sin((t+b.ph)*5)*.12;inc=.12+.3*k*(1-k)*4*.6;y+=(1-y)*ba;inc*=1-ba} /* baja planeando hasta la altura de la cabeza */
  else{for(const q of DURO)for(const o of G.pools[q]||[]){if(!o.on||q==="vine"||Math.abs(o.baseX-x)>.6)continue;const d=Math.abs(o.z-b.z);if(d<3.4)y=Math.max(y,(q==="log"?1.7:2.6)*(1-(d/3.4)*(d/3.4)))} /* salta los obstáculos que se le cruzan */
   if(b.aire&&y<.05){for(let i=0;i<3;i++)puff(x,.3,b.z,1.7)}b.aire=y>.05;b.pt-=dt;if(!b.aire&&b.pt<=0){b.pt=.16;puff(x,.22,b.z+.5,1)}}
  b.y=y;b.g.position.set(x,0,b.z);if(!c.vuela&&ba){inc=1.36*ba;y+=(b.k.fondo*.34)*ba}/* se barre con los pies por delante */
  b.piv.position.y=y;b.piv.rotation.x=inc;b.piv.scale.set(b.k.s*(c.vuela?1-.22*ba:1),b.k.s,b.k.s*(1-.34*ba));if(ba>.6&&b.pt<=.02&&!c.vuela){b.pt=.1;puff(x,.2,b.z-1,1.5)}b.a.timeScale=b.aire?c.v*.35:c.v;b.mix.update(dt);
  b.av.visible=b.z>34;b.av.position.y=(c.vuela?y+2.2:y+b.k.alto*(1-.6*ba)+1.3)+Math.sin(t*9)*.15;b.so.position.y=.07;b.so.scale.set(b.k.an*(1.05-y*.08),1,b.k.an*(.8-y*.08));
  if(!b.hit&&Math.abs(b.z)<1.1&&Math.abs(x-px)<1.15&&(c.vuela?!ag&&py<2.6:py<b.k.alto*.8)){b.hit=true;hits++;try{A.hurt(null,c.u)}catch(e){}}
  if(b.z<-7){if(!b.hit)try{window.drMetaEsq&&window.drMetaEsq()}catch(e){}b.on=false;b.g.visible=false;setBar()}}
 for(const q of puffs){if(q.t>=.55)continue;q.t+=dt;q.s.position.z-=ds;const k=q.t/.55;if(k>=1){q.t=9;q.s.visible=false;continue}q.s.position.y+=dt*.9;q.s.scale.setScalar(q.e*(.6+k*1.3));q.s.material.opacity=.55*(1-k)}}
/* ---------- pruebas ---------- */
V.prueba=()=>{V.stop();const G=window.drGet&&window.drGet();return V.run(window.drPos|0,()=>toast("Fin de los atacantes (prueba)",2))};
V.estado=()=>({on:V.on,pend,state,lanzados:nSp,de:cfg.n,activas:pool.filter(b=>b.on).map(b=>({l:b.l,z:Math.round(b.z),y:+b.y.toFixed(1)})),golpes:hits});
/* ---------- enganches ---------- */
const iv=setInterval(()=>{const R=window.drReviveReset;if(!R||!window.drPteroBoss)return;clearInterval(iv);
 window.drReviveReset=function(){try{V.stop();primera=true;esp=4}catch(e){}return R.apply(this,arguments)};
 setInterval(vigila,250);
 /* precarga de los atacantes del mundo en que estás (sin tirón al aparecer) */
 let lst=null;setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal||V.on||pend||state!=="off")return;const p=window.drPos|0,c=W[p];if(!c||lst===p||!document.getElementById(c.id))return;lst=p;
  preparar(G,p).catch(()=>{})},2500)},500);
})();
