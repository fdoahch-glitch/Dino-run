/* ===== PROYECTO DE JEFES (rama jefes): JEFE FINAL DEL MUNDO 1 · "Pterodáctilo de Fuego" =====
   Modelo, esqueleto (25 huesos), piel y animaciones hechos en Blender: fuente/jefes/blender/ (modelo.py → horneado.py → esqueleto.py).
   Bola de fuego también hecha en Blender (fuego.py).
   Reglas:
   - El jefe de los huesos (fixes.js, window.drPteroBoss) NO cambia. Cada vez que lo derrotas suma 1 (localStorage drJefeHuesosWins).
   - Con 3 victorias, el próximo jefe del Mundo 1 es este jefe final, en la misma posición (a ras de pista, z≈22, y 1,5).
   - Lanza bolas de fuego ardiendo por los carriles: esquívalas cambiando de carril o saltando. Se le daña con 🦴 / 🟡 como al otro.
   - Al derrotarlo el contador vuelve a 0 (hay que ganarle otra vez 3 veces al de los huesos).
   Prueba: window.drJefeFinal.prueba() deja el contador en 3; localStorage drJefeFinalSiempre="1" lo saca siempre. */
(function(){
const LSK="drJefeHuesosWins";
const getW=()=>{try{return+(localStorage.getItem(LSK)||0)}catch(e){return 0}};
const setW=v=>{try{localStorage.setItem(LSK,String(v))}catch(e){}};
const siempre=()=>{try{return localStorage.getItem("drJefeFinalSiempre")==="1"}catch(e){return false}};
const CFG={easy:{hp:10,gap:2.6,vel:24,sway:.8,bone:2.0},medium:{hp:14,gap:2.2,vel:27,sway:1,bone:2.2},hard:{hp:18,gap:1.8,vel:30,sway:1.3,bone:2.4},extreme:{hp:24,gap:1.45,vel:33,sway:1.6,bone:2.6}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const LANES=[2.4,0,-2.4];
const F={on:false};window.drJefeFinal=F;
let M=null,pend=false,state="in",stT=0,t=0,hp=0,max=0,cfg=CFG.easy,atkT=2,boneT=1,gT=6,hit=0,enojo=false,last=0,raf=0,shots=[],balls=[],puffs=[],bar=null,fillEl=null;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer};
function parse(id){const GL=window.GLTFLoaderLocal,bin=b64(id);if(!GL||!bin)return Promise.reject("sin "+id);return new Promise((r,j)=>{try{new GL().parse(bin,"",r,j)}catch(e){j(e)}})}
/* ---------- modelo + animaciones ---------- */
function load(T){if(M)return Promise.resolve(M);if(load.p)return load.p;
 return load.p=Promise.all([parse("drJefeFinalGLB"),parse("drBolaFuegoGLB")]).then(([gl,fb])=>{
  const m=gl.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;if(o.material){o.material.side=T.DoubleSide}}});m.updateMatrixWorld(true);
  const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3());
  const g=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);g.add(piv);
  piv.scale.setScalar(7/Math.max(sz.x,.01));piv.rotation.y=Math.PI;
  const mix=new T.AnimationMixer(m),A={};for(const c of gl.animations)A[c.name]=mix.clipAction(c);
  for(const k of["Lanzar","Rugido","Golpe"])if(A[k]){A[k].setLoop(T.LoopOnce,1);A[k].clampWhenFinished=false}
  let jaw=null;m.traverse(o=>{if(o.isBone&&o.name==="mandibula")jaw=o});
  /* bola de fuego: núcleo opaco + llama y halo aditivos (colores de vértice de Blender) */
  const fm={};fb.scene.traverse(o=>{if(o.isMesh)fm[o.name]=o.geometry});
  const mN=new T.MeshBasicMaterial({vertexColors:true,fog:false}),
        mL=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,fog:false}),
        mH=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide});
  const cv=document.createElement("canvas");cv.width=cv.height=64;const c2=cv.getContext("2d"),gr=c2.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,"rgba(255,240,170,1)");gr.addColorStop(.35,"rgba(255,140,30,.7)");gr.addColorStop(1,"rgba(255,60,0,0)");c2.fillStyle=gr;c2.fillRect(0,0,64,64);
  const glowT=new T.CanvasTexture(cv);if(T.SRGBColorSpace)glowT.colorSpace=T.SRGBColorSpace;
  const mkBall=()=>{const b=new T.Group,n=new T.Mesh(fm.nucleo,mN),l=new T.Mesh(fm.llama,mL),h=new T.Mesh(fm.halo,mH);
   const s=new T.Sprite(new T.SpriteMaterial({map:glowT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(3.2);
   for(const x of[n,l,h,s])x.frustumCulled=false;b.add(n,l,h,s);b.userData={l,h,s};b.visible=false;return b};
  const pm=new T.SpriteMaterial({map:glowT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
  M={g,mix,A,jaw,mkBall,pm,cur:null};return M})}
function play(n,fade){if(!M||!M.A[n])return;const a=M.A[n];if(M.cur===a&&n!=="Lanzar"&&n!=="Golpe"&&n!=="Rugido")return;a.reset().setEffectiveWeight(1).play();if(M.cur&&M.cur!==a)M.cur.crossFadeTo(a,fade||.18,false);M.cur=a}
function back(){if(!M)return;const a=M.A.Aleteo;a.reset().play();if(M.cur&&M.cur!==a)M.cur.crossFadeTo(a,.25,false);M.cur=a}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drJFBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(70vw,290px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#ffe9b0;text-shadow:0 1px 2px #000;text-align:center;display:none}#drJFBar .bk{height:18px;border:2px solid #5a1a06;border-radius:10px;background:#2a0c04cc;overflow:hidden;margin-top:2px;box-shadow:0 0 10px #ff5a0088}#drJFBar .bf{height:100%;background:linear-gradient(90deg,#ffd04a,#ff6a1a 55%,#c41c0c);transition:width .25s}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drJFBar";bar.innerHTML='<div>🔥 Pterodáctilo de Fuego · JEFE FINAL · <span class="h">esquiva el fuego, lanza 🦴</span></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf")}
const setBar=()=>{if(fillEl)fillEl.style.width=Math.max(0,hp/max*100)+"%"};
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
function boneMesh(T){const g=new T.Group,m=new T.MeshLambertMaterial({color:0xfff2d0,emissive:0x665533});for(const s of[-1,1])for(const z of[-.13,.13]){const b=new T.Mesh(new T.SphereGeometry(.24,10,8),m);b.position.set(s*.55,0,z);g.add(b)}g.add(new T.Mesh(new T.CylinderGeometry(.11,.11,1.1,8).rotateZ(Math.PI/2),m));return g}
/* ---------- empezar / terminar ---------- */
F.start=function(){if(F.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;cfg=CFG[dif()]||CFG.easy;hp=max=cfg.hp;t=0;stT=0;state="in";atkT=3.2;boneT=1.4;gT=7;hit=0;enojo=false;pend=true;mkBar();
 const B=window.drPteroBoss;if(B)B.on=true; /* así el resto del juego sabe que hay jefe (sin meteoritos ni T-Rex de frente) */
 load(G.T).then(m=>{pend=false;if(!m.g.parent)G.sc.add(m.g);m.g.visible=true;m.g.position.set(0,1.5,95);m.g.rotation.set(.08,0,0);m.g.scale.setScalar(1);back();F.on=true;bar.style.display="block";setBar();
  toast("🔥 ¡Llega el PTERODÁCTILO DE FUEGO, el jefe final del Mundo 1! Esquiva sus bolas de fuego y lánzale 🦴",3.2);last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}).catch(e=>{pend=false;if(B)B.on=false;console.warn("jefe final",e)})};
F.stop=function(){const was=F.on||pend;F.on=false;pend=false;if(M){M.g.visible=false;M.mix.stopAllAction();M.cur=null}for(const s of shots)if(s.m.parent)s.m.parent.remove(s.m);shots=[];for(const b of balls){b.m.visible=false;b.on=false}for(const p of puffs){p.s.visible=false;p.on=false}if(bar)bar.style.display="none";if(was&&window.drPteroBoss)window.drPteroBoss.on=false};
F.prueba=function(){setW(3);return"Listo: el próximo jefe del Mundo 1 será el Pterodáctilo de Fuego"};
F.victorias=getW;
/* prueba: hace que lance ya una bola de fuego a tu carril */
F.disparo=function(){const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!F.on||!M||!G||!A)return false;play("Lanzar",.12);setTimeout(()=>fire(G,A,A.lane()),430);return true};
/* ---------- bolas de fuego ---------- */
const v3=()=>new (window.drGet().T.Vector3)();
function fire(G,A,ln){let b=balls.find(x=>!x.on);if(!b){if(balls.length>=8)return;b={m:M.mkBall(),on:false,pt:0};G.sc.add(b.m);balls.push(b)}
 const p=v3();if(M.jaw)M.jaw.getWorldPosition(p);else p.copy(M.g.position).add({x:0,y:3,z:0});p.z-=.9;p.y-=.4;
 b.on=true;b.hit=false;b.m.visible=true;b.m.position.copy(p);b.x0=p.x;b.y0=p.y;b.z0=p.z;b.tx=LANES[ln];b.k=0;b.T=Math.max(.6,(p.z+2)/cfg.vel*(enojo?.85:1));b.m.scale.setScalar(1.25);b.ph=Math.random()*9}
function puff(G,b){let p=puffs.find(x=>!x.on);if(!p){if(puffs.length>=48)return;p={s:new (G.T.Sprite)(M.pm),on:false};p.s.frustumCulled=false;G.sc.add(p.s);puffs.push(p)}
 p.on=true;p.t=0;p.s.visible=true;p.s.position.copy(b.m.position);p.s.position.x+=(Math.random()-.5)*.5;p.s.position.y+=(Math.random()-.5)*.5;p.s.scale.setScalar(1.6+Math.random())}
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!F.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
 if(G.state!=="play"&&G.state!=="ready"){F.stop();return}
 if(G.paused)return;
 M.mix.update(dt);step(dt,G,A)}
function step(dt,G,A){t+=dt;stT+=dt;const g=M.g;
 if(M.cur&&M.cur!==M.A.Aleteo&&!M.cur.isRunning())back();
 if(state==="in"){const k=Math.min(1,stT/2.6),e=1-(1-k)*(1-k);g.position.set(Math.sin(t*cfg.sway)*2.4,1.5+Math.sin(t*5)*.2,95-(95-22)*e);if(k>=1){state="fight";stT=0;play("Rugido")}}
 else if(state==="fight"){g.position.set(Math.sin(t*cfg.sway)*2.4+Math.sin(t*cfg.sway*2.3)*.4,1.5+Math.sin(t*4.2)*.22,22+Math.sin(t*.8)*2);g.rotation.set(.08,0,Math.sin(t*cfg.sway)*.1);
  atkT-=dt;if(atkT<=0){atkT=cfg.gap*(enojo?.75:1);play("Lanzar",.12);const ln=Math.random()<.65?A.lane():Math.floor(Math.random()*3);
   setTimeout(()=>{if(F.on&&state==="fight"){fire(G,A,ln);if(enojo&&Math.random()<.6){let l2=(ln+1+Math.floor(Math.random()*2))%3;fire(G,A,l2)}}},430)}
  boneT-=dt;if(boneT<=0){boneT=cfg.bone;A.put2("bone",Math.floor(Math.random()*3),70,.9)}
  gT-=dt;if(gT<=0){gT=10+Math.random()*4;A.put2("gbone",Math.floor(Math.random()*3),70,1)}
  if(stT>95){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El Pterodáctilo de Fuego se escapó. ¡Vuelve a intentarlo!",2.4)}}
 else if(state==="dead"){g.position.y+=dt*(10+stT*12);g.position.z+=dt*8;g.rotation.z+=dt*9;g.rotation.x+=dt*4;if(stT>2.4)F.stop()}
 else if(state==="flee"){g.position.y+=dt*10;g.position.z+=dt*14;if(stT>2.6)F.stop()}
 if(hit>0){hit-=dt;g.scale.setScalar(1+.12*Math.sin(hit*40))}else g.scale.setScalar(1);
 /* huesos lanzados por el jugador */
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.55;const k=Math.min(1,s.t),tp=g.position;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(tp.y+2.2-s.y0)*k+Math.sin(k*Math.PI)*2.5,s.z0+(tp.z-s.z0)*k);s.m.rotation.z+=dt*14;s.m.rotation.x+=dt*6;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(state==="fight"){hp-=s.d;hit=.45;setBar();play("Golpe",.08);
   if(!enojo&&hp<=max/2){enojo=true;setTimeout(()=>F.on&&play("Rugido"),500);toast("🔥 ¡El Pterodáctilo de Fuego está furioso! Ahora lanza dos bolas",2.2)}
   if(hp<=0)win()}}}
 /* bolas de fuego */
 const px=A.px(),py=A.py?A.py():0;
 for(const b of balls){if(!b.on)continue;b.k+=dt/b.T;const k=b.k,m=b.m;
  m.position.set(b.x0+(b.tx-b.x0)*Math.min(1,k*1.25),b.y0+(1.1-b.y0)*Math.min(1,k*1.1),b.z0+(-2-b.z0)*k);
  const f=1+.12*Math.sin((t+b.ph)*31)+.08*Math.sin((t+b.ph)*17);m.userData.l.scale.set(f,f*1.05,f);m.userData.h.scale.setScalar(1.15-.15*Math.sin((t+b.ph)*23));m.userData.h.rotation.z+=dt*5;m.userData.l.rotation.z-=dt*3;m.userData.s.material.opacity=.75+.25*Math.sin((t+b.ph)*29);
  m.rotation.set(.2,0,0); /* la cola de llamas mira hacia el jefe */
  b.pt-=dt;if(b.pt<=0){b.pt=.045;puff(G,b)}
  if(!b.hit&&Math.abs(m.position.z)<.9&&Math.abs(m.position.x-px)<1.05&&py<1.5){b.hit=true;try{A.hurt(null)}catch(e){}}
  if(k>=1){b.on=false;m.visible=false}}
 for(const p of puffs){if(!p.on)continue;p.t+=dt;const k=p.t/.38;if(k>=1){p.on=false;p.s.visible=false;continue}p.s.position.y+=dt*1.2;p.s.position.z+=dt*6;p.s.scale.multiplyScalar(1-dt*1.6)}
}
function win(){state="dead";stT=0;if(bar)bar.querySelector(".h").textContent="¡Derrotado!";for(const b of balls){b.on=false;b.m.visible=false}
 setW(0);try{localStorage.setItem("drJefeFinalWins",String((+(localStorage.getItem("drJefeFinalWins")||0))+1))}catch(e){}
 try{window.drBossEsc&&window.drBossEsc()}catch(e){}toast("🏆 ¡Derrotaste al Pterodáctilo de Fuego, el jefe final del Mundo 1!",3)}
/* ---------- engancharse al jefe de los huesos (sin cambiarlo) ---------- */
const iv=setInterval(()=>{const B=window.drPteroBoss;if(!B||!window.drBossEsc||!window.drBoneGot)return;clearInterval(iv);
 const st0=B.start,sp0=B.stop,esc0=window.drBossEsc,bone0=window.drBoneGot;
 B.start=function(){if(!F.on&&!pend&&(getW()>=3||siempre()))return F.start();return st0.apply(this,arguments)};
 B.stop=function(){if(F.on||pend){F.stop();return}return sp0.apply(this,arguments)};
 window.drBossEsc=function(){const r=esc0.apply(this,arguments);if(B.on&&!F.on){const w=Math.min(3,getW()+1);setW(w);
   setTimeout(()=>toast(w>=3?"🔥 ¡3 de 3! En la próxima carrera te espera el PTERODÁCTILO DE FUEGO":"🦴 Pterodáctilo de los huesos derrotado: "+w+" de 3 para el jefe final",2.8),2600)}return r};
 window.drBoneGot=function(strong){if(!F.on)return bone0.apply(this,arguments);if(state!=="fight")return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A)return;const m=boneMesh(G.T);m.position.set(A.px(),1.4,0);G.sc.add(m);if(strong)m.scale.setScalar(1.8);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:strong?3:1})};
 /* precarga (sin tirón al aparecer) cuando ya faltan pocas victorias */
 const pre=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal)return;clearInterval(pre);if(getW()>=2||siempre())load(G.T).then(m=>{m.g.visible=false;if(!m.g.parent)G.sc.add(m.g)}).catch(()=>{})},1500)},400);
})();
