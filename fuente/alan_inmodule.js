function alanDino(fb){return glbDino(fb,"alan")}
const _ws=new T.Vector3(),_va=new T.Vector3(),_vb=new T.Vector3(),_vh=new T.Vector3(),_qm=new T.Quaternion(),_qmi=new T.Quaternion(),_qd=new T.Quaternion(),_qp=new T.Quaternion(),_qb=new T.Quaternion(),_dir=new T.Vector3(),_d2=new T.Vector3();
/* Alan: al correr los brazos van junto al cuerpo (sin abrirse hacia los lados); al saltar los levanta */
function armPose(R,dt,run,air){/* salto: los brazos siguen el movimiento del clip (antes se forzaban hacia arriba y se veían quebrados) */const want=0;R.aw+=(want-R.aw)*Math.min(1,dt*10);const m=R.m;m.updateMatrixWorld(true);m.getWorldQuaternion(_qm);_qmi.copy(_qm).invert();
 if(R.hipB)R.hipB.getWorldPosition(_vh);
 for(const A of R.arms){A.b.getWorldPosition(_va);A.c.getWorldPosition(_vb);_dir.subVectors(_vb,_va).applyQuaternion(_qmi).normalize();
  const side=Math.sign(_va.clone().sub(_vh).applyQuaternion(_qmi).x)||Math.sign(_dir.x)||1;
  /* correr: quitar la apertura lateral y que no suban sobre el hombro */
  _d2.copy(_dir);if(run||!air){_d2.x=side*Math.min(Math.abs(_d2.x)*.6,.35);_d2.normalize()}
  /* salto: brazos arriba */
  if(R.aw>.01){_vb.set(side*.22,1,.06).normalize();_d2.lerp(_vb,R.aw).normalize()}
  _qd.setFromUnitVectors(_dir,_d2);_qd.premultiply(_qm).multiply(_qmi);
  A.b.getWorldQuaternion(_qb);A.b.parent.getWorldQuaternion(_qp);_qb.premultiply(_qd);A.b.quaternion.copy(_qp.invert().multiply(_qb));A.b.updateMatrixWorld(true)}}
/* que los pies pisen el suelo: el punto más bajo del paso queda en y=0 (y se anula el rebote extra del juego) */
const _fv=new T.Vector3(),_gp=new T.Vector3(),_gs=new T.Vector3();
function footFix(R,g,dt,air,wv,dk){const H=R.piv.parent;if(H)H.position.y=air?0:-Math.abs(Math.sin(wv))*.08/Math.max(.01,g.scale.y);
 if(!R.feet.length||air)return;g.updateWorldMatrix(true,true);let lo=1e9;for(const f of R.feet){f.getWorldPosition(_fv);if(_fv.y<lo)lo=_fv.y}
 g.getWorldScale(_gs);lo-=R.sole*_gs.y;const now=performance.now();
 /* agachado: los pies se apoyan al instante (el cuerpo baja entero) */
 if(dk>.02){R.piv.position.y-=lo/Math.max(.01,_gs.y);R.lw.length=0;window.drAlanDbg={lo:+lo.toFixed(3),dk:+dk.toFixed(2),pivY:+R.piv.position.y.toFixed(3)};return}
 R.lw.push([now,lo]);while(R.lw.length&&now-R.lw[0][0]>900)R.lw.shift();
 let mn=1e9;for(const x of R.lw)mn=Math.min(mn,x[1]);R.piv.position.y-=mn/Math.max(.01,_gs.y)*Math.min(1,dt*6);for(const x of R.lw)x[1]-=mn*Math.min(1,dt*6);
 window.drAlanDbg={lo:+lo.toFixed(3),mn:+mn.toFixed(3),pivY:+R.piv.position.y.toFixed(3),ts:R.ts,sole:R.sole}}
/* amplía la rotación de piernas respecto a su promedio (zancada más larga, mismo ritmo) */
function ampLegs(c,k){const q=new T.Quaternion(),mq=new T.Quaternion(),mi=new T.Quaternion(),d=new T.Quaternion(),id=new T.Quaternion();
 for(const t of c.tracks){if(!/(thigh|calf|foot|toebase)\.quaternion$/i.test(t.name)||/twist|share/i.test(t.name))continue;const v=t.values,n=v.length/4;if(n<3)continue;
  const s=[0,0,0,0];for(let i=0;i<n;i++){const sg=(v[i*4]*v[0]+v[i*4+1]*v[1]+v[i*4+2]*v[2]+v[i*4+3]*v[3])<0?-1:1;for(let j=0;j<4;j++)s[j]+=sg*v[i*4+j]}
  mq.set(s[0],s[1],s[2],s[3]).normalize();mi.copy(mq).invert();
  for(let i=0;i<n;i++){q.fromArray(v,i*4);d.copy(mi).multiply(q);id.set(0,0,0,1).slerp(d,k);q.copy(mq).multiply(id).normalize();q.toArray(v,i*4)}}}
/* clip de una sola pose (para agacharse) */
function poseClip(c,t){const tr=[];for(const k of c.tracks){if(/\.position$/.test(k.name))continue;const it=k.createInterpolant(),v=Array.from(it.evaluate(Math.min(t,c.duration)));tr.push(new k.constructor(k.name,[0,1],v.concat(v)))}return new T.AnimationClip("crouch",1,tr)}
function glbDino(fb,KEY){const fbD=fb(),g=new T.Group,holder=new T.Group;g.add(holder);holder.add(fbD.g);let R=null,started=false,lc=null,act=null;
 const play=n=>{if(!R)return;const a=R.A[n];if(!a||act===n)return;const old=act&&R.A[act];a.reset();a.enabled=true;a.setEffectiveWeight(1);a.play();if(old)a.crossFadeFrom(old,.25,false);act=n};
 const D={g,tail:new T.Group,legs:fbD.legs,chi:KEY,skinFn(c){if(!R&&fbD.skinFn)fbD.skinFn(c)},
  anim(wv,air,duck){if(!started){started=true;go()}
   if(!R){if(fbD.anim)fbD.anim(wv,air,duck);else if(fbD.legs){fbD.legs[0].rotation.x=air?-.7:Math.sin(wv)*.9;fbD.legs[1].rotation.x=air?.7:-Math.sin(wv)*.9}return}
   if(lc===null)lc=clock;const dt=Math.min(.1,Math.max(0,clock-lc));lc=clock;
   const run=state==="play"&&speed>.5;play(run?"run":"idle");
   if(run&&R.A.run){const ar=R.A.run;let ts=Math.max(.85,Math.min(1.6,speed/18));if(ar._stride>.001){g.getWorldScale(_ws);const sw=ar._stride*R.piv.scale.x*_ws.x;ts=Math.max(1,Math.min(1.35,1+(speed-9)/60));R.ts=ts}ar.timeScale=ts*(air?.35:1)}
   const dw=duck>0&&!air&&state==="play"?1:0;R.dk=(R.dk||0)+(dw-(R.dk||0))*Math.min(1,dt*(dw?16:9));if(R.dk<.002)R.dk=0;
   if(R.A.crouch){R.A.crouch.setEffectiveWeight(R.dk);const cur=act&&R.A[act];if(cur)cur.setEffectiveWeight(1-R.dk)}
   R.mix.update(dt);if(KEY==="alan"&&R.arms.length&&R.dk<.5)armPose(R,dt,run,air);footFix(R,g,dt,air,wv,R.dk);}};
 function go(){const e=chiAcquire(KEY);if(!e)return;e.owner=g;e.p.then(gl=>{
   if(!gl._al){const m=gl.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;o.userData.drShadowCaster=true;const mt=o.material;if(mt){mt.envMapIntensity=1.2;if(mt.map)mt.map.anisotropy=8}}});
    const mix=new T.AnimationMixer(m),A={};
    for(const c of gl.animations){const n=c.name.toLowerCase(),k=/^(run|walk|correr|gallop|trot)/.test(n)||/run/.test(n)&&!A.run?"run":/^(cheer|idle|stand|wait|reposo)/.test(n)?"idle":/^(jump|salto)/.test(n)?"jump":n;
     c.tracks=c.tracks.filter(t=>!(/\.position$/.test(t.name)&&!/pelvis|hip/i.test(t.name)));
     let stride=0;for(const t of c.tracks){if(!/\.position$/.test(t.name))continue;const v=t.values,n3=v.length/3;if(n3<2)continue;
      const Dx=v[(n3-1)*3]-v[0],Dy=v[(n3-1)*3+1]-v[1],Dz=v[(n3-1)*3+2]-v[2],DL=Math.hypot(Dx,Dy,Dz);if(DL<.05)continue;
      const ux=Dx/DL,uy=Dy/DL,uz=Dz/DL,bn=m.getObjectByName(t.name.replace(/\.position$/,"")),r=bn?bn.position:{x:0,y:0,z:0};
      /* quitar el avance propio de la animación (lo hacía ir y volver): se elimina el movimiento en la dirección de avance */
      for(let q=0;q<n3;q++){const i=q*3,pr=(v[i]-r.x)*ux+(v[i+1]-r.y)*uy+(v[i+2]-r.z)*uz;v[i]-=pr*ux;v[i+1]-=pr*uy;v[i+2]-=pr*uz}
      const tt=t.times,span=(tt[tt.length-1]-tt[0])||c.duration;if(DL>stride)stride=DL*c.duration/span}
     /* Alan: zancadas más largas (se amplía el movimiento de piernas del clip run) */
     if(KEY==="alan"&&k==="run")ampLegs(c,1.25);
     /* Alan: pose de agachado completo, tomada del clip jump_down */
     if(KEY==="alan"&&/^jump_?down$/i.test(c.name)&&c.duration>2.6)A.crouch=mix.clipAction(poseClip(c,2.48));
     A[k]=mix.clipAction(c);A[k]._stride=stride;A[k]._dur=c.duration}
    if(A.crouch){A.crouch.setLoop(T.LoopRepeat);A.crouch.enabled=true;A.crouch.setEffectiveWeight(0);A.crouch.play()}
    let hip=null;m.traverse(o=>{if(!hip&&o.isBone&&/pelvis|hip/i.test(o.name))hip=o});const arms=[];m.traverse(o=>{if(o.isBone&&/^(l|r)_?upper_?arm$/i.test(o.name)){const fa=o.children.find(c=>c.isBone)||null;if(fa)arms.push({b:o,c:fa})}});
    m.updateMatrixWorld(true);const bx=new T.Box3().setFromObject(m),sz=bx.getSize(new T.Vector3());
    const piv=new T.Group;piv.add(m);piv.scale.setScalar((CHI_H[KEY]||1.9)/Math.max(.01,sz.y));piv.updateMatrixWorld(true);
    const nb=new T.Box3().setFromObject(piv),nc=nb.getCenter(new T.Vector3());piv.position.set(-nc.x,-nb.min.y,-nc.z);
    const feet=[];m.traverse(o=>{if(o.isBone&&/(toe|foot|ball)/i.test(o.name)&&!/twist|end|nub/i.test(o.name))feet.push(o)});piv.updateMatrixWorld(true);
    let fy=1e9;const tv=new T.Vector3();for(const f of feet){f.getWorldPosition(tv);fy=Math.min(fy,tv.y)}const nb2=new T.Box3().setFromObject(piv,true);const sole=feet.length?Math.max(0,fy-nb2.min.y):0;
    gl._al={m,mix,A,piv,hip:null,hip0:hip?hip.position.clone():null,hipB:hip,arms,aw:0,feet,sole,lw:[],base:piv.position.y}}
   R=gl._al;act=null;R.gk=null;if(g.parent===null&&!e.owner)return;holder.remove(fbD.g);holder.add(R.piv);play(state==="play"?"run":"idle");R.mix.update(0)
  }).catch(err=>{console.warn("GLB 3D",KEY,err);e.owner=null})}
 return D}
/* Montura (22-dic): Alan protagonista (el GLB de pie, con su cara original) sentado sobre el Chilesaurio.
   drMonturaF(T).attach(escenaDino, escenaAlan) sienta a Alan (huesos en pose fija) y lo cuelga del hueso "Hips" del dino:
   así sube y baja con el correr, el salto y el agachado del Chilesaurio. rd(salto,agachado) inclina a Alan hacia adelante al agacharse. */
window.drMonturaF=function(T){
 const _q=new T.Quaternion,_p=new T.Quaternion,_r=new T.Quaternion,_v=new T.Vector3,X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0);
 /* gira un hueso sobre un eje del marco de Alan (x=lado, y=arriba, z=adelante) */
 function rotW(b,ax,deg,root){root.updateMatrixWorld(true);b.getWorldQuaternion(_q);b.parent.getWorldQuaternion(_p);root.getWorldQuaternion(_r);_v.copy(ax).applyQuaternion(_r);
  _q.premultiply(new T.Quaternion().setFromAxisAngle(_v,deg*Math.PI/180));b.quaternion.copy(_p.invert().multiply(_q));b.updateMatrixWorld(true)}
 /* 22-dic: piernas abiertas a cada lado del lomo (muslo adelante y hacia afuera, pantorrilla colgando), manos en las riendas, con silla */
 const P={S:.85,x:0,y:.72,z:.02,thigh:-50,splay:42,calf:62,lean:10,armF:-78,armD:48,elb:22,duckLean:30};
 function sit(m){const B=n=>m.getObjectByName(n);
  for(const s of[1,-1]){const k=s>0?"L_":"R_";rotW(B(k+"Thigh"),X,P.thigh,m);rotW(B(k+"Thigh"),Y,s*P.splay,m);rotW(B(k+"Calf"),X,P.calf,m);rotW(B(k+"Foot"),X,-15,m)}
  rotW(B("Spine01"),X,P.lean,m);rotW(B("Spine02"),X,P.lean*.6,m);
  for(const s of[1,-1]){const k=s>0?"L_":"R_";rotW(B(k+"Upperarm"),Y,s*P.armF,m);rotW(B(k+"Upperarm"),X,P.armD,m);rotW(B(k+"Forearm"),X,-P.elb,m)}}
 function attach(dm,am){
  const hips=dm.getObjectByName("Hips");if(!hips||!am.getObjectByName("Pelvis"))return null;
  dm.updateMatrixWorld(true);
  sit(am);am.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;o.userData.drShadowCaster=true}});
  const S=P.S,rig=new T.Group;rig.add(am);rig.scale.setScalar(S);am.updateMatrixWorld(true);const pv=new T.Vector3;am.getObjectByName("Pelvis").getWorldPosition(pv);
  rig.position.set(P.x-pv.x*S,P.y-pv.y*S,P.z-pv.z*S);
  /* silla simple de cuero: asiento, tope delantero y trasero, y una cincha alrededor del tronco */
  const lea=new T.MeshStandardMaterial({color:0x7a4a22,roughness:.7,metalness:0}),dk=new T.MeshStandardMaterial({color:0x4a2a10,roughness:.75,metalness:0});
  const sad=new T.Group;sad.position.set(0,.72,P.z+.01);
  const seat=new T.Mesh(new T.SphereGeometry(1,20,12),lea);seat.scale.set(.125,.03,.17);sad.add(seat);
  const fr=new T.Mesh(new T.SphereGeometry(1,14,10),dk);fr.scale.set(.04,.04,.035);fr.position.set(0,.03,.14);sad.add(fr);
  const bk=new T.Mesh(new T.SphereGeometry(1,14,10),lea);bk.scale.set(.1,.045,.03);bk.position.set(0,.025,-.16);sad.add(bk);
  for(const o of[seat,fr,bk]){o.castShadow=true;o.userData.drShadowCaster=true;o.frustumCulled=false}
  dm.add(rig);dm.add(sad);dm.updateMatrixWorld(true);hips.attach(rig);hips.attach(sad);
  /* riendas: de cada mano al cuello del dino (se actualizan cada cuadro) */
  const nk=dm.getObjectByName("Neck1")||dm.getObjectByName("Neck2"),hands=[am.getObjectByName("L_Hand"),am.getObjectByName("R_Hand")],cyl=new T.CylinderGeometry(1,1,1,5),rein=new T.MeshStandardMaterial({color:0x5a3416,roughness:.8});
  const rs=hands.map(()=>{const m=new T.Mesh(cyl,rein);m.frustumCulled=false;m.userData.drShadowCaster=false;dm.add(m);return m});
  const a=new T.Vector3,b=new T.Vector3,d=new T.Vector3,up=new T.Vector3(0,1,0),sx=[.06,-.06];
  function reins(){if(!nk)return;for(let i=0;i<2;i++){if(!hands[i])continue;hands[i].getWorldPosition(a);dm.worldToLocal(a);nk.getWorldPosition(b);b.x+=sx[i]*.5;b.y+=.03;dm.worldToLocal(b);
   d.subVectors(b,a);const L=d.length();rs[i].position.copy(a).addScaledVector(d,.5);rs[i].scale.set(.006,L,.006);rs[i].quaternion.setFromUnitVectors(up,d.normalize())}}
  /* inclinación extra al agacharse: se guardan la pose sentada y la pose inclinada de la columna */
  const sp=[am.getObjectByName("Spine01"),am.getObjectByName("Spine02")],b0=sp.map(b=>b.quaternion.clone());
  rotW(sp[0],X,P.duckLean,am);rotW(sp[1],X,P.duckLean*.6,am);const b1=sp.map(b=>b.quaternion.clone());sp.forEach((b,i)=>b.quaternion.copy(b0[i]));
  let w=0;
  return{rig,rd(air,duck){const t=duck>0&&!air?1:0;w+=(t-w)*.2;if(w<.003)w=0;sp.forEach((b,i)=>b.quaternion.copy(b0[i]).slerp(b1[i],w));reins()}}}
 return{attach,P}};
