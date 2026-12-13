/* Fichas de dinosaurios (13-dic): pantalla nativa con el dinosaurio en 3D real (el mismo modelo de la carrera) que se puede
   hacer Correr, Caminar y Girar en el mismo lugar, y datos reales y verificados de cada especie.
   Solo se usa con las interfaces nuevas (3D / CSS); con "Actual" se mantiene la ficha pintada de siempre.
   window.drOpenFicha(fi) (fi = índice del juego: 4 Chilesaurus, 3 Stegouros, 2 Arackar, 1 Atacamatitán, 5 Gonkoken). */
(function(){
"use strict";
const $=id=>document.getElementById(id);
/* ---------- datos (fuentes: artículos científicos de cada especie; ver "src") ---------- */
const ORDER=[4,3,2,1,5],TH={4:"th0",3:"th1",2:"th2",1:"th3",5:"th4"};
const D={
 4:{key:"drChi_tripo",n:"Chilesaurus",sci:"Chilesaurus diegosuarezi",
  mean:"«Lagarto de Chile». El nombre de la especie honra a Diego Suárez, el niño que lo encontró.",
  grp:"Dinosaurio, probablemente terópodo (algunos científicos lo ubican entre los ornitisquios; sigue en debate).",
  len:"Adulto: cerca de 3,2 m. El esqueleto principal era de un ejemplar joven, de 1,6 m.",
  age:"Jurásico Tardío, hace unos 148–147 millones de años.",place:"Formación Toqui, Región de Aysén.",
  diet:"Herbívoro: sus dientes tenían forma de espátula, algo raro en un terópodo.",
  disc:"Lo encontró Diego Suárez, de 7 años, el 4 de febrero de 2004, mientras buscaba piedras con sus padres geólogos. Se describió en 2015.",
  facts:["Sus manos tenían solo dos dedos con garra.","Mezclaba rasgos de varios grupos de dinosaurios, por eso su lugar en el árbol de los dinosaurios generó debate.","El esqueleto estaba casi completo y articulado, aunque le faltaban los pies y casi toda la cola."],
  src:"Novas y colegas, 2015."},
 3:{key:"drChi_stego",n:"Stegouros",sci:"Stegouros elengassen",
  mean:"«Cola techada»: stegos = techo y oura = cola. Elengassen es una criatura acorazada de la mitología aónikenk (tehuelche).",
  grp:"Anquilosaurio (parankilosaurio): un pequeño dinosaurio acorazado de Gondwana.",
  len:"Unos 1,8–2 m de largo y menos de 60 cm de alto.",
  age:"Cretácico Tardío, hace unos 74 millones de años.",place:"Formación Dorotea, Última Esperanza, Región de Magallanes.",
  diet:"Herbívoro, como los demás anquilosaurios.",
  disc:"Lo halló un equipo en febrero de 2018 y se describió en 2021. El esqueleto es de un adulto con cráneo y mandíbulas.",
  facts:["Su cola terminaba en un arma plana formada por siete pares de placas óseas, parecida al macuahuitl azteca.","Tenía menos vértebras en la cola que cualquier otro dinosaurio acorazado conocido hasta 2021.","Su arma de cola evolucionó de forma independiente a las mazas de otros anquilosaurios."],
  src:"Soto-Acuña y colegas, 2021."},
 2:{key:"drChi_meshy",n:"Arackar",sci:"Arackar licanantay",
  mean:"«Esqueleto de los atacameños»: arackar significa «esqueleto» en kunza, la lengua del pueblo atacameño.",
  grp:"Titanosaurio, un saurópodo de cuello largo.",
  len:"Cerca de 6,3 m el ejemplar encontrado, que aún era joven.",
  age:"Cretácico Tardío, entre el Campaniano y el Maastrichtiano.",place:"Formación Hornitos, Región de Atacama, a unos 75 km al sur de Copiapó (Quebrada La Higuera).",
  diet:"Herbívoro, como todos los saurópodos.",
  disc:"Sus restos se hallaron en 1993 y se describió como especie nueva en 2021.",
  facts:["Es el saurópodo más completo encontrado en Chile.","Se conservan vértebras del cuello y del lomo, un húmero, un fémur y un isquion.","Es pariente cercano de Isisaurus, un titanosaurio de India."],
  src:"Rubilar-Rogers y colegas, 2021."},
 1:{key:"drChi_atacamatitan",n:"Atacamatitán",sci:"Atacamatitan chilensis",
  mean:"«Titán de Atacama». Chilensis significa «de Chile».",
  grp:"Titanosaurio, un saurópodo de cuello largo.",
  len:"No se conoce con precisión porque solo se halló parte del esqueleto. Su fémur mide 1,10 m. Se estimó entre 8 y 16 toneladas (cálculo incierto).",
  age:"Cretácico (la edad exacta de la formación aún se discute).",place:"Formación Tolar, Región de Antofagasta, cerca de Conchi Viejo, a unos 150 km al norte de Calama.",
  diet:"Herbívoro, como todos los saurópodos.",
  disc:"Una expedición chileno-brasileña lo excavó en julio de 2001 y se describió en 2011.",
  facts:["Se conservan un fémur, parte de un húmero, dos vértebras del lomo, vértebras de la cola y costillas.","Sus huesos están muy mineralizados, por eso son densos y rojizos.","El fósil se guarda en el Museo Nacional de Historia Natural de Chile."],
  src:"Kellner y colegas, 2011."},
 5:{key:"drChi_gonkoken",n:"Gonkoken",sci:"Gonkoken nanoi",
  mean:"Del aónikenk: gon = «parecido a» y koken = «pato o cisne salvaje». Nanoi honra a Mario «Nano» Ulloa.",
  grp:"Hadrosauroide ornitópodo, pariente de los dinosaurios «pico de pato».",
  len:"Unos 4 m de largo, pequeño para su grupo.",
  age:"Maastrichtiano temprano, hace unos 71,7–70,5 millones de años.",place:"Formación Dorotea, valle del río de las Chinas, Estancia Cerro Guido, Región de Magallanes.",
  diet:"Herbívoro, como los demás hadrosauroides.",
  disc:"Los primeros fósiles aparecieron en 2013 y se describió en 2023. Hay huesos de al menos tres individuos; el ejemplar tipo es un hueso de la cadera (ilion).",
  facts:["Mezcla rasgos de los «pico de pato» verdaderos con rasgos de sus antepasados.","Muestra que este grupo sobrevivió hasta casi el final del Cretácico en el sur de Sudamérica."],
  src:"Alarcón-Muñoz y colegas, 2023."}
};
const SH={
 4:{len:"~3,2 m (adulto)",age:"Jurásico Tardío · hace 148 M.a.",place:"Fm. Toqui, Aysén",diet:"Herbívoro",grp:"Dinosaurio (terópodo herbívoro)",disc:"Diego Suárez, 7 años · 2004",facts:["Sus manos tenían solo dos dedos con garra.","Su lugar en el árbol de los dinosaurios generó debate."]},
 3:{len:"1,8–2 m de largo",age:"Cretácico Tardío · hace 74 M.a.",place:"Fm. Dorotea, Magallanes",diet:"Herbívoro",grp:"Anquilosaurio acorazado",disc:"Hallado en 2018 · descrito en 2021",facts:["Cola con un arma plana de siete pares de placas óseas.","Tenía menos vértebras de cola que otro anquilosaurio conocido."]},
 2:{len:"~6,3 m (ejemplar joven)",age:"Cretácico Tardío (Campaniano–Maastrichtiano)",place:"Fm. Hornitos, Atacama",diet:"Herbívoro",grp:"Titanosaurio de cuello largo",disc:"Hallado en 1993 · descrito en 2021",facts:["Es el saurópodo más completo encontrado en Chile.","«Arackar» significa «esqueleto» en kunza."]},
 1:{len:"Fémur de 1,10 m (8–16 t, incierto)",age:"Cretácico (edad exacta en estudio)",place:"Fm. Tolar, Antofagasta",diet:"Herbívoro",grp:"Titanosaurio de cuello largo",disc:"Excavado en 2001 · descrito en 2011",facts:["Sus huesos, muy mineralizados, son densos y rojizos.","El fósil se guarda en el Museo Nacional de Historia Natural."]},
 5:{len:"~4 m de largo",age:"Maastrichtiano · hace 71,7–70,5 M.a.",place:"Fm. Dorotea, Magallanes",diet:"Herbívoro",grp:"Hadrosauroide («pico de pato»)",disc:"Primeros fósiles 2013 · descrito en 2023",facts:["Hay huesos de al menos tres individuos.","Su grupo sobrevivió casi hasta el final del Cretácico en el sur de Sudamérica."]}
};
window.DR_FICHA_DATA=D;
const MODES=[["idle","🧍","Quieto"],["walk","🚶","Caminar"],["run","🏃","Correr"],["spin","🔄","Girar"]];
/* ---------- estilos ---------- */
const css=document.createElement("style");css.textContent=`
#drF3{position:fixed;inset:0;z-index:2147483645;display:none;overflow:hidden;--u:min(1vw,.52dvh);font-family:DRBaloo,'Trebuchet MS',system-ui,sans-serif;color:#fff;background:#1d2a12;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#drF3.on{display:block}
#drF3 .f3Bg{position:absolute;inset:0;z-index:0;overflow:hidden;background:#3a6a2a}
#drF3 .f3Bg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;max-width:none}
#drF3 .uiFg{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;padding:max(env(safe-area-inset-top),calc(var(--u)*2.5)) max(env(safe-area-inset-right),calc(var(--u)*3)) max(env(safe-area-inset-bottom),calc(var(--u)*3)) max(env(safe-area-inset-left),calc(var(--u)*3))}
@media (orientation:landscape) and (min-aspect-ratio:4/3){#drF3{--u:min(.5vw,.36dvh)}}
.f3Col{position:relative;width:100%;max-width:calc(var(--u)*118);flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.6)}
.f3P{flex:1 1 0;min-height:0;width:100%;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:calc(var(--u)*1.6);padding:0;margin:0}
.f3View{position:relative;flex:none;height:clamp(260px,56dvh,720px);border-radius:calc(var(--u)*3);overflow:hidden;background:radial-gradient(120% 90% at 50% 100%,#e8f6c4 0,#9ed3e8 55%,#5fb4e6 100%);box-shadow:inset 0 0 0 calc(var(--u)*.7) #6b3512,inset 0 0 calc(var(--u)*5) #0006;touch-action:none}
.f3View canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.f3Load{position:absolute;inset:0;display:grid;place-items:center;font:400 calc(var(--u)*5)/1 DRLilita,sans-serif;color:#5a2a06;text-shadow:0 1px 0 #fff8;pointer-events:none}
.f3Hint{position:absolute;left:0;right:0;bottom:calc(var(--u)*1);text-align:center;font:700 calc(var(--u)*2.8)/1 DRBaloo,sans-serif;color:#fff;text-shadow:0 1px 2px #000b;pointer-events:none;opacity:.9}
.f3Ctl{position:absolute;left:calc(var(--u)*2);right:calc(var(--u)*2);bottom:calc(var(--u)*5);display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--u)*1.2);z-index:3}
.f3Ctl button{--bh:calc(var(--u)*12.5);position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-height:var(--bh);border-style:solid;border-width:0;border-image-source:var(--k-btn-stone);border-image-slice:45% 15.6% fill;border-image-width:calc(var(--bh)*.45);border-image-repeat:stretch;background:none;cursor:pointer;padding:0 calc(var(--bh)*.2) calc(var(--bh)*.05);font:400 calc(var(--u)*3.4)/1 DRLilita,sans-serif;color:#5a2a06;touch-action:manipulation}
.f3Ctl button i{font-style:normal;font-size:calc(var(--u)*5.2);line-height:1;filter:drop-shadow(0 1px 1px #0005)}
.f3Ctl button.on{border-image-source:var(--k-btn-green);color:#fff;-webkit-text-stroke:calc(var(--u)*.7) #1d5a0e;paint-order:stroke fill}
.f3Ctl button:active{transform:translateY(2px) scale(.97)}
.f3Info{flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;border-radius:calc(var(--u)*3);background:#fff3d8e8;box-shadow:inset 0 0 0 calc(var(--u)*.6) #a0622a,inset 0 0 calc(var(--u)*4) #a0622a55;padding:calc(var(--u)*2.4) calc(var(--u)*3);color:#4a2306}
.f3Info::-webkit-scrollbar{display:none}
.f3Sci{font:400 calc(var(--u)*5.4)/1.05 DRLilita,sans-serif;color:#b4560c;font-style:italic;margin:0 0 calc(var(--u)*.6)}
.f3R{display:grid;grid-template-columns:calc(var(--u)*23) 1fr;gap:calc(var(--u)*1.5);padding:calc(var(--u)*1.3) 0;border-top:calc(var(--u)*.35) dashed #a0622a66;font:600 calc(var(--u)*3.6)/1.28 DRBaloo,sans-serif}
.f3R:first-of-type{border-top:0}
.f3R b{font:400 calc(var(--u)*3.5)/1.15 DRLilita,sans-serif;color:#7a3a08}
.f3Fc{margin:calc(var(--u)*1.2) 0 0;padding:calc(var(--u)*1.6) calc(var(--u)*2.4);border-radius:calc(var(--u)*2);background:#ffe9a8;box-shadow:inset 0 0 0 calc(var(--u)*.5) #d9a441;font:700 calc(var(--u)*3.5)/1.28 DRBaloo,sans-serif}
.f3Fc h5{margin:0 0 calc(var(--u)*.8);font:400 calc(var(--u)*4)/1 DRLilita,sans-serif;color:#b4560c}
.f3Fc ul{margin:0;padding-left:calc(var(--u)*4)}.f3Fc li{margin:calc(var(--u)*.6) 0}
.f3Src{margin-top:calc(var(--u)*1.4);font:600 calc(var(--u)*2.8)/1.2 DRBaloo,sans-serif;color:#7a5a30;text-align:right}
.f3Info{flex:none;overflow:visible;border-radius:calc(var(--u)*3);background:#fff3d8f0;box-shadow:inset 0 0 0 calc(var(--u)*.6) #a0622a,inset 0 0 calc(var(--u)*4) #a0622a55;padding:calc(var(--u)*2) calc(var(--u)*2.4);color:#4a2306;display:flex;flex-direction:column;gap:calc(var(--u)*1.4)}
.f3G{display:grid;grid-template-columns:1fr;gap:calc(var(--u)*1.2)}
.f3T{display:flex;gap:calc(var(--u)*1.4);align-items:flex-start;padding:calc(var(--u)*1.2) calc(var(--u)*1.6);border-radius:calc(var(--u)*2);background:#ffe9a8;box-shadow:inset 0 0 0 calc(var(--u)*.45) #d9a441;min-width:0}
.f3T i{font-style:normal;font-size:calc(var(--u)*5);line-height:1;flex:none}
.f3T b{display:block;font:400 calc(var(--u)*3.8)/1.1 DRLilita,sans-serif;color:#9a4a08}
.f3T span{display:block;font:700 calc(var(--u)*3.7)/1.22 DRBaloo,sans-serif;color:#4a2306}
.f3Info .f3Fc{margin:0;padding:calc(var(--u)*1.6) calc(var(--u)*2.4);font-size:calc(var(--u)*3.6)}
.f3Info .f3Fc h5{font-size:calc(var(--u)*4.4);margin:0 0 calc(var(--u)*.4)}
.f3Info .f3Fc li{margin:calc(var(--u)*.5) 0;font:700 calc(var(--u)*3.6)/1.25 DRBaloo,sans-serif}
.f3Info .f3Src{margin:0;font-size:calc(var(--u)*2.5)}
.f3Ctl button{--bh:calc(var(--u)*11)!important;font-size:calc(var(--u)*3.2)!important}
.f3Ctl button i{font-size:calc(var(--u)*4.4)!important}
.f3Nav{display:grid;grid-template-columns:repeat(5,1fr);gap:calc(var(--u)*1.3);width:100%;flex:none;padding:0 calc(var(--u)*1)}
.f3Nav button{position:relative;border:0;padding:0;background:none;cursor:pointer;border-radius:calc(var(--u)*2.4);touch-action:manipulation}
.f3Nav img{width:100%;display:block;border-radius:calc(var(--u)*2.4);filter:drop-shadow(0 2px 2px #0008)}
.f3Nav button.cur{box-shadow:0 0 0 calc(var(--u)*.9) #ffd84b,0 0 calc(var(--u)*3) calc(var(--u)*.6) #ffd84bbb}
.f3Nav button.lk img{filter:grayscale(1) brightness(.5)}
.f3Nav button.lk:after{content:"🔒";position:absolute;left:0;right:0;top:32%;text-align:center;font-size:calc(var(--u)*7)}
.f3Nav button:active{transform:scale(.95)}
`;document.head.appendChild(css);
/* ---------- visor 3D ---------- */
let root,cv,R=null,scn=null,cam=null,grp=null,ped=null,clk=null,raf=0,cur=4,mode="idle",spinY=0,baseY=-.6,drag=null,jumpT=0,loadTok=0;
const MC={};/* modelos ya leídos */
const T=()=>window.THREE;
function load(fi,cb){if(MC[fi]){cb(MC[fi]);return}const e=$(D[fi].key),LD=window.GLTFLoaderLocal||window.DR_GLTFLoader;if(!e||!LD){cb(null);return}
 try{const s=atob(e.textContent.trim()),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
  new LD().parse(a.buffer,"",g=>{const m=g.scene;m.traverse(o=>{if(o.isMesh)o.frustumCulled=false});const b=new (T().Box3)().setFromObject(m),sz=b.getSize(new (T().Vector3)()),ct=b.getCenter(new (T().Vector3)());
   const L=Math.max(sz.x,sz.z,sz.y*1.1),sc=1.7/L;m.position.set(-ct.x,-b.min.y,-ct.z);const h=new (T().Group)();h.add(m);h.scale.setScalar(sc);
   const mx=new (T().AnimationMixer)(m),A={};for(const c of g.animations)A[c.name]=mx.clipAction(c);
   MC[fi]={g:h,mx,A,H:sz.y*sc};cb(MC[fi])},()=>cb(null))}catch(err){console.warn("F3D",err);cb(null)}}
function ensureGL(){if(R)return true;const t=T();if(!t)return false;try{R=new t.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});R.outputColorSpace=t.SRGBColorSpace;R.toneMapping=t.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.setClearColor(0,0)}catch(e){console.warn("F3D GL",e);return false}
 scn=new t.Scene();cam=new t.PerspectiveCamera(30,1,.05,50);clk=new t.Clock();
 scn.add(new t.HemisphereLight(0xfff4dc,0x5f7a34,1.25));const sun=new t.DirectionalLight(0xffe6b8,2.6);sun.position.set(-2.5,4,3.5);scn.add(sun);const rim=new t.DirectionalLight(0xbfd8ff,.7);rim.position.set(3,2,-3);scn.add(rim);
 /* pedestal de piedra */
 ped=new t.Group();const st=new t.MeshStandardMaterial({color:0xb99d6e,roughness:.92,metalness:0}),dk=new t.MeshStandardMaterial({color:0x8e7448,roughness:.95});
 const p1=new t.Mesh(new t.CylinderGeometry(1.25,1.4,.16,56),st);p1.position.y=-.08;const p2=new t.Mesh(new t.CylinderGeometry(1.4,1.46,.12,56),dk);p2.position.y=-.22;ped.add(p1,p2);
 const gr=new t.Mesh(new t.CylinderGeometry(1.2,1.2,.012,56),new t.MeshStandardMaterial({color:0x7fb84a,roughness:1}));gr.position.y=.004;ped.add(gr);scn.add(ped);
 grp=new t.Group();scn.add(grp);return true}
function size(){if(!R||!cv)return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const d=Math.min(window.devicePixelRatio||1,2.5);if(R.getPixelRatio()!==d)R.setPixelRatio(d);const s=R.getSize(new (T().Vector2)());if(Math.abs(s.x-w)>1||Math.abs(s.y-h)>1)R.setSize(w,h,false);
 cam.aspect=w/h;const ft=Math.tan(cam.fov*Math.PI/360),oo=MC[cur],hh=oo?oo.H:1.2,dist=Math.max(2.8,1.12/(ft*cam.aspect),(hh*(cur===2||cur===1?1.42:1.22)+.4)/(2*ft));cam.position.set(0,hh*.5+.3,dist);cam.lookAt(0,hh*.3,0);cam.updateProjectionMatrix()}
function setMode(m){mode=m;const o=MC[cur];if(!o)return;const A=o.A,run=A.Run,idle=A.Idle;o._tw=m==="walk"?.42:1;
 root.querySelectorAll(".f3Ctl button").forEach(b=>b.classList.toggle("on",b.dataset.m===m));const hint=root.querySelector(".f3Hint");if(hint)hint.textContent=m==="spin"?"Girando · arrastra para moverlo":"Arrastra para girarlo · toca para saltar"}
function frame(){raf=0;if(!root||!root.classList.contains("on")||!R)return;raf=requestAnimationFrame(frame);const dt=Math.min(clk.getDelta(),.05),o=MC[cur];size();
 if(o){const A=o.A,wantRun=(mode==="run"||mode==="walk")?1:0;o._w=(o._w==null?0:o._w);o._w+=(wantRun-o._w)*Math.min(1,dt*8);
  if(A.Run){A.Run.setEffectiveWeight(o._w);A.Run.timeScale=o._tw||1}if(A.Idle){A.Idle.setEffectiveWeight(1-o._w);A.Idle.timeScale=1}
  if(A.Jump&&jumpT>0){jumpT-=dt;const k=Math.min(1,jumpT>.12?1:jumpT/.12);A.Jump.setEffectiveWeight(k);if(jumpT<=0){A.Jump.stop()}}
  o.mx.update(dt);
  if(mode==="spin"&&!drag)spinY+=dt*1.2;
  grp.rotation.y=baseY+spinY;
  /* correr/caminar: la pista se mueve bajo las patas */
  if(ped){ped.rotation.y=(mode==="run"?(ped.rotation.y-dt*.9):mode==="walk"?(ped.rotation.y-dt*.36):ped.rotation.y)}}
 R.render(scn,cam)}
function showModel(fi){const tok=++loadTok;cur=fi;const ld=root.querySelector(".f3Load");ld.style.display="grid";
 if(grp)while(grp.children.length)grp.remove(grp.children[0]);
 load(fi,o=>{if(tok!==loadTok)return;ld.style.display="none";if(!o){ld.style.display="grid";ld.textContent="No se pudo cargar el modelo";return}
  grp.add(o.g);spinY=0;for(const k in o.A){o.A[k].enabled=true;o.A[k].play();o.A[k].setEffectiveWeight(k==="Idle"?1:0)}if(o.A.Jump){o.A.Jump.stop();o.A.Jump.setLoop(T().LoopOnce,1);o.A.Jump.clampWhenFinished=true}
  o._w=0;setMode(mode)})}
/* ---------- pantalla ---------- */
function ok(fi){return window.drFichaOK?window.drFichaOK(fi):true}
function build(){if(root)return;root=document.createElement("section");root.id="drF3";root.setAttribute("role","dialog");root.setAttribute("aria-label","Ficha de dinosaurio");document.body.appendChild(root);
 for(const ev of["pointerdown","pointerup","pointermove","touchstart","touchend","touchmove","click","wheel","keydown"])root.addEventListener(ev,e=>e.stopPropagation());
 addEventListener("keydown",e=>{if(root.classList.contains("on")&&e.key==="Escape")close()},true);
 addEventListener("resize",()=>{if(root.classList.contains("on"))size()});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}else if(root.classList.contains("on")&&!raf){clk&&clk.getDelta();raf=requestAnimationFrame(frame)}})}
function fill(fi){const d=D[fi],B=window.drBlobURL||(x=>x),UK=window.DR_UIKIT||{};
 root.innerHTML='<div class="f3Bg"><img alt="" src="'+B(UK.bgm||"")+'"></div><div class="uiFg"><div class="f3Col">'+
  '<div class="kHdr"><button type="button" class="kBack" aria-label="Volver"></button><div class="kLogo" role="img" aria-label="DinoRun"></div><span></span></div>'+
  '<div class="kPlq" style="--ph:calc(var(--u)*17);--fs:'+Math.min(7.4,120/Math.max(d.n.length,1)).toFixed(2)+'"><div class="kT">'+d.n+'</div><small>'+d.sci+'</small></div>'+
  '<div class="f3P"><div class="f3View"><canvas></canvas><div class="f3Load">Cargando…</div><div class="f3Hint"></div>'+
  '<div class="f3Ctl">'+MODES.map(m=>'<button type="button" data-m="'+m[0]+'"><i>'+m[1]+'</i>'+m[2]+'</button>').join("")+'</div></div>'+
  '<div class="f3Info"><div class="f3G">'+[["📖","Significado del nombre",d.mean],["🦴","Grupo",d.grp],["📏","Tamaño",d.len],["⏳","Cuándo vivió",d.age],["📍","Dónde vivió",d.place],["🌿","Alimentación",d.diet],["🔎","Descubrimiento",d.disc]].map(r=>'<div class="f3T"><i>'+r[0]+'</i><div><b>'+r[1]+'</b><span>'+r[2]+'</span></div></div>').join("")+'</div>'+
  '<div class="f3Fc"><h5>Datos curiosos</h5><ul>'+d.facts.map(f=>"<li>"+f+"</li>").join("")+'</ul></div><div class="f3Src">Fuente: '+d.src+'</div></div></div>'+
  '<div class="f3Nav">'+ORDER.map(k=>'<button type="button" data-f="'+k+'" class="'+(k===fi?"cur ":"")+(ok(k)?"":"lk")+'" aria-label="'+D[k].n+'"><img alt="'+D[k].n+'" src="'+B(UK[TH[k]]||"")+'"></button>').join("")+'</div>'+
  '</div></div>';
 cv=root.querySelector("canvas");
 root.querySelector(".kBack").onclick=close;
 root.querySelectorAll(".f3Ctl button").forEach(b=>b.onclick=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}setMode(b.dataset.m)});
 root.querySelectorAll(".f3Nav button").forEach(b=>b.onclick=()=>{const k=+b.dataset.f;if(k===cur)return;if(!ok(k)){toast(k);return}show(k,true)});
 /* arrastrar para girar; un toque rápido hace saltar */
 const vw=root.querySelector(".f3View");let moved=0;
 vw.onpointerdown=e=>{drag={x:e.clientX};moved=0;try{vw.setPointerCapture(e.pointerId)}catch(_){}};
 vw.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>2)moved+=Math.abs(dx);drag.x=e.clientX;spinY+=dx*.012};
 vw.onpointerup=vw.onpointercancel=()=>{if(drag&&moved<6){const o=MC[cur];if(o&&o.A.Jump&&jumpT<=0){o.A.Jump.reset().play();o.A.Jump.setEffectiveWeight(1);jumpT=Math.max(.5,o.A.Jump.getClip().duration)}}drag=null}}
function toast(k){const d=D[k],n=window.drFichaNeedT?Math.round(window.drFichaNeedT(k)/60):0,w=window.drFichaWait?Math.ceil(window.drFichaWait(k)/60):0;let t=document.getElementById("drBxT");if(!t){t=document.createElement("div");t.id="drBxT";document.body.appendChild(t)}
 t.textContent="🔒 Ficha de "+d.n+" bloqueada: junta fósiles 🦴 y juega en la pista"+(w?" (faltan "+w+" min ⏱)":"")+".";t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),3200)}
function show(fi,keep){if(!keep||!root.querySelector(".f3Col"))fill(fi);else{/* solo cambia el contenido de datos */fill(fi)}
 ensureGL();if(R){const old=R.domElement;if(old!==cv){cv.replaceWith(old);cv=old}}
 setTimeout(()=>{size();showModel(fi);if(!raf){clk&&clk.getDelta();raf=requestAnimationFrame(frame)}},30)}
function close(){if(!root)return;root.classList.remove("on");if(raf){cancelAnimationFrame(raf);raf=0}loadTok++;
 if(R){try{R.dispose();R.forceContextLoss()}catch(e){}if(R.domElement.parentNode)R.domElement.remove();R=null;scn=cam=grp=ped=clk=null}
 for(const k in MC)delete MC[k];cv=null;drag=null;window.drF3Open=()=>false}
window.drF3Open=()=>false;
const orig=window.drOpenFicha;
window.drOpenFicha=function(fi){fi=+fi;if(!D[fi])return orig?orig(fi):false;
 const st=window.drUIStyle?window.drUIStyle():"actual";if(st==="actual"||!window.THREE)return orig?orig(fi):false;
 if(!ok(fi)){toast(fi);return true}
 build();root.classList.add("on");window.drF3Open=()=>true;mode="idle";show(fi);return true};
const oc=window.drCloseFicha;window.drCloseFicha=function(){if(root&&root.classList.contains("on"))close();else if(oc)oc()};
})();
