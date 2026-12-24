/* ===== JEFE DE CERRO GUIDO (Magallanes, Stegouros) · "Guardián de Roca" =====
   Los 3 atacantes son la versión MINI y amigable del mismo gólem (golem_mini.py: más simple, arenisca clara, cabeza grande y ojos).
   Modelo del usuario (gólem de piedra con musgo y corazón de cristal, hecho con Meshy), aligerado a ~27 mil triángulos.
   Conserva sus 24 huesos y sus 2 animaciones (Caminar, Correr) y suma 6 hechas en Blender (fuente/jefes/golem/golem_jefe.py):
   Quieto, Gritar, Golpear (golpe al suelo), Lanzar, Golpe (recibe golpe) y Caer (derrumbe).
   Igual que los otros mundos: 3 guardianes chicos seguidos (corriendo ~16-22 s entre ellos) y, ~7 s después, el gigante.
   Solo al vencer al gigante se da el premio del jefe y se desbloquea el siguiente mundo (drBossEscBase, mejoras_inmodule.js).
   Ataques (siempre queda al menos un carril libre):
     · (solo los mini) llegan de lejos CORRIENDO, gritan y EMBISTEN corriendo por un carril hacia Alan: no se saltan, hay que cambiarse
       de carril. Después vuelven a entrar corriendo desde lejos. (23-dic: ya no se hacen bolita, pedido del usuario.)
     · Golpear: golpea el suelo y brotan COLUMNAS DE ROCA en 1 carril (2 si está furioso). No se saltan: hay que cambiar de carril.
       Antes del golpe el carril se marca con una grieta brillante.
     · Lanzar: arranca una COSTILLA FÓSIL y la lanza; cae atravesada en un carril y hay que saltarla.
   Se vence con CRISTALES DE PODER GEOLÓGICO que salen en la pista: al tomarlos, Alan se los lanza y la piedra se quiebra.
   Si el jugador tiene la pieza "Cristal de Poder Geológico" (z7, tienda/piezas especiales), cada cristal hace el doble de daño.
   El gigante, con la mitad de vida, se enfurece (grita, columnas en 2 carriles y 2 costillas).
   Al vencerlo se derrumba y se hace trizas: el Stegouros que tenía prisionero queda libre.
   Pruebas: localStorage drGolemSiempre="1" (empieza directo por el gigante), drGolemBoss.estado()/acelerar(t)/ver(anim)/
   golpear()/lanzar()/embestir()/cristal() (lanza un cristal como si lo hubieras tomado). */
(function(){
const siempre=()=>{try{return localStorage.getItem("drGolemSiempre")==="1"}catch(e){return false}};
const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
const tieneCristal=()=>{try{const s=window.drSV;return!!(s&&s.shopOwn&&s.shopOwn.indexOf("z7")>=0)}catch(e){return false}};
const CFG={
 small:{easy:{hp:4,gap:3.6,sway:.8,cry:2.0,vel:20},medium:{hp:6,gap:3.1,sway:1,cry:2.2,vel:23},hard:{hp:9,gap:2.6,sway:1.3,cry:2.4,vel:26},extreme:{hp:12,gap:2.2,sway:1.6,cry:2.6,vel:29}},
 giant:{easy:{hp:10,gap:3.0,sway:.7,cry:2.0,vel:22},medium:{hp:14,gap:2.6,sway:.9,cry:2.2,vel:25},hard:{hp:18,gap:2.2,sway:1.1,cry:2.4,vel:28},extreme:{hp:24,gap:1.8,sway:1.4,cry:2.6,vel:31}}};
const LANES=window.drLanes=window.drLanes||[2.4,0,-2.4]/* el MISMO arreglo del juego: en el teléfono los carriles se ensanchan (≈3,56) */,SM={h:7,z:22},GI={h:14.6,z:29};
const F={on:false,act:false};window.drGolemBoss=F;
let M=null,pend=false,kind="small",state="in",stT=0,t=0,hp=0,max=0,cfg=null,sz=SM,atkT=2,cryT=1,hit=0,enojo=false,f3=false,last=0,raf=0,
    shots=[],cols=[],ribs=[],crys=[],chips=[],cracks=[],slam=null,thr=null,handRib=null,bar=null,fillEl=null,titleEl=null,seq=0,pendK=null,pendT=0,R={},RC=1,zFrom=95,roll=null;
const b64=id=>{const el=document.getElementById(id);if(!el)return null;return Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer};
const toast=(m,d)=>{try{(window.drToast||(()=>{}))(m,d)}catch(e){}};
/* ---------- modelo + animaciones ---------- */
/* 24-dic: el gólem se confundía con el fondo de piedra. Los menores son de roca anaranjada con el borde encendido */
const brilla=m=>{const v=new Set;m.traverse(o=>{if(o.isMesh)for(const x of[].concat(o.material))if(!v.has(x)){v.add(x);window.drBorde(x,0xff7a1c,.9)}});return m};
let crudo=null;/* 23-dic: los 3 mini jefes son el mismo guardián, de piedra rojiza y a media altura; golem_mini.glb queda solo para los atacantes que corren */
const lee=()=>crudo||(crudo=new Promise((res,rej)=>{const GL=window.GLTFLoaderLocal,bin=b64("drGolemGLB");if(!GL||!bin)return rej("sin guardián");try{new GL().parse(bin,"",res,rej)}catch(e){rej(e)}}).then(gl=>({giant:gl,small:{scene:brilla(window.drCopiaJefe(gl.scene,[1.75,1.02,.6])),animations:gl.animations}})));
const MS={},LP={};
function load(T,k){k=k==="giant"?"giant":"small";if(MS[k])return Promise.resolve(MS[k]);if(LP[k])return LP[k];
 return LP[k]=lee().then(G2=>{const gl=G2[k];
  const m=gl.scene;let mano=null,mats=[];
  m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;if(o.material){o.material.side=T.FrontSide;mats.push(o.material)}}if(o.isBone&&o.name==="RightHand")mano=o});
  m.updateMatrixWorld(true);const bx=new T.Box3().setFromObject(m),ctr=bx.getCenter(new T.Vector3());
  const g=new T.Group,rol=new T.Group,piv=new T.Group;piv.add(m);m.position.set(-ctr.x,-bx.min.y,-ctr.z);rol.add(piv);g.add(rol); /* rol: inclina todo el cuerpo al embestir */
  piv.rotation.y=Math.PI; /* el modelo mira a +z: se gira para mirar a Alan */
  const H=Math.max(bx.getSize(new T.Vector3()).y,.01);
  const mix=new T.AnimationMixer(m),A={};for(const c of gl.animations)A[c.name]=mix.clipAction(c);
  for(const k of["Lanzar","Gritar","Golpe","Golpear"])if(A[k]){A[k].setLoop(T.LoopOnce,1);A[k].clampWhenFinished=false}
  for(const k of["Caer","Bolita"])if(A[k]){A[k].setLoop(T.LoopOnce,1);A[k].clampWhenFinished=true}
  return MS[k]={g,rol,piv,H,mix,A,mano,mats,cur:null}})}
function play(n,fade){if(!M||!M.A[n])return;const a=M.A[n];if(M.cur===a&&n==="Correr")return;a.reset().setEffectiveWeight(1).play();if(M.cur&&M.cur!==a)M.cur.crossFadeTo(a,fade||.18,false);M.cur=a}
function back(){if(!M)return;const a=M.A.Correr;a.reset().play();a.timeScale=kind==="giant"?.75:.9;if(M.cur&&M.cur!==a)M.cur.crossFadeTo(a,.22,false);M.cur=a}
/* ---------- piezas: columna de roca, costilla fósil, cristal, esquirlas ---------- */
function mats(T){if(R.ok)return;R.ok=1;const M6=window.drM6;
 R.roca=(M6&&M6.mats&&M6.mats.prop)||new T.MeshLambertMaterial({color:0x8f877b,flatShading:true});
 R.hueso=new T.MeshLambertMaterial({color:0xeadcbc,emissive:0x2a2010});
 R.cristal=new T.MeshLambertMaterial({color:0x6ff3e6,emissive:0x1aa59a,transparent:true,opacity:.92});
 R.halo=new T.MeshBasicMaterial({color:0x7dfff0,transparent:true,opacity:.55,depthWrite:false});
 R.grieta=new T.MeshBasicMaterial({color:0xff9a3a,transparent:true,opacity:.0,depthWrite:false});
 R.polvo=new T.MeshBasicMaterial({color:0xcbb99a,transparent:true,opacity:.0,depthWrite:false});
 R.chip=new T.MeshLambertMaterial({color:0x8a8478,flatShading:true});
 /* columna: una roca del kit de Magallanes estirada hacia arriba (o un prisma de piedra si no está el kit) */
 const K=M6&&M6.K,g=K&&(K.roca_2||K.roca_1);
 if(g){g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  R.colGeo=g;R.colS=[1.7/s.x,3.6/s.y,1.5/s.z];R.colOff=[-c.x,-b.min.y,-c.z]}
 else{R.colGeo=new T.CylinderGeometry(.7,.9,3.6,7).translate(0,1.8,0);R.colS=[1,1,1];R.colOff=[0,0,0]}
 /* costilla: arco de hueso que atraviesa un carril (3 costillas juntas, como un costillar) */
 class Arc extends T.Curve{getPoint(u,o=new T.Vector3()){const a=Math.PI*u;return o.set(-Math.cos(a)*1.15,Math.sin(a)*1.05,Math.sin(a)*.18)}}
 R.ribGeo=new T.TubeGeometry(new Arc(),18,.13,6,false);
 R.cryGeo=new T.OctahedronGeometry(.42,0).scale(1,1.7,1);R.haloGeo=new T.TorusGeometry(.8,.07,6,22).rotateX(Math.PI/2);
 R.crackGeo=new T.PlaneGeometry(1.5,1).rotateX(-Math.PI/2);R.dustGeo=new T.RingGeometry(.4,1.6,18).rotateX(-Math.PI/2);R.chipGeo=new T.DodecahedronGeometry(.35,0)}
function colMesh(T){const g=new T.Group,m=new T.Mesh(R.colGeo,R.roca);m.scale.set(...R.colS);m.position.set(R.colOff[0]*R.colS[0],R.colOff[1]*R.colS[1],R.colOff[2]*R.colS[2]);g.add(m);
 const d=new T.Mesh(R.dustGeo,R.polvo.clone());d.position.y=.06;g.add(d);g.userData.dust=d;g.traverse(o=>{o.frustumCulled=false});return g}
function ribMesh(T){const g=new T.Group;for(const z of[-.32,0,.32]){const r=new T.Mesh(R.ribGeo,R.hueso);r.position.z=z;r.scale.setScalar(z?0.88:1);g.add(r)}
 const sp=new T.Mesh(new T.CylinderGeometry(.11,.11,.9,6).rotateX(Math.PI/2),R.hueso);sp.position.set(-1.12,.05,0);g.add(sp);g.scale.setScalar(1.3);g.traverse(o=>{o.frustumCulled=false});return g}
function cryMesh(T){const g=new T.Group,c=new T.Mesh(R.cryGeo,R.cristal),h=new T.Mesh(R.haloGeo,R.halo);h.position.y=-.55;g.add(c,h);g.traverse(o=>{o.frustumCulled=false});g.scale.setScalar(1.8);return g}
function pool(arr,mk,G,n){let r=arr.find(x=>!x.on);if(!r){if(arr.length>=n)return null;r={m:mk(G.T),on:false};G.sc.add(r.m);arr.push(r)}r.on=true;r.m.visible=true;return r}
/* ---------- barra ---------- */
function mkBar(){if(bar)return;const css=document.createElement("style");css.textContent="#drGBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:60;width:min(72vw,300px);pointer-events:none;font:900 12px 'Trebuchet MS',sans-serif;color:#dffcf8;text-shadow:0 1px 2px #000;text-align:center;display:none}#drGBar .bk{height:18px;border:2px solid #2f3437;border-radius:10px;background:#1b2022cc;overflow:hidden;margin-top:2px;box-shadow:0 0 10px #46e0d088}#drGBar .bf{height:100%;background:linear-gradient(90deg,#9ffff3,#4fd8c8 45%,#a9a293);transition:width .25s}";document.head.appendChild(css);
 bar=document.createElement("div");bar.id="drGBar";bar.innerHTML='<div><span class="t"></span> · <span class="h">toma los 💎 cristales</span></div><div class="bk"><div class="bf"></div></div>';document.body.appendChild(bar);fillEl=bar.querySelector(".bf");titleEl=bar.querySelector(".t")}
const setBar=()=>{if(fillEl)fillEl.style.width=Math.max(0,hp/max*100)+"%"};
/* ---------- empezar / terminar un combate ---------- */
function fight(k){if(F.on||pend)return;const G=window.drGet&&window.drGet();if(!G)return;kind=k;sz=k==="giant"?GI:SM;cfg=CFG[k][dif()]||CFG[k].easy;hp=max=cfg.hp;t=0;stT=0;state="in";atkT=3.2;cryT=1.2;hit=0;enojo=false;f3=false;thr=null;slam=null;pend=true;F.act=true;mkBar();mats(G.T);
 load(G.T,k).then(m=>{pend=false;if(!F.act)return;if(M&&M!==m){M.g.visible=false;M.mix.stopAllAction();M.cur=null}M=m;if(!m.g.parent)G.sc.add(m.g);m.g.visible=true;m.g.position.set(0,0,95);m.g.rotation.set(0,0,0);m.piv.scale.setScalar(sz.h/m.H);RC=sz.h*.25;m.rol.position.y=RC;m.piv.position.y=-RC;m.rol.rotation.set(0,0,0);agz=.7;bj=0;
  m.mix.stopAllAction();m.cur=null;if(k==="giant")back();else corre(1.35);zFrom=95;F.on=true;
  titleEl.textContent=k==="giant"?"🗿 Guardián de Roca · JEFE FINAL":"🗿 Guardián menor "+(seq+1)+" de 3";bar.style.display="block";setBar();bar.querySelector(".h").textContent="toma los 💎 cristales";
  if(k==="giant"){state="esp";m.g.position.set(0,0,sz.z);bar.style.display="none";window.drEntrada.run({g:m.g,h:GI.h,ancho:14.5,foco:.7,desde:-14,nombre:"Guardián de Roca",sub:"Guardián de Cerro Guido",color:"#2b8f86",ruge:()=>play("Gritar",.12)},()=>{if(!F.on||state!=="esp")return;state="fight";stT=0;t=0;atkT=2.2;bar.style.display="block";toast("🗿 Tiene prisionero al Stegouros: ¡quiébralo con 💎!",3)})}
  else{try{window.drEntrada.mini(seq+1,"Guardián menor","#a2552c")}catch(e){}setTimeout(()=>F.on&&toast("🗿 ¡Cambia de carril cuando embista y toma los 💎!",3),2400)}
  if(seq===0&&k!=="giant")setTimeout(()=>F.on&&toast(tieneCristal()?"💎 Tu Cristal de Poder Geológico duplica el daño de cada cristal":"💎 Consigue el Cristal de Poder Geológico (piezas especiales) para hacer el doble de daño",3),5800);
  last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}).catch(e=>{pend=false;F.act=false;console.warn("guardián",e)})}
function clearAll(){for(const s of shots)if(s.m.parent)s.m.parent.remove(s.m);shots=[];for(const a of[cols,ribs,crys,chips,cracks])for(const r of a){r.on=false;r.m.visible=false}if(handRib)handRib.visible=false}
function endFight(){F.on=false;pend=false;thr=null;slam=null;if(M){M.g.visible=false;M.mix.stopAllAction();M.cur=null}clearAll();if(bar)bar.style.display="none"}
F.stop=function(){endFight();F.act=false;seq=0;pendK=null};
F.start=function(){if(F.act)return;seq=0;pendK=null;fight(siempre()?"giant":"small")};
F.golpear=()=>{if(!F.on||state!=="fight")return false;startSlam(window.drBossAPI);return true};
F.lanzar=()=>{if(!F.on||state!=="fight")return false;startThrow(window.drBossAPI);return true};
F.embestir=()=>{if(!F.on||state!=="fight")return false;startRoll(window.drBossAPI);return true};
F.cristal=()=>{const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!F.on||!G||!A)return false;throwCrystal(G,A);return true};
F.ver=n=>{if(M)play(n,.1)};
F.entre=()=>!!pendK&&pendT>4&&!F.on;F.estado=()=>({seq,siguiente:pendK,falta:Math.round(pendT*10)/10,tipo:kind,estado:state,vida:hp,max,enojo,cristalTienda:tieneCristal(),anim:M&&M.cur?M.cur.getClip().name:null,columnas:cols.filter(c=>c.on).length,costillas:ribs.filter(c=>c.on).length,cristales:crys.filter(c=>c.on).length});
F.acelerar=x=>{pendT=Math.min(pendT,x)};F.vida=v=>{if(v!=null)hp=v;return{hp,max,enojo,f3}};/* pruebas: poner la vida para ver las fases */
/* ---------- ataques ---------- */
function pickLanes(A,n){/* n carriles (1 o 2), siempre deja uno libre; casi siempre incluye el de Alan */
 const me=A.lane(),L=[0,1,2];let first=Math.random()<.7?me:L[Math.floor(Math.random()*3)];const out=[first];
 if(n>1){const rest=L.filter(x=>x!==first);out.push(rest[Math.floor(Math.random()*2)])}return out}
function startSlam(A){const G=window.drGet();play("Golpear",.12);slam={t:0,lanes:pickLanes(A,enojo?2:1),done:false};
 for(const ln of slam.lanes){const c=pool(cracks,T=>{const m=new T.Mesh(R.crackGeo,R.grieta.clone());m.frustumCulled=false;return m},G,6);if(!c)continue;c.ln=ln;c.t=0;c.m.position.set(LANES[ln],.07,0)}}
/* 24-dic: el menor pelea a 7 m, pero al CORRER va agazapado (4,9 m: nunca más alto que los arcos, 5,1 m) y se barre por debajo de ellos */
let agz=1,bj=0;
function postura(dt){if(kind==="giant"||!M)return;const g=M.g.position,cor=state==="roll"||state==="in";agz+=((cor?.7:1)-agz)*Math.min(1,dt*5);
 bj+=((state==="dead"?0:window.drBajoArco(g.x,g.z,cor?6.5:5,2.2))-bj)*Math.min(1,dt*16);const e=agz*(1-.3*bj*(agz-.4)),k=sz.h/M.H*e*(hit>0?1+.04*Math.sin(hit*40):1),r=RC*e;
 M.piv.scale.set(k,k,k*(1-.34*bj));M.piv.position.y=-r;M.rol.position.y=r+(1.15-r)*bj;M.rol.rotation.x=(state==="roll"?.16:0)*(1-bj)+1.4*bj}
function corre(v){back();M.A.Correr.timeScale=v}
function startRoll(A){play("Gritar",.12);roll={ln:pickLanes(A,1)[0],z:0,hit:false};state="aviso";stT=0}
function startThrow(A){play("Lanzar",.12);thr={t:0,n:enojo&&Math.random()<.6?2:1}}
function launchRib(G,A,ln){const r=pool(ribs,ribMesh,G,6);if(!r)return;const p=new G.T.Vector3();if(M.mano)M.mano.getWorldPosition(p);else p.set(M.g.position.x,sz.h*.6,M.g.position.z);
 r.fly=true;r.k=0;r.x0=p.x;r.y0=Math.max(1.5,p.y);r.z0=p.z;r.tx=LANES[ln];r.tz=Math.max(7,M.g.position.z-6);r.hit=false;r.m.position.copy(p);r.m.rotation.set(0,0,0)}
function throwCrystal(G,A){const m=cryMesh(G.T);m.position.set(A.px(),1.3,0);G.sc.add(m);const d=tieneCristal()?2:1;shots.push({m,t:0,x0:A.px(),y0:1.3,z0:0,d})}
function shatter(G,big){/* esquirlas de roca que saltan del guardián (al recibir cristales y al derrumbarse) */
 const n=big?26:5,g=M.g.position,h=sz.h;for(let i=0;i<n;i++){const c=pool(chips,T=>{const m=new T.Mesh(R.chipGeo,R.chip);m.frustumCulled=false;return m},G,40);if(!c)break;
  c.m.position.set(g.x+(Math.random()-.5)*h*.35,(big?.2+Math.random()*.7:.45+Math.random()*.25)*h,g.z+(Math.random()-.5)*2);c.m.scale.setScalar((big?.6+Math.random()*1.1:.35+Math.random()*.4)*(h>9?h/8.5:h/4.6));
  c.v=[(Math.random()-.5)*(big?9:6),(big?4:3)+Math.random()*6,-2-Math.random()*(big?7:4)];c.w=[Math.random()*8,Math.random()*8];c.life=big?2.6:1.4}}
/* ---------- bucle ---------- */
function loop(now){raf=0;if(!F.on)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const G=window.drGet&&window.drGet(),A=window.drBossAPI;if(!G||!A||!M)return;
 if(G.state!=="play"&&G.state!=="ready"){F.stop();return}
 if(G.paused)return;
 M.mix.update(dt);step(dt,G,A)}
function step(dt,G,A){t+=dt;stT+=dt;const g=M.g,T=G.T,sp=Math.max(8,+A.speed()||12);
 if(M.cur&&M.cur!==M.A.Correr&&M.cur!==M.A.Caer&&!M.cur.isRunning())back();
 if(state==="in"){
  if(kind==="giant"){const k=Math.min(1,stT/3),e=1-(1-k)*(1-k);g.position.set(Math.sin(t*cfg.sway)*2.4*e,0,95-(95-sz.z)*e);if(k>=1){state="fight";stT=0;play("Gritar",.15)}}
  else{/* el mini llega de lejos corriendo hacia Alan */
   const D=zFrom-sz.z,TT=D/24+.6,k=Math.min(1,stT/TT),e=1-(1-k)*(1-k),z=zFrom-D*e;g.position.set(g.position.x+(Math.sin(t*cfg.sway)*2.4*e-g.position.x)*Math.min(1,dt*3),0,z);
   if(k>=1){M.rol.rotation.x=0;state="fight";stT=0;atkT=Math.max(atkT,1.6);play("Gritar",.25)}}}
 else if(state==="esp"){} /* entrada con cámara cercana (entrada_inmodule.js) */
 else if(state==="aviso"){/* grita en su sitio mientras se corre al carril que eligió */
  g.position.x+=(LANES[roll.ln]-g.position.x)*Math.min(1,dt*5);if(stT>.65){state="roll";stT=0;corre(1.5);roll.z=g.position.z}}
 else if(state==="roll"){/* embiste corriendo por el carril hacia Alan: no se salta, hay que cambiarse de carril */
  const v=cfg.vel*.55;roll.z-=v*dt;g.position.set(LANES[roll.ln],0,roll.z);
  if(!roll.hit&&Math.abs(roll.z)<1.1&&Math.abs(LANES[roll.ln]-A.px())<1.3){roll.hit=true;try{A.hurt(null,"el guardián de roca|cambia de carril")}catch(e){}}
  if(roll.z<-9){zFrom=70;g.position.set(LANES[roll.ln],0,zFrom);M.rol.rotation.x=0;corre(1.35);state="in";stT=0}}
 else if(state==="fight"){
  if(!slam&&!thr)g.position.x+=(Math.sin(t*cfg.sway)*2.4-g.position.x)*Math.min(1,dt*3);g.position.z=sz.z+Math.sin(t*.8)*1.2;
  atkT-=dt;if(atkT<=0&&!thr&&!slam){atkT=cfg.gap*(f3?.66:enojo?.8:1);const r=Math.random();
   if(kind!=="giant"){if(r<.7)startRoll(A);else if(r<.95)startThrow(A);else play("Gritar",.15)}
   else if(r<.5){startSlam(A);if(f3)setTimeout(()=>{if(F.on&&state==="fight"&&!slam&&!thr)startSlam(A)},1900)}else if(r<.88)startThrow(A);else play("Gritar",.15)}
  /* golpe al suelo: grieta brillante en el carril y, al tocar el suelo (0,75 s), brotan las columnas */
  if(slam){slam.t+=dt;for(const c of cracks){if(!c.on)continue;c.t+=dt;const o=Math.min(.85,c.t*1.6)*(slam.done?Math.max(0,1-(slam.t-.75)*3):1);c.m.material.opacity=o*(.7+.3*Math.sin(c.t*30));
     const z0=.5,z1=g.position.z-1.5;c.m.scale.set(1,1,Math.max(.1,z1-z0));c.m.position.z=(z0+z1)/2;if(slam.done&&slam.t>1.2){c.on=false;c.m.visible=false}}
   if(!slam.done&&slam.t>=.75){slam.done=true;
    for(const ln of slam.lanes){const c=pool(cols,colMesh,G,8);if(!c)continue;c.ln=ln;c.t=0;c.hit=false;c.z=g.position.z-2.5;c.m.position.set(LANES[ln],-3.6,c.z);c.m.rotation.y=Math.random()*6.28}}
   if(slam.t>1.3)slam=null}
  /* lanzar costilla: aparece en la mano del cuadro 8 al 20 y sale volando */
  if(thr){thr.t+=dt;
   if(!handRib){handRib=ribMesh(T);handRib.scale.setScalar(.8);G.sc.add(handRib);handRib.visible=false}
   if(thr.t>.33&&thr.t<.83&&M.mano){handRib.visible=true;M.mano.getWorldPosition(handRib.position);handRib.rotation.z=thr.t*3}else handRib.visible=false;
   if(thr.t>=.83){const ln=pickLanes(A,1)[0];launchRib(G,A,ln);if(thr.n>1)launchRib(G,A,(ln+1+Math.floor(Math.random()*2))%3);thr=null;handRib.visible=false}}
  /* cristales en la pista */
  cryT-=dt;if(cryT<=0){cryT=cfg.cry*(.85+Math.random()*.3);const c=pool(crys,cryMesh,G,6);if(c){const busy=new Set(cols.filter(x=>x.on&&x.z>40).map(x=>x.ln));let ln=Math.floor(Math.random()*3);if(busy.has(ln))ln=(ln+1)%3;c.ln=ln;c.z=70;c.m.position.set(LANES[ln],1.1,70)}}
  if(t>(kind==="giant"?105:70)){state="flee";stT=0;try{window.drBossFail&&window.drBossFail()}catch(e){}toast("El Guardián de Roca se escapó. ¡Vuelve a intentarlo!",2.4)}}
 else if(state==="dead"){if(stT>1.7&&!M.rot){M.rot=1;shatter(G,true);g.visible=false}if(stT>3.4){endFight();if(!pendK)F.act=false}}
 else if(state==="flee"){g.rotation.y=Math.PI;g.position.z+=dt*14;if(stT>2.6)F.stop()}
 if(hit>0){hit-=dt;if(kind==="giant")M.piv.scale.setScalar(sz.h/M.H*(1+.04*Math.sin(hit*40)))}
 postura(dt);
 const px=A.px(),py=A.py?A.py():0;
 /* columnas: suben desde el suelo y vienen con la pista; no se saltan */
 for(const c of cols){if(!c.on)continue;c.t+=dt;c.z-=sp*dt;const up=Math.min(1,c.t/.22);c.m.position.set(LANES[c.ln],-3.6*(1-up)*(1-up),c.z);const d=c.m.userData.dust;d.material.opacity=Math.max(0,.8-c.t*1.1);d.scale.setScalar(1+c.t*2.2);
  if(!c.hit&&Math.abs(c.z)<.9&&Math.abs(LANES[c.ln]-px)<1.2){c.hit=true;try{A.hurt(null,"una columna de roca|cambia de carril")}catch(e){}}
  if(c.z<-8){c.on=false;c.m.visible=false}}
 /* costillas: vuelan en arco, caen atravesadas en el carril y vienen con la pista; se saltan */
 for(const r of ribs){if(!r.on)continue;const m=r.m;
  if(r.fly){r.k+=dt/.7;const k=Math.min(1,r.k);m.position.set(r.x0+(r.tx-r.x0)*k,r.y0*(1-k)+Math.sin(k*Math.PI)*3,r.z0+(r.tz-r.z0)*k);m.rotation.y=(1-k)*4;if(k>=1){r.fly=false;r.z=r.tz;m.rotation.set(0,0,0);m.position.y=0}}
  else{r.z-=sp*dt;m.position.set(r.tx,0,r.z);if(!r.hit&&Math.abs(r.z)<.7&&Math.abs(r.tx-px)<1.2&&py<1.25){r.hit=true;try{A.hurt(null,"una costilla fósil|salta")}catch(e){}}if(r.z<-8){r.on=false;m.visible=false}}}
 /* cristales: giran, flotan y vienen con la pista; al tomarlos se lanzan */
 for(const c of crys){if(!c.on)continue;c.z-=sp*dt;c.m.position.set(LANES[c.ln],1.1+Math.sin(t*4+c.ln)*.18,c.z);c.m.children[0].rotation.y+=dt*3;
  if(state==="fight"&&Math.abs(c.z)<1.1&&Math.abs(LANES[c.ln]-px)<1.2){c.on=false;c.m.visible=false;throwCrystal(G,A);}
  else if(c.z<-6){c.on=false;c.m.visible=false}}
 /* cristales lanzados por Alan */
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt/.55;const k=Math.min(1,s.t),tp=g.position,ty=(state==="fight"?.62:.3)*sz.h;s.m.position.set(s.x0+(tp.x-s.x0)*k,s.y0+(ty-s.y0)*k+Math.sin(k*Math.PI)*2.5,s.z0+(tp.z-s.z0)*k);s.m.rotation.y+=dt*16;
  if(k>=1){if(s.m.parent)s.m.parent.remove(s.m);shots.splice(i,1);if(state!=="dead"&&state!=="flee"){hp-=s.d;window.drFases&&window.drFases.golpe(g,ty,"#7dfff0",hp<=0);hit=.45;setBar();shatter(G,false);if(!thr&&!slam)play("Golpe",.08);
   if(kind==="giant"&&!enojo&&hp<=max*2/3){enojo=true;setTimeout(()=>F.on&&state==="fight"&&play("Gritar",.15),500);try{window.drFases.cambio("Guardián de Roca",2,"Levanta columnas en DOS carriles: busca el libre")}catch(e){}}
   else if(kind==="giant"&&enojo&&!f3&&hp<=max/3){f3=true;setTimeout(()=>F.on&&state==="fight"&&play("Gritar",.2),500);try{window.drFases.cambio("Guardián de Roca",3,"Golpes al suelo en cadena: el camino libre se mueve")}catch(e){}}
   if(hp<=0)win()}}}
 /* esquirlas */
 for(const c of chips){if(!c.on)continue;c.life-=dt;c.v[1]-=18*dt;c.m.position.x+=c.v[0]*dt;c.m.position.y=Math.max(.15,c.m.position.y+c.v[1]*dt);c.m.position.z+=c.v[2]*dt-sp*dt*(c.m.position.y<=.15?1:0);c.m.rotation.x+=c.w[0]*dt;c.m.rotation.z+=c.w[1]*dt;if(c.m.position.y<=.15)c.v[0]*=.9;if(c.life<=0){c.on=false;c.m.visible=false}}
}
function win(){try{window.drFases&&window.drFases.final()}catch(e){}state="dead";stT=0;M.rot=0;thr=null;slam=null;for(const a of[cols,ribs,crys,cracks])for(const r of a){r.on=false;r.m.visible=false}if(handRib)handRib.visible=false;
 if(bar)bar.querySelector(".h").textContent="¡Se derrumbó!";play("Caer",.1);
 if(kind==="giant"){try{localStorage.setItem("drGolemWins",String((+(localStorage.getItem("drGolemWins")||0))+1))}catch(e){}
  try{window.drBossEscBase&&window.drBossEscBase()}catch(e){}try{window.drEntrada.derrota({g:M.g,h:GI.h,ancho:14.5,foco:.66,nombre:"Guardián de Roca",color:"#2b8f86",libre:"El Stegouros queda libre",mundo:4})}catch(e){console.warn(e)}
  F.act=false;seq=0;pendK=null}
 else{try{window.drM100("n")}catch(e){}seq++;if(seq<3){pendK="small";pendT=16+Math.random()*6;toast("🗿 ¡Quebraste al "+["primer","segundo","tercer"][seq-1]+" guardián menor! Sigue corriendo: faltan "+(3-seq),2.8)}
  else{pendK="giant";pendT=24;toast("🗿 ¡Quebraste a los 3 guardianes menores! Sigue corriendo... algo grande anda cerca",3)}}}
/* ---------- enganches con el juego ---------- */
const iv=setInterval(()=>{if(!window.drBossAPI||!window.drReviveReset||!window.drBossEscBase||!window.drGet)return;clearInterval(iv);
 const rr0=window.drReviveReset;window.drReviveReset=function(){F.stop();return rr0.apply(this,arguments)};
 /* cuenta atrás hasta el siguiente guardián (solo corre mientras se juega, sin pausa) */
 setInterval(()=>{if(!pendK)return;const G=window.drGet&&window.drGet();if(!G||G.state!=="play"||G.paused)return;pendT-=.1;
  if(pendT<=0&&!F.on&&!pend){const k=pendK;pendK=null;fight(k)}},100);
 /* precarga (sin tirón al aparecer): solo cuando se corre Cerro Guido / Magallanes */
 const pre=setInterval(()=>{const G=window.drGet&&window.drGet();if(!G||!window.GLTFLoaderLocal||G.WIN!==4||G.state!=="play")return;clearInterval(pre);
  mats(G.T);for(const k of["small","giant"])load(G.T,k).then(m=>{if(m!==M||!F.on)m.g.visible=false;if(!m.g.parent)G.sc.add(m.g);}).catch(()=>{})},1500)},400);
})();
