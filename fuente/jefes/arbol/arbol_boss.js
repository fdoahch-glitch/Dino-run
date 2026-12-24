/* ===== JEFE DEL MUNDO 3 (Toqui) · "Árbol Guardián" =====
   Modelo del usuario (árbol con cara), aligerado y con 21 huesos + 8 animaciones hechos en Blender (fuente/jefes/arbol/arbol_jefe.py).
   Los 3 chicos usan su propio modelo, el ARBOLITO GUARDIÁN (arbol_chico.glb, ~10 mil triángulos): el mismo árbol en miniatura,
   con copa compacta, ojos grandes y cara amable (arbol_jefe.py ... chico + chico.py), mismos huesos y animaciones.
   Misma lógica que el Mundo 1: 3 árboles guardianes chicos seguidos (corriendo ~16-22 s entre ellos) y, ~7 s después, el árbol gigante.
   Solo al vencer al gigante se da el premio del jefe y se desbloquea el siguiente mundo (drBossEscBase, mejoras_inmodule.js).
   Cada árbol corre frente a Alan, salta, grita, abre y cierra la boca y le lanza ROCAS del Toqui 2.0 que hay que saltar.
   Se derrotan con 🦴 / 🟡 igual que al pterodáctilo. El gigante, con la mitad de vida, se enfurece (grita, lanza dos rocas y tiembla).
   Pruebas: localStorage drArbolSiempre="1" (empieza directo por el gigante), drArbolBoss.estado()/acelerar(t)/disparo()/ver(anim). */
(function(){
const siempre=()=>{try{return localStorage.getItem("drArbolSiempre")==="1"}catch(e){return false}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const CFG={
 small:{easy:{hp:4,gap:3.4,vel:21,sway:.8,bone:2.0},medium:{hp:6,gap:2.9,vel:24,sway:1,bone:2.2},hard:{hp:9,gap:2.4,vel:27,sway:1.3,bone:2.4},extreme:{hp:12,gap:2.0,vel:30,sway:1.6,bone:2.6}},
 giant:{easy:{hp:10,gap:2.7,vel:23,sway:.7,bone:2.0},medium:{hp:14,gap:2.3,vel:26,sway:.9,bone:2.2},hard:{hp:18,gap:1.9,vel:29,sway:1.1,bone:2.4},extreme:{hp:24,gap:1.5,vel:32,sway:1.4,bone:2.6}}};
const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4]/* el MISMO arreglo del juego: en el teléfono los carriles se ensanchan (≈3,56) */,SM={h:7.4,z:22,id:"menor"},GI={h:16,z:28,id:"drArbolGLB"};
const F={on:false,act:false};window.drArbolBoss=F;
let M=null,MS={},pend=false,kind="small",state="in",stT=0,t=0,hp=0,max=0,cfg=null,sz=SM,atkT=2,boneT=1,gT=6,hit=0,enojo=false,f3=false,last=0,raf=0,
    shots=[],rocks=[],thr=null,hand=null,handRock=null,bar=null,fillEl=null,titleEl=null,seq=0,pendK=null,pendT=0,rockGeo=null,shake=0;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer};
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
/* ---------- modelo + animaciones ---------- */
const LP={};let crudo=null;
/* 23-dic: los 3 mini jefes son el mismo árbol con copa otoñal y a media altura; arbol_chico.glb queda solo para los atacantes que corren */
const lee=()=>crudo||(crudo=new Promise((res,rej)=>{const GL=window.GLTFLoaderLocal,bin=b64(GI.id);if(!GL||!bin)return rej("sin árbol");try{new GL().parse(bin,"",res,rej)}catch(e){rej(e)}}).then(gl=>({[GI.id]:gl,[SM.id]:{scene:window.drCopiaJefe(gl.scene,[1,.74,.5]),animations:gl.animations}})));
function load(T,id){id=id||GI.id;if(MS[id])return Promise.resolve(MS[id]);if(LP[id])return LP[id];
 return LP[id]=lee().then(G2=>{const gl=G2[id];
  const m=gl.scene;let jaw=null,mano=null;
  m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;if(o.material)o.material.side=T.DoubleSide}if(o.isBone){if(o.name==="mandibula")jaw=o;if(/^mano\.?R$/.test(o.name))mano=o}});
  m.updateMatrixWorld(true);const bx=new T.Box3().setFromObject(m),ctr=bx.getCenter(new T.Vector3());
  const g=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);g.add(piv);
  piv.rotation.y=Math.PI; /* el modelo mira a +z: se gira para mirar a Alan */
  const H=Math.max(bx.getSize(new T.Vector3()).y,.01);
  const mix=new T.AnimationMixer(m),A={};for(const c of gl.animations)A[c.name]=mix.clipAction(c);
  for(const k of["Lanzar","Gritar","Golpe","Saltar","Boca"])if(A[k]){A[k].setLoop(T.LoopOnce,1);A[k].clampWhenFinished=false}
  if(A.Caer){A.Caer.setLoop(T.LoopOnce,1);A.Caer.clampWhenFinished=true}
  MS[id]={g,piv,H,mix,A,jaw,mano,cur:null};return MS[id]})}
function play(n,fade){if(!M||!M.A[n])return;const a=M.A[n];if(M.cur===a&&n==="Correr")return;a.reset().setEffectiveWeight(1).play();if(M.cur&&M.cur!==a)M.cur.crossFadeTo(a,fade||.18,false);M.cur=a}
function back(){if(!M)return;const a=M.A.Correr;a.reset().play();if(M.cur&&M.cur!==a)M.cur.crossFadeTo(a,.22,false);M.cur=a}
/* ---------- rocas (las del Toqui 2.0) ---------- */
function rockMesh(G){const T=G.T,M4=window.drM4,K=M4&&M4.K,geo=K&&(K.obst_roca||K.roca_1);
 const mat=(M4&&M4.mats&&M4.mats.prop)||new T.MeshLambertMaterial({color:0x8a7358});
 const mesh=new T.Mesh(geo||new T.DodecahedronGeometry(.8,0),mat);mesh.frustumCulled=false;mesh.castShadow=false;mesh.scale.setScalar(geo?.85:1);return mesh}
function getRock(G){let r=rocks.find(x=>!x.on);if(!r){if(rocks.length>=8)return null;r={m:rockMesh(G),on:false};G.sc.add(r.m);rocks.push(r)}return r}
const v3=T=>new T.Vector3;
function handPos(G,out){if(M.mano)M.mano.getWorldPosition(out);else out.set(M.g.position.x,M.g.position.y+sz.h*.4,M.g.position.z-1);return out}
function launch(G,A,ln){const r=getRock(G);if(!r)return;const p=handPos(G,v3(G.T));
 r.on=true;r.hit=false;r.m.visible=true;r.m.position.copy(p);r.x0=p.x;r.y0=Math.max(p.y,2);r.z0=p.z;r.tx=LANES[ln];r.k=0;
 r.T=Math.max(.8,(p.z+2)/cfg.vel*(enojo?.85:1));r.sp=new G.T.Vector3((Math.random()-.5)*5,(Math.random()-.5)*3,-5-Math.random()*4)}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drABar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(70vw,290px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#eaffc8;text-shadow:0 1px 2px #000;text-align:center;display:none}#drABar .bk{height:18px;border:2px solid #2c3d0e;border-radius:10px;background:#16200acc;overflow:hidden;margin-top:2px;box-shadow:0 0 10px #7ccf3a88}#drABar .bf{height:100%;background:linear-gradient(90deg,#c9e86a,#6fbf2f 55%,#2f7a14);transition:width .25s}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drABar";bar.innerHTML='<div><span class="t"></span> · <span class="h">¡salta las rocas!</span></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf");titleEl=bar.querySelector(".t")}
const setBar=()=>{if(fillEl)fillEl.style.width=Math.max(0,hp/max*100)+"%"};
function boneMesh(T){const g=new T.Group,m=new T.MeshLambertMaterial({color:0xfff2d0,emissive:0x665533});for(const s of[-1,1])for(const z of[-.13,.13]){const b=new T.Mesh(new T.SphereGeometry(.24,10,8),m);b.position.set(s*.55,0,z);g.add(b)}g.add(new T.Mesh(new T.CylinderGeometry(.11,.11,1.1,8).rotateZ(Math.PI/2),m));return g}
/* ---------- empezar / terminar un combate ---------- */
function fight(k){if(F.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;kind=k;sz=k==="giant"?GI:SM;cfg=CFG[k][dif()]||CFG[k].easy;hp=max=cfg.hp;t=0;stT=0;state="in";atkT=3;boneT=1.4;gT=7;hit=0;enojo=false;f3=false;thr=null;shake=0;pend=true;F.act=true;mkBar();
 load(G.T,sz.id).then(m=>{pend=false;if(!F.act)return;if(M&&M!==m){M.g.visible=false;M.mix.stopAllAction();M.cur=null}M=m;if(!m.g.parent)G.sc.add(m.g);m.g.visible=true;m.g.position.set(0,0,95);m.g.rotation.set(0,0,0);m.piv.scale.setScalar(sz.h/m.H);m.g.scale.setScalar(1);
  m.mix.stopAllAction();m.cur=null;back();F.on=true;
  titleEl.textContent=k==="giant"?"🌳 Árbol Guardián · JEFE FINAL":"🌳 Árbol menor "+(seq+1)+" de 3";bar.style.display="block";setBar();bar.querySelector(".h").textContent="¡salta las rocas!";
  if(k==="giant"){state="esp";m.g.position.set(0,0,sz.z);bar.style.display="none";window.drEntrada.run({g:m.g,h:GI.h,ancho:15,foco:.52,desde:-14,nombre:"Árbol Guardián",sub:"Guardián del Valle del Toqui",color:"#3c7a14",ruge:()=>play("Gritar",.12)},()=>{if(!F.on||state!=="esp")return;state="fight";stT=0;t=0;atkT=2.2;bar.style.display="block";toast("🌳 ¡Salta sus rocas y lánzale 🦴!",3)})}
  else{try{window.drEntrada.mini(seq+1,"Árbol menor","#8a5a14")}catch(e){}setTimeout(()=>F.on&&toast("🌳 ¡Salta sus rocas y lánzale 🦴!",3),2400)}
  last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}).catch(e=>{pend=false;F.act=false;console.warn("árbol",e)})}
function endFight(){F.on=false;pend=false;thr=null;if(handRock)handRock.visible=false;if(M){M.g.visible=false;M.mix.stopAllAction();M.cur=null}
 for(const s of shots)if(s.m.parent)s.m.parent.remove(s.m);shots=[];for(const r of rocks){r.on=false;r.m.visible=false}if(bar)bar.style.display="none"}
F.stop=function(){endFight();F.act=false;seq=0;pendK=null};
F.start=function(){if(F.act)return;seq=0;pendK=null;fight(siempre()?"giant":"small")};
F.disparo=function(){const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!F.on||!M||!G||!A)return false;play("Lanzar",.12);thr={t:0,ln:A.lane()};return true};
F.ver=n=>{if(M)play(n,.1)};
F.entre=()=>!!pendK&&pendT>4&&!F.on;F.estado=()=>({seq,siguiente:pendK,falta:Math.round(pendT*10)/10,tipo:kind,estado:state,vida:hp,max,anim:M&&M.cur?M.cur.getClip().name:null});F.acelerar=x=>{pendT=Math.min(pendT,x)};
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!F.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
 if(G.state!=="play"&&G.state!=="ready"){F.stop();return}
 if(G.paused)return;
 M.mix.update(dt);step(dt,G,A)}
const act=(n,d)=>{play(n,d)};
function step(dt,G,A){t+=dt;stT+=dt;const g=M.g,T=G.T;
 if(M.cur&&M.cur!==M.A.Correr&&M.cur!==M.A.Caer&&!M.cur.isRunning())back();
 if(state==="in"){const k=Math.min(1,stT/3),e=1-(1-k)*(1-k);g.position.set(Math.sin(t*cfg.sway)*2.4*e,0,95-(95-sz.z)*e);if(k>=1){state="fight";stT=0;act("Gritar")}}
 else if(state==="esp"){} /* entrada con cámara cercana (entrada_inmodule.js) */
 else if(state==="fight"){
  g.position.set(Math.sin(t*cfg.sway)*2.4+Math.sin(t*cfg.sway*2.3)*.4,0,sz.z+Math.sin(t*.8)*1.5);g.rotation.z=Math.sin(t*cfg.sway)*.04;
  /* ataques: sobre todo lanzar rocas; de vez en cuando salta, abre la boca o grita */
  atkT-=dt;if(atkT<=0&&!thr){atkT=cfg.gap*(f3?.66:enojo?.75:1);const r=Math.random();
   if(r<.72){act("Lanzar",.12);thr={t:0,ln:Math.random()<.65?A.lane():Math.floor(Math.random()*3),n:(enojo&&Math.random()<.6)?2:1}}
   else if(r<.84){act("Saltar",.1);shake=.0}
   else if(r<.93){act("Boca",.12)}
   else{act("Gritar",.15)}}
  if(thr){thr.t+=dt;
   if(!handRock&&thr.t>.3){handRock=rockMesh(G);handRock.scale.multiplyScalar(.7);G.sc.add(handRock);handRock.visible=false}
   if(handRock&&thr.t>.33&&thr.t<1.0){handRock.visible=true;handPos(G,handRock.position);handRock.position.y+=.2}else if(handRock)handRock.visible=false;
   if(thr.t>=1.0){const n=thr.n||1,ln=thr.ln;launch(G,A,ln);if(n>1)launch(G,A,(ln+1+Math.floor(Math.random()*2))%3);if(f3&&kind==="giant")for(const [dly,d] of [[650,1],[1300,2]])setTimeout(()=>{if(F.on&&state==="fight")launch(G,A,(ln+d)%3)},dly);thr=null;if(handRock)handRock.visible=false}}
  boneT-=dt;if(boneT<=0){boneT=cfg.bone;A.put2("bone",Math.floor(Math.random()*3),70,.9)}
  gT-=dt;if(gT<=0){gT=10+Math.random()*4;A.put2("gbone",Math.floor(Math.random()*3),70,1)}
  if(stT>(kind==="giant"?95:60)){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El Árbol Guardián se escapó. ¡Vuelve a intentarlo!",2.4)}}
 else if(state==="dead"){if(stT>(kind==="giant"?2.5:2.1))g.position.y-=dt*(kind==="giant"?1.5+(stT-2.5)*5:1.6); /* el gigante vuelve a la tierra */if(stT>(kind==="giant"?4.6:3.4)){endFight();if(!pendK)F.act=false}}
 else if(state==="flee"){g.rotation.y=Math.PI;g.position.z+=dt*14;if(stT>2.6)F.stop()}
 if(hit>0){hit-=dt;M.piv.scale.setScalar(sz.h/M.H*(1+.05*Math.sin(hit*40)))}
 /* el suelo tiembla un poco cuando salta o grita */
 /* huesos lanzados por el jugador */
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.55;const k=Math.min(1,s.t),tp=g.position,ty=sz.h*.5;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(ty-s.y0)*k+Math.sin(k*Math.PI)*2.5,s.z0+(tp.z-s.z0)*k);s.m.rotation.z+=dt*14;s.m.rotation.x+=dt*6;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(state==="fight"){hp-=s.d;window.drFases&&window.drFases.golpe(g,ty,"#d8f08a",hp<=0);hit=.45;setBar();if(!thr)act("Golpe",.08);
   if(kind==="giant"&&!enojo&&hp<=max*2/3){enojo=true;setTimeout(()=>F.on&&state==="fight"&&act("Gritar"),500);try{window.drFases.cambio("Árbol Guardián",2,"El árbol ruge y lanza dos rocas a la vez")}catch(e){}}
   else if(kind==="giant"&&enojo&&!f3&&hp<=max/3){f3=true;setTimeout(()=>F.on&&state==="fight"&&act("Gritar"),500);try{window.drFases.cambio("Árbol Guardián",3,"Ráfaga de rocas: una por carril, salta una tras otra")}catch(e){}}
   if(hp<=0)win()}}}
 /* rocas lanzadas: caen en arco y ruedan hacia Alan; se saltan */
 const px=A.px(),py=A.py?A.py():0;
 for(const r of rocks){if(!r.on)continue;r.k+=dt/r.T;const k=r.k,m=r.m,KL=.55;
  const z=r.z0+(-2-r.z0)*k,x=r.x0+(r.tx-r.x0)*Math.min(1,k*1.3);let y;
  if(k<KL){const u=k/KL;y=r.y0+(.85-r.y0)*u*u+Math.sin(u*Math.PI)*2.2}else{const u=(k-KL)/(1-KL);y=.85+Math.abs(Math.sin(u*9))*.18}
  m.position.set(x,y,z);m.rotation.x+=dt*(k<KL?4:10);m.rotation.z+=dt*3;
  if(!r.hit&&Math.abs(z)<.95&&Math.abs(x-px)<1.15&&py<1.5){r.hit=true;try{A.hurt(null,"una roca del árbol|salta o cambia de carril")}catch(e){}}
  if(k>=1){r.on=false;m.visible=false}}
}
function win(){try{window.drFases&&window.drFases.final()}catch(e){}state="dead";stT=0;if(thr){thr=null;if(handRock)handRock.visible=false}for(const r of rocks){r.on=false;r.m.visible=false}
 if(bar)bar.querySelector(".h").textContent="¡Derrotado!";act("Caer",.1);
 if(kind==="giant"){try{localStorage.setItem("drArbolWins",String((+(localStorage.getItem("drArbolWins")||0))+1))}catch(e){}
  try{window.drBossEscBase&&window.drBossEscBase()}catch(e){}try{window.drEntrada.derrota({g:M.g,h:GI.h,ancho:15,foco:.52,nombre:"Árbol Guardián",color:"#3c7a14",libre:"El Chilesaurio queda libre",mundo:2})}catch(e){console.warn(e)}
  F.act=false;seq=0;pendK=null}
 else{try{window.drM100("n")}catch(e){}seq++;if(seq<3){pendK="small";pendT=16+Math.random()*6;toast("🌳 ¡Derrotaste al "+["primer","segundo","tercer"][seq-1]+" árbol menor! Sigue corriendo: faltan "+(3-seq),2.8)}
  else{pendK="giant";pendT=24;toast("🌳 ¡Derrotaste a los 3 árboles menores! Sigue corriendo... algo grande anda cerca",3)}}}
/* ---------- enganches con el juego ---------- */
const iv=setInterval(()=>{if(!window.drBossAPI||!window.drBoneGot||!window.drReviveReset||!window.drBossEscBase||!window.drGet)return;clearInterval(iv);
 const bone0=window.drBoneGot,rr0=window.drReviveReset;
 window.drBoneGot=function(strong){if(!F.act)return bone0.apply(this,arguments);if(!F.on||state!=="fight")return;const G=window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;const m=boneMesh(G.T);m.position.set(A.px(),1.4,0);G.sc.add(m);m.scale.setScalar(strong?3.2:2.2);shots.push({m,t:0,x0:A.px(),y0:1.4,z0:0,d:strong?3:1})};
 window.drReviveReset=function(){F.stop();return rr0.apply(this,arguments)};
 /* cuenta atrás hasta el siguiente árbol (solo corre mientras se juega, sin pausa) */
 setInterval(()=>{if(!pendK)return;const G=window.drGet&&window.drGet();if(!G||G.state!=="play"||G.paused)return;pendT-=.1;
  if(pendT<=0&&!F.on&&!pend){const k=pendK;pendK=null;fight(k)}},100);
 /* precarga (sin tirón al aparecer): solo cuando se corre el Mundo 3 */
 const pre=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal||G.WIN!==2||G.state!=="play")return;clearInterval(pre);
  for(const id of[SM.id,GI.id])load(G.T,id).then(m=>{if(m!==M||!F.on)m.g.visible=false;if(!m.g.parent)G.sc.add(m.g);}).catch(()=>{})},1500)},400);
})();
