/* ===== CORRECCIONES Y AYUDANTES DEL JUEGO =====
   1. Fósiles con nombre en la pista (icono flotante), aviso al recogerlos y registro para la Bitácora.
   2. Piezas especiales por puntaje. 3. Pterodáctilo que lanza los meteoritos y jefe del Mundo 1.
   4. Datos «¿Sabías que…?», guardar archivos, actualización y botón Atrás de Android.
   Las pantallas están en jurasico/: aquí no se dibuja ninguna. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const SV=()=>window.drSV||null;
const FOS=window.DR_FOSILES||[];
const PIE=[["z1","Cristal Cristalino",1500],["z2","Gema Ancestral",2500],["z3","Esquirla de Meteorito",3500],["z4","Diente de T-Rex",5000],["z5","Huevo Ámbar",6500],["z6","Garra de Raptor Pulida",8000],["z7","Cristal de Poder Geológico",10000],["z8","Fósil de Hoja Ancestral",12500],["z9","Hueso de Dinosaurio Tallado",15000],["z10","Núcleo de Araucaria Fósil",20000]];
const PIE_F={z1:3,z2:5,z3:8,z4:10,z5:12,z6:15,z7:20,z8:25,z9:30,z10:40};
try{if(!localStorage.getItem("drAlanV1")){localStorage.setItem("dr2sp","0");localStorage.setItem("drAlanV1","1")}}catch(e){}

/* ---------- elección de fósil (los no descubiertos salen más) ---------- */
function found(){const s=SV();if(!s)return [];if(!Array.isArray(s.fosFound)||s.fosFound.length!==FOS.length)s.fosFound=FOS.map((_,i)=>(s.fosFound&&s.fosFound[i])|0);return s.fosFound}
function pick(rnd){const F=found();let tot=0;const w=FOS.map((f,i)=>{const v=(1/Math.max(1,f.r))*(F[i]?1:3);tot+=v;return v});let r=(rnd||Math.random)()*tot;for(let i=0;i<w.length;i++){r-=w[i];if(r<=0)return i}return 0}
/* entrega n fósiles (cofres y guardianes): suman a la bitácora y al saldo 🦴. Devuelve los nombres; «¡nuevo!» si no estaba en la bitácora */
window.drFosDa=(n,rnd)=>{const s=SV();if(!s||!(n>0))return[];const L=[];for(let k=0;k<n;k++){const i=pick(rnd),F=found(),nw=!F[i];F[i]=(F[i]|0)+1;s.fos=(s.fos|0)+1;if(nw){s.fosNew=Array.isArray(s.fosNew)?s.fosNew:[];if(!s.fosNew.includes(i))s.fosNew.push(i)}L.push(FOS[i].n+(nw?" (¡nuevo!)":""))}return[...new Set(L)]};
window.drFosHas=i=>!!window.DR_MODO_PRUEBA||((found()[i]|0)>0);
window.drFosCount=i=>found()[i]|0;window.drPieInfo=id=>{const p=PIE.find(x=>x[0]===id);return p?{name:p[1],pts:p[2],fos:PIE_F[id]}:null};
/* Mi Perfil: "Huellas fósiles" = huellas encontradas en la pista; "Minerales prehistóricos" = piezas minerales que tienes (antes siempre 0) */
setInterval(()=>{const s=SV();if(!s)return;const F=found(),hi=FOS.findIndex(f=>f.n==="Huella");const tr=hi>=0?(F[hi]|0):0;
 const own=Array.isArray(s.shopOwn)?s.shopOwn:[],IT=window.drShopIT||[];const mi=IT.filter(i=>i[1]==="pie"&&own.indexOf(i[0])>=0&&/Crist|Crisal|Gema|Esquirla|Ámbar|Núcleo|Meteor/i.test(i[2])).length;
 if(s.tracks!==tr||s.minerals!==mi){s.tracks=tr;s.minerals=mi;try{window.drSave&&window.drSave()}catch(e){}}},3000);

/* ---------- carrera: fósil recogido y piezas por puntaje ---------- */
window.drOnFossil=function(o){const s=SV();if(!s)return;const i=(o&&o.fzT!=null)?o.fzT:pick();const F=found();const first=!F[i];F[i]=(F[i]|0)+1;
 if(first){s.fosNew=Array.isArray(s.fosNew)?s.fosNew:[];if(s.fosNew.indexOf(i)<0)s.fosNew.push(i)}
 if(window.drToast)window.drToast("🦴 "+(first?"¡Fósil nuevo! ":"")+FOS[i].n,first?2.2:1.4)};
window.drOnEnd=function(score){const s=SV();if(!s)return;s.shopOwn=s.shopOwn||[];
 for(const p of PIE)if(score>=p[2]&&s.shopOwn.indexOf(p[0])<0)s.shopOwn.push(p[0])};

/* ---------- icono del fósil sobre la pista ---------- */
const TEX=[],IMG=FOS.map((f,i)=>{const m=new Image;m.decoding="async";m.src="jur/img/fo_"+i+".webp";return m});
function tex(T,i){if(TEX[i])return TEX[i];const c=IMG[i];if(!c||!c.complete||!c.naturalWidth)return null;const cv=document.createElement("canvas");cv.width=cv.height=160;const g=cv.getContext("2d");
 const gr=g.createRadialGradient(80,80,30,80,80,80);gr.addColorStop(0,"rgba(255,246,200,.95)");gr.addColorStop(.7,"rgba(255,216,75,.55)");gr.addColorStop(1,"rgba(255,216,75,0)");g.fillStyle=gr;g.fillRect(0,0,160,160);
 g.save();g.beginPath();g.arc(80,80,54,0,Math.PI*2);g.clip();g.drawImage(c,22,22,116,116);g.restore();g.lineWidth=6;g.strokeStyle="#7a4a1e";g.beginPath();g.arc(80,80,54,0,Math.PI*2);g.stroke();
 const t=new T.CanvasTexture(cv);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return TEX[i]=t}

/* ---------- pterodáctilo ---------- */
const PTS=[];window.drPteros=PTS;
function loadPtero(T,np){const el=$("drChi_ptero"),GL=window.GLTFLoaderLocal;if(!el||!GL)return Promise.reject("sin ptero");
 return new Promise((res,rej)=>{try{const bin=loadPtero.buf||(loadPtero.buf=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer);new GL().parse(bin,"",res,rej)}catch(e){rej(e)}}).then(gl=>{
  const m=gl.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false}});m.updateMatrixWorld(true);
  const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  const wings=[];const inv=new T.Matrix4().copy(m.matrixWorld).invert(),v=new T.Vector3();
  m.traverse(o=>{if(!o.isBone||!o.parent)return;v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);const pv=new T.Vector3().setFromMatrixPosition(o.parent.matrixWorld).applyMatrix4(inv);
   const lim=sz.x*.12;if(Math.abs(v.x-ctr.x)>lim&&!(o.parent.isBone&&Math.abs(pv.x-ctr.x)>lim)){const pq=new T.Quaternion();o.parent.getWorldQuaternion(pq);const mq=new T.Quaternion();m.getWorldQuaternion(mq);pq.premultiply(mq.invert());wings.push({b:o,q0:o.quaternion.clone(),pq,side:Math.sign(v.x-ctr.x)})}});
  const g=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);g.add(piv);piv.scale.setScalar(7/Math.max(sz.x,.01));piv.rotation.y=Math.PI;
  const P={g,wings,t:0,o:null,on:false};if(!np)PTS.push(P);return P})}
/* mundo 1: el que viene de frente por la pista (en vez del T-Rex) es un pterodáctilo a nivel de suelo (patch paso 22) */
window.drPteroModel=()=>{const G=window.drGet&&window.drGet();return G?loadPtero(G.T,true):Promise.reject("sin juego")};
window.drPteroFlap=(P,t)=>{const G=window.drGet&&window.drGet();if(G)flap(G.T,P,t)};
let ptBusy=0;function getPtero(T){const f=PTS.find(P=>!P.on&&!P.res);if(f)return Promise.resolve(f);if(PTS.length+ptBusy>=5)return Promise.reject("max");ptBusy++;return loadPtero(T).finally(()=>ptBusy--)}
window.drGetPtero=getPtero;
const _q=[0,0,0,0];
function flap(T,P,tm){const ax=new T.Vector3(0,0,1),dq=new T.Quaternion(),pi=new T.Quaternion();
 for(const w of P.wings){const a=Math.sin(tm*9)*.75*w.side;dq.setFromAxisAngle(ax,a);pi.copy(w.pq).invert();w.b.quaternion.copy(pi).multiply(dq).multiply(w.pq).multiply(w.q0)}}
window.drOnMeteor=function(o){if(window.drPteroBoss&&window.drPteroBoss.on||window.drArbolBoss&&window.drArbolBoss.act||window.drGolemBoss&&window.drGolemBoss.act)return;const G=window.drGet&&window.drGet();if(!G)return;getPtero(G.T).then(P=>{if(!P.g.parent)G.sc.add(P.g);P.o=o;P.t=0;P.on=true;P.g.scale.setScalar(1);P.g.visible=true;P.rel=false;P.g.rotation.set(0,0,0)}).catch(()=>{})};
let lastT=performance.now();
function frame(){requestAnimationFrame(frame);const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;const G=window.drGet&&window.drGet();if(!G)return;const T=G.T;
 {const tt=document.getElementById("drTT");if(tt){const v=G.paused?"hidden":"";if(tt.style.visibility!==v)tt.style.visibility=v}}
 const pool=G.pools&&G.pools.fossil;if(pool)for(const o of pool){if(o.on&&o.fzT==null){o.fzT=pick();const tx=tex(T,o.fzT);if(tx){if(!o._spr){o._spr=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));o.m.add(o._spr)}o._spr.material.map=tx;o._spr.material.needsUpdate=true;const k=1/Math.max(.05,o.m.scale.x);o._spr.scale.set(2.4*k,2.4*k,1);o._spr.position.set(0,1.9*k,0);o._spr.visible=true}}
  else if(!o.on&&o.fzT!=null){o.fzT=null;if(o._spr)o._spr.visible=false}
  if(o.on&&o._spr&&o._spr.visible)o._spr.material.rotation=Math.sin(now/600+o.z)*.12}
 for(const P of PTS){if(!P.on)continue;if(!G.paused)P.t+=dt;const o=P.o;flap(T,P,P.t);
  if(P.boss){try{window.drPteroBoss.step(dt,G)}catch(e){}continue}
  if(o&&o.on&&!P.rel){const u=o.m.userData,y=u&&u.orb?u.orb.position.y:o.alt||0;P.g.position.set(o.m.position.x,o.m.position.y+y+1.6,o.m.position.z+.3);P.g.rotation.set(-.25,0,0);if(y<8.5)P.rel=true;P.vx=(Math.random()<.5?-1:1)*6}
  else{P.rel=true;if(!G.paused){P.g.position.x+=P.vx*dt;P.g.position.y+=3*dt;P.g.position.z+=3*dt;P.g.rotation.x*=.95}}
  if(P.t>8||P.g.position.y>40||Math.abs(P.g.position.x)>45){P.on=false;P.g.visible=false}}}
requestAnimationFrame(frame);
})();
/* Datos «¿Sabías que…?» (fin de carrera) */
(function(){const D=window.DR_DATOS=[
"¿Sabías que el Chilesaurus lo descubrió Diego Suárez, un niño de 7 años, en Aysén?",
"¿Sabías que el Chilesaurus era pariente de los carnívoros, pero comía plantas?",
"¿Sabías que el Atacamatitán era un titanosaurio gigante que vivió en el actual Desierto de Atacama?",
"¿Sabías que Arackar licanantay significa «huesos de Atacama» en idioma kunza?",
"¿Sabías que el Stegouros, de Magallanes, tenía una cola plana con forma de hacha?",
"¿Sabías que Gonkoken significa «parecido a un pato o cisne silvestre» en la lengua aonikenk?",
"¿Sabías que en las Termas del Flaco, en O'Higgins, se pueden ver huellas de dinosaurios?",
"¿Sabías que los dinosaurios vivieron hace entre 230 y 66 millones de años?",
"¿Sabías que las aves de hoy son descendientes de los dinosaurios?",
"¿Sabías que un fósil se forma cuando un hueso queda bajo tierra y se vuelve roca durante millones de años?",
"¿Sabías que Chile tiene dinosaurios desde el desierto de Atacama hasta la Patagonia?",
"¿Sabías que los paleontólogos son los científicos que estudian los fósiles?"];
let i=Math.floor(Math.random()*D.length);window.drDato=()=>D[(i++)%D.length]})();

/* ---------- JEFE DEL MUNDO 1: el pterodáctilo ----------
   Llega volando a ras de pista, delante de ti, y lanza meteoritos. En la pista salen HUESOS (los 3 carriles): al recogerlos se los lanzas solos.
   Vida y velocidad según la dificultad. Si lo derrotas ganas el premio del jefe. */
(function(){
const CFG={easy:{hp:5,gap:3.6,vol:1,sway:.8,bone:2.2},medium:{hp:8,gap:2.8,vol:1,sway:1,bone:2.5},hard:{hp:12,gap:2.1,vol:2,sway:1.3,bone:2.8},extreme:{hp:16,gap:1.6,vol:2,sway:1.7,bone:3}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const B={on:false};window.drPteroBoss=B;const BS=1.9;
let P=null,shots=[],gT=6,atkT=2,boneT=1.2,t=0,hp=0,max=0,cfg=CFG.easy,bar=null,fill=null,hit=0,state="in",stT=0,pend=false;
const css=document.createElement("style");css.textContent="#drBossBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(64vw,260px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#fff3c8;text-shadow:0 1px 2px #000;text-align:center;display:none}#drBossBar .bk{height:16px;border:2px solid #4a2410;border-radius:10px;background:#2a1608cc;overflow:hidden;margin-top:2px}#drBossBar .bf{height:100%;background:linear-gradient(#ff6a4a,#c4261c);transition:width .25s}";document.head.appendChild(css);
function mkBar(){if(bar)return;bar=document.createElement("div");bar.id="drBossBar";bar.innerHTML='<div>🦖 Pterodáctilo del Bosque · <span class="h">🦴 huesos = golpe · 🟡 hueso dorado = golpe fuerte</span></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fill=bar.querySelector(".bf")}
const setBar=()=>{if(fill)fill.style.width=Math.max(0,hp/max*100)+"%"};
function boneMesh(T){const g=new T.Group,m=new T.MeshLambertMaterial({color:0xfff2d0,emissive:0x665533});for(const s of[-1,1]){for(const z of[-.13,.13]){const b=new T.Mesh(new T.SphereGeometry(.24,10,8),m);b.position.set(s*.55,0,z);g.add(b)}}g.add(new T.Mesh(new T.CylinderGeometry(.11,.11,1.1,8).rotateZ(Math.PI/2),m));return g}
B.start=function(){if(B.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;cfg=CFG[dif()]||CFG.easy;hp=max=cfg.hp;t=0;gT=6;atkT=2.5;boneT=1;hit=0;state="in";stT=0;pend=true;mkBar();
 window.drGetPtero(G.T).then(p=>{pend=false;P=p;if(!p.g.parent)G.sc.add(p.g);p.o=null;p.t=0;p.on=true;p.boss=true;p.rel=true;p.g.visible=true;p.g.scale.setScalar(BS);p.g.rotation.set(.08,0,0);p.g.position.set(0,1.5,95);B.on=true;bar.style.display="block";setBar();
  setTimeout(()=>{if(B.on)try{(window.drToast||(()=>{}))("⚠️ ¡Recoge 🦴 y el 🟡 hueso dorado para derrotarlo!",3)}catch(e){}},2400)}).catch(()=>{pend=false})};
B.stop=function(){B.on=false;pend=false;try{const G0=window.drGet();for(const o of(G0.pools.bone||[]).concat(G0.pools.gbone||[])){o.on=false;o.m.visible=false}}catch(e){}if(P){P.on=false;P.boss=false;P.g.visible=false;P.g.scale.setScalar(1);P.g.rotation.set(0,0,0)}for(const s of shots){if(s.m.parent)s.m.parent.remove(s.m)}shots=[];if(bar)bar.style.display="none"};
window.drBoneGot=function(strong){if(!B.on||state!=="fight")return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A||!P)return;const m=boneMesh(G.T);m.position.set(A.px(),1.4,0);G.sc.add(m);if(strong)m.scale.setScalar(1.8);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:strong?3:1})};
function win(G){state="dead";stT=0;if(bar)bar.querySelector(".h").textContent="¡Derrotado!";try{window.drBossEsc&&window.drBossEsc()}catch(e){}}
B.step=function(dt,G){const A=window.drBossAPI;if(!A)return;
 if(G.state!=="play"&&G.state!=="ready"){B.stop();return}
 if(G.paused)return;
 t+=dt;stT+=dt;const g=P.g;
 if(state==="in"){const k=Math.min(1,stT/2.4);g.position.set(Math.sin(t*cfg.sway)*2.4,1.5+Math.sin(t*5)*.2,95-(95-22)*k);g.rotation.set(.08,0,0);if(k>=1){state="fight";stT=0}}
 else if(state==="fight"){g.position.set(Math.sin(t*cfg.sway)*2.4+Math.sin(t*cfg.sway*2.3)*.4,1.5+Math.sin(t*5)*.2,22+Math.sin(t*.8)*2);
  g.rotation.set(.08,0,Math.sin(t*cfg.sway)*.12);
  atkT-=dt;if(atkT<=0){atkT=cfg.gap;for(let v=0;v<cfg.vol;v++){const ln=v===0&&Math.random()<.6?A.lane():Math.floor(Math.random()*3);const o=A.put2("meteor",ln,(A.speed()*1.15+22)*(16.2/29.2));if(o)o.alt=17}}
  boneT-=dt;if(boneT<=0){boneT=cfg.bone;A.put2("bone",Math.floor(Math.random()*3),70,.9)}
  gT-=dt;if(gT<=0){gT=11+Math.random()*4;A.put2("gbone",Math.floor(Math.random()*3),70,1)}
  if(stT>75){state="flee";stT=0;try{window.drBossFail&&window.drBossFail();(window.drToast||(()=>{}))("El pterodáctilo se escapó. ¡Inténtalo en la próxima carrera!",2.4)}catch(e){}}}
 else if(state==="dead"){g.position.y+=dt*(12+stT*14);g.position.z+=dt*8;g.position.x+=dt*5;g.rotation.z+=(.9-g.rotation.z)*Math.min(1,dt*3);g.rotation.x+=(-.35-g.rotation.x)*Math.min(1,dt*3);if(stT>2.2){B.on=false;B.stop()}}
 else if(state==="flee"){g.position.y+=dt*10;g.position.z+=dt*14;if(stT>2.5){B.on=false;B.stop()}}
 if(hit>0){hit-=dt;g.scale.setScalar(BS*(1+.18*Math.sin(hit*40)))}else if(state==="fight")g.scale.setScalar(BS);
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.55;const k=Math.min(1,s.t),tp=g.position;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(tp.y-s.y0)*k+Math.sin(k*Math.PI)*2.5,s.z0+(tp.z-s.z0)*k);s.m.rotation.z+=dt*14;s.m.rotation.x+=dt*6;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(state==="fight"){hp-=s.d||1;window.drFases&&window.drFases.golpe(g,1,"#ffe9b0",hp<=0);hit=.5;setBar();if(hp<=0)win(G)}}}
};
})();
/* precarga: T-Rex y pterodáctilos listos y compilados antes de la primera aparición (sin tirón de ~0,4 s) */
(function(){let done=false;const iv=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.drPreRaptor||!window.drGetPtero||!window.GLTFLoaderLocal||!document.getElementById("drChi_ptero"))return;if(done)return;done=true;clearInterval(iv);
 try{window.drPreRaptor()}catch(e){}
 const jobs=[];for(const o of(G.pools.raptor||[])){const u=o.m.userData;if(u.pt!==undefined)continue;u.pt=null;jobs.push(window.drPteroModel().then(p=>{u.pt=p;p.g.scale.setScalar(.6);p.g.position.set(0,1.3,0);p.g.rotation.set(.08,0,0);p.g.visible=false;o.m.add(p.g)}).catch(()=>{u.pt=undefined}))}
 const pts=window.drPteros||[],one=()=>window.drGetPtero(G.T).then(P=>{P.res=true;P.g.visible=false;if(!P.g.parent)G.sc.add(P.g);return P});
 jobs.push(one().then(a=>one().then(b=>{a.res=false;b.res=false})).catch(()=>{for(const P of pts)P.res=false}));
 Promise.all(jobs).then(()=>{setTimeout(()=>{try{window.drPrewarm&&window.drPrewarm()}catch(e){}},50)})},500)})();
/* ===== v37: guardar archivos (app Android o navegador) ===== */
window.drGuardarArchivo=function(nombre,texto,mime){mime=mime||"text/plain";
 try{if(window.DinoAndroid&&DinoAndroid.guardarArchivo){DinoAndroid.guardarArchivo(nombre,texto,mime);return}}catch(e){}
 const bl=new Blob([texto],{type:mime}),u=URL.createObjectURL(bl),a=document.createElement("a");a.href=u;a.download=nombre;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000)};
/* ===== v37: troncos, tocones y rocas de la pista +10 % de brillo ===== */
(function(){const done=new WeakSet;let n=0;const t=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G)return;
 const br=m=>{for(const M of[].concat(m||[])){if(!M||done.has(M)||!M.color)continue;done.add(M);M.color.multiplyScalar(1.1)}};
 try{for(const k of["log","stump","boulder","rock","logDeco"])for(const o of(G.pools[k]||[]))o.m.traverse(x=>{if(x.isMesh)br(x.material)});
  G.sc.traverse(o=>{if(o.isMesh&&/tronco|tocon|roca|rock|log|stump/i.test((o.userData&&o.userData.drNm)||o.name||""))br(o.material)})}catch(e){}
 if(++n>40)clearInterval(t)},1500)})();
/* ===== v37: botón Actualización (solo en la app Android) ===== */
(function(){if(!window.DinoAndroid)return;
 let ocupado=false;const pon=t=>{const x=document.getElementById("drUpdBtn2");if(x)x.textContent=t},go=()=>{if(ocupado)return;ocupado=window.drUpdOcupado=true;pon("⟳ Buscando…");try{DinoAndroid.buscarActualizacion()}catch(e){ocupado=window.drUpdOcupado=false}};
 const b2=setInterval(()=>{const x=document.getElementById("drUpdBtn2");if(!x)return;clearInterval(b2);x.hidden=false;x.addEventListener("click",go)},400);
 window.drUpdEstado=function(o){const set=pon;
  if(o.estado==="descargando")set("⟳ Descargando "+(o.pct|0)+"%");else if(o.estado==="instalando")set("⟳ Instalando…");
  else{ocupado=window.drUpdOcupado=false;const m=o.estado==="al-dia"?"Ya tienes la última versión ("+o.version+")":o.estado==="listo"?"¡Actualizado! Reiniciando…":"No se pudo actualizar: "+(o.msg||"sin conexión");set("⟳ Actualización");try{window.drToast&&window.drToast(m,3)}catch(_){}}};
})();
/* ===== v37: botón Atrás de Android ===== */
window.drAtras=function(){try{if(window.drTamAtras&&window.drTamAtras())return true;
 if(window.drRunning&&window.drRunning()){const pb=document.getElementById("pb");if(pb){pb.click();return true}}
 const pz=document.getElementById("pz");if(pz&&!pz.hidden)return true}catch(e){}return false};
