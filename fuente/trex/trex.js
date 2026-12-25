/* T-Rex con esqueleto y MANDÍBULA real (hecho en Blender: trex/blender/build_rex.py) + derrota amable.
   - window.drRexNew(T): reemplaza a rexGLB() del juego. Mismo contrato {g, anim(wv, open)} pero ahora
     el modelo es un GLB con huesos (Raiz, Pelvis, Cola1-4, Cabeza, Mandibula, Brazo_L/R, Mano_L, Muslo_L/R,
     Canilla_L/R) y clips Correr / Mandibula (aditivo) / Tomar. `open` (0..1) abre y cierra la boca.
   - window.drCatchInstall(C, X): reemplaza la escena de "te atrapa el T-Rex": ya no se come a nadie.
     Se pone de frente a la pantalla, toma al jugador con la mano y lo levanta. Alan (si es el héroe)
     queda mareado con pajaritos prehistóricos girando en la cabeza, o de brazos cruzados enojado
     (al azar, clips de Blender en alan_poses.glb). Con otro dino: lo toma y le giran los pajaritos. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const BUF={};
function buf(id){if(BUF[id]!==undefined)return BUF[id];const el=$(id);BUF[id]=el?Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer:null;return BUF[id]}
function parse(id){const b=buf(id);return new Promise((res,rej)=>{if(!b)return rej("sin "+id);const go=()=>{const GL=window.GLTFLoaderLocal;if(!GL)return setTimeout(go,250);try{new GL().parse(b.slice(0),"",res,rej)}catch(e){rej(e)}};go()})}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ez=x=>{x=clamp(x,0,1);return 1-Math.pow(1-x,3)};
const SH={};/* materiales ya cargados: las instancias siguientes reutilizan las mismas texturas */
function compartir(m){m.traverse(o=>{if(!o.isMesh||!o.material)return;const mt=o.material,c=SH[mt.name];if(!c){SH[mt.name]=mt;return}
 for(const p of["map","normalMap","aoMap"]){if(mt[p]&&c[p]&&mt[p]!==c[p]){try{mt[p].dispose()}catch(e){}mt[p]=c[p]}}})}

/* ───────── T-Rex ───────── */
window.drRexNew=function(T){
 const g=new T.Group,pv=new T.Group;g.add(pv);g.scale.setScalar(1.05);
 const R={g,ready:false,ph:0,tk:0};(window.drRexInst=window.drRexInst||[]).push(R);let lw=null,mix=null,A={},dur=1,mano=null,tmp=new T.Vector3;
 parse("drTrex").then(gl=>{
  const m=gl.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;[].concat(o.material).forEach(x=>{x.fog=false;x.metalness=0;x.roughness=Math.max(x.roughness,.85);x.envMapIntensity=.25;if(x.map){void 0}x.needsUpdate=true})}});compartir(m);pv.add(m);
  mix=new T.AnimationMixer(m);
  /* 23-dic: cada clip con su propia copia de los datos. En el GLB, "Mandibula" y "Tomar" comparten las pistas iguales y makeClipAdditive
     resta la pose base DENTRO de esa memoria: "Tomar" quedaba con la cadera en 0 y el T-Rex (y Alan en su mano) se hundían en el suelo */
  for(const c of gl.animations.map(c=>c.clone())){
   c.tracks=c.tracks.filter(t=>!/\.scale$/.test(t.name));
   if(c.name==="Mandibula"){T.AnimationUtils.makeClipAdditive(c);A.Mand=mix.clipAction(c);A.Mand.blendMode=T.AdditiveAnimationBlendMode}
   else A[c.name]=mix.clipAction(c)}
  for(const k in A){A[k].play();A[k].paused=true;A[k].setEffectiveWeight(k==="Correr"?1:0)}
  dur=A.Correr?A.Correr.getClip().duration:1;mano=m.getObjectByName("Mano_L");R.ready=true;R.root=m;
 }).catch(e=>console.warn("T-Rex Blender: no cargó",e));
 R.anim=function(wv,open){
  if(!R.ready)return;const G=window.drGet&&window.drGet(),sp=G?G.speed:10;
  if(lw===null)lw=wv;const dW=Math.max(0,Math.min(.5,wv-lw));lw=wv;R.ph+=dW*(.45+sp*.022);
  const tk=R.tk||0;
  A.Correr.time=((R.ph/(2*Math.PI))%1)*dur;A.Correr.setEffectiveWeight(1-tk);
  A.Tomar.time=clamp(tk,0,1)*A.Tomar.getClip().duration;A.Tomar.setEffectiveWeight(tk);
  A.Mand.time=clamp(open,0,1)*A.Mand.getClip().duration;A.Mand.setEffectiveWeight(1);
  mix.update(0)};
 R.hand=function(v){if(!mano)return false;mano.getWorldPosition(v);return true};
 return R};

/* ───────── derrota amable ───────── */
let POSES=null,BIRDS=null,loading=false;
function precargar(){if(loading)return;loading=true;
 parse("drAlanPoses").then(gl=>{POSES={}; for(const c of gl.animations)POSES[c.name]=c}).catch(e=>console.warn("poses",e));
 parse("drPajaritos").then(gl=>{BIRDS=gl.scene}).catch(e=>console.warn("pajaritos",e))}
window.drCatchPreload=precargar;

window.drCatchInstall=function(C,X){
 const T=X.T,v1=new T.Vector3,v2=new T.Vector3;
 let p0=null,d0=null,H0=1,pmix=null,pact=null,ave=null,variante="",hasBones=false,montado=false,head=null,cbDone=false,aves=[];
 const SFIN=.75,MZ=-.4,MR=.3;/* MZ, MR: dónde y con qué giro queda el Chilesaurio cuando Alan va montado */
 function alturaAlan(d){/* alto real (mundo) del dino en el estado actual, sin contar la animación */
  d.updateMatrixWorld(true);const b=new T.Box3();let n=0;d.traverse(o=>{if(o.isSkinnedMesh){try{o.geometry.computeBoundingBox()}catch(e){}if(o.geometry.boundingBox){const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);b.union(bb);n++}}});
  if(!n)b.setFromObject(d);return Math.max(.4,b.max.y-Math.min(b.min.y,d.position.y))}
 C.start=function(cb){
  if(C.anim)return true;
  const rexM=X.rexM(),dino=X.dino();
  if(!rexM||!rexM.g||!dino||!dino.g||!rexM.ready)return false;
  {const x=dino.g.userData.gs;if(x)x.corta()}/* sin el gesto que estuviera haciendo (gestos.js) */C.busy=true;C.anim=true;C.eaten=false;C.bit=false;C.roar=false;C.roar0=false;C.cb=cb;C.t0=performance.now();cbDone=false;
  X.state("catch");const g=rexM.g;g.visible=true;
  p0=X.chase()>.02?{x:g.position.x,z:g.position.z}:{x:X.px()*.4,z:-4.9};
  const d=dino.g;d0={x:d.position.x,y:d.position.y,z:d.position.z,sx:d.scale.x,sy:d.scale.y,sz:d.scale.z,rx:d.rotation.x,ry:d.rotation.y,rz:d.rotation.z};
  H0=alturaAlan(d);
  const mon=d.getObjectByName("BoneRoot"),cue=d.getObjectByName("NeckTwist02");montado=!!(mon&&d.getObjectByName("Hips"));/* Alan sentado sobre el Chilesaurio */
  head=montado&&cue&&cue.children.find(o=>/^Head/.test(o.name))||d.getObjectByName("Head");hasBones=!!(d.getObjectByName("L_Upperarm")&&d.getObjectByName("R_Upperarm"));
  variante=hasBones&&POSES&&Math.random()<.5?"Cruzado":"Mareado";
  pmix=pact=null;
  if(hasBones&&POSES&&POSES[variante]){pmix=new T.AnimationMixer(d);let cl=POSES[variante];
   if(montado){cl=cl.clone();cl.tracks=cl.tracks.filter(t=>/^[LR]_(Clavicle|Upperarm|Forearm|Hand|Elbow|Thumb|Index|Mid|Ring|Pinky)\w*\.quaternion$/.test(t.name))}/* solo los brazos: sigue sentado y no se toca al dino */
   pact=pmix.clipAction(cl);pact.play();pact.setEffectiveWeight(0)}
  aves=[];ave=null;
  if(variante==="Mareado"&&BIRDS){ave=new T.Group;
   for(let i=0;i<3;i++){const b=BIRDS.getObjectByName("Ave"+i);if(b){const c=b.clone(true);c.userData.alaL=c.getObjectByName("AlaL");c.userData.alaR=c.getObjectByName("AlaR");ave.add(c);aves.push({o:c,ph:i*2.094,star:false})}}
   const st=BIRDS.getObjectByName("Estrella");
   if(st)for(let i=0;i<3;i++){const c=st.clone(true);ave.add(c);aves.push({o:c,ph:i*2.094+1.05,star:true})}
   ave.visible=false;X.sc().add(ave)}
  X.beep(160,.25,"sawtooth");return true};
 C.clear=function(){
  try{if(pmix){pmix.stopAllAction();pmix.uncacheRoot(X.dino().g)}}catch(e){}pmix=pact=null;
  try{if(ave){ave.parent&&ave.parent.remove(ave)}}catch(e){}ave=null;aves=[];
  try{const d=X.dino().g;if(d0){d.rotation.set(d0.rx,0,0);d.scale.set(d0.sx,d0.sy,d0.sz)}d.visible=true}catch(e){}
  try{const r=X.rexM();r.tk=0;r.g.rotation.set(0,0,0)}catch(e){}
  C.busy=false;C.eaten=false;C.anim=false;C.cb=null;d0=null};
 C.update=function(dt){
  if(!C.busy)return;
  const rexM=X.rexM(),dino=X.dino(),g=rexM.g,d=dino.g,now=performance.now(),t=(now-C.t0)/1000;
  if(!d0){g.visible=true;rexM.anim(now/100,.15);return}
  const S=(g.scale&&g.scale.x)||1,tx=d0.x+(montado?.9:0),tz=d0.z+(window.__ZO!=null?window.__ZO:montado?1.5:.8)*S;
  let open=.3,k=0;
  g.rotation.set(0,Math.PI,0);
  if(t<.55){/* llega corriendo de frente, rugiendo con la boca bien abierta */
   const a=ez(t/.55);g.position.set(p0.x+(tx-p0.x)*a,0,p0.z+(tz-p0.z)*a);open=.75+.25*Math.sin(t*22);rexM.tk=0;
   if(!C.roar0){C.roar0=true;X.beep(90,.5,"sawtooth")}
   rexM.anim(now/100,open)}
  else{
   k=ez((t-.55)/.95);g.position.set(tx,0,tz);rexM.tk=k;
   open=t<1.5?.35+.25*Math.sin(t*14):.12+.1*Math.sin(t*3.1);
   g.rotation.x=(window.__LX!=null?window.__LX:.4)*k;g.rotation.z=0;
   rexM.anim(now/100,open);g.updateMatrixWorld(true);
   const sf=1+(SFIN-1)*k;let Hs=H0*sf;
   if(montado){/* el Chilesaurio queda parado en la pista, de frente; el T-Rex lo sujeta desde atrás */
    d.position.set(d0.x,Math.max(0,d0.y)*(1-k),d0.z+(MZ-d0.z)*k);d.scale.set(d0.sx*sf,d0.sy*sf,d0.sz*sf);d.rotation.set(0,(Math.PI+MR)*k+d0.ry*(1-k),0);Hs=2.2*sf}
   else    if(rexM.hand(v1)){
    /* Alan cuelga de la mano (la espalda en la mano), mirando a la cámara */
    d.position.set(d0.x+(v1.x-d0.x)*k,d0.y+(v1.y-.64*Hs-d0.y)*k,d0.z+(v1.z-.12*Hs-d0.z)*k);
    /* nunca bajo la pista, sea cual sea el corredor */
    if(d.position.y<0)d.position.y=0;
    d.scale.set(d0.sx*sf,d0.sy*sf,d0.sz*sf);d.rotation.set(0,Math.PI*k+d0.ry*(1-k),0)}
   {if(pact){pact.setEffectiveWeight(k);pmix.update(dt)}
    if(!C.bit&&k>.97){C.bit=true;X.shake(.22);X.beep(520,.07,"triangle");setTimeout(()=>X.beep(780,.07,"triangle"),90)}
    if(ave&&k>.5){ave.visible=true;
     if(head)head.getWorldPosition(v2);else v2.set(d.position.x,d.position.y+Hs,d.position.z);
     const bs=Hs*.72*clamp((k-.5)*2,0,1),R0=Hs*.27;
     for(const a of aves){const ang=t*(a.star?-2.4:2.8)+a.ph,o=a.o;
      o.position.set(v2.x+Math.cos(ang)*R0*(a.star?.8:1),v2.y+Hs*.24+Math.sin(t*5+a.ph)*Hs*.02,v2.z+Math.sin(ang)*R0*(a.star?.8:1)*.9);
      if(a.star){o.scale.setScalar(bs*1.6*(.8+.25*Math.sin(t*9+a.ph)));o.rotation.set(0,Math.PI,t*3)}
      else{o.scale.setScalar(bs);o.rotation.set(0,-ang,0);const f=Math.sin(t*20+a.ph)*.8;if(o.userData.alaL){o.userData.alaL.rotation.z=f;o.userData.alaR.rotation.z=-f}}}}
   }}
  if(t>3.4&&!cbDone){cbDone=true;C.eaten=false;const f=C.cb;C.cb=null;if(f)f()}};
 try{precargar()}catch(e){}
};
})();
