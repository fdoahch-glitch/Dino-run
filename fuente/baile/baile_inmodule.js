/* ===== CELEBRACIÓN: ALAN Y SU DINOSAURIO BAILAN (28-dic, pedido del dueño) — dentro del módulo del juego, al final de los demás =====
   Cuándo: al vencer al guardián de un mundo y al lograr un nuevo récord. Dura 8,5 s y se salta con un toque; después sale la pantalla de siempre
   (premio o tabla de récord) y ellos siguen bailando detrás, sin música.
   Quiénes: montado, bailan los dos (Alan sobre la montura); a pie, llega a su lado el dinosaurio de ese mundo; con un dinosaurio solo, llega Alan.
   Los pasos están en baile.js y la música en sonidos/baile.ogg: un paso por pulso, 120 por minuto.
   drBaila.show("jefe"|"record", alTerminar) · prepara(): carga al acompañante con tiempo · esRecord() · stop(). Pruebas: drBaila.pulso(n) fija el pulso. */
(()=>{const B=window.drBaila={on:false,fase:""},FIN=8.5,su=x=>x<=0?0:x>=1?1:x*x*(3-2*x),PUL=2;
 const MU=["meshy","atacamatitan","tripo","gonkoken","stego"],FI={atacamatitan:1,meshy:2,stego:3,tripo:4,gonkoken:5};
 /* alto del acompañante al lado de Alan (él mide 2,98) y cuánto se corre hacia el lado */
 const ALTO={meshy:3.7,atacamatitan:3.7,tripo:3.3,gonkoken:3,stego:2.35},LADO={meshy:2.15,atacamatitan:2.15,tripo:2.1,gonkoken:2.2,stego:2.45};
 let ac=null,L=[],t=0,w=0,wc=0,cb=null,tipo="",mus=null,last=0,fijo=null,tok=-1,oc=[],ultP=-1,saluda=0,sale=0;
 const v0=new T.Vector3,q0=new T.Quaternion,q1=new T.Quaternion,v1=new T.Vector3;
 /* ---------- cartel: el título dibujado del juego y «Toca para seguir» ---------- */
 let el=null;const cartel=()=>{if(el)return el;const m=document.getElementById("j-marco");if(!m)return null;el=document.createElement("div");el.id="j-bai";el.innerHTML='<img alt=""><div class="t">Toca para seguir</div>';m.append(el);
  for(const k of["pointerdown","pointermove","pointerup","touchstart","touchend","click"])el.addEventListener(k,e=>{e.stopPropagation();if(k==="pointerdown"&&t>1.2)acaba()},{passive:true});return el};
 /* ---------- papelitos y hojas: un solo dibujo ---------- */
 const NP=64,caja=new T.Group;sc.add(caja);let IM=null;const Q=[],ob=new T.Object3D;
 const papel=()=>{if(IM)return;IM=new T.InstancedMesh(new T.CircleGeometry(.09,6).scale(1,.6,1),new T.MeshBasicMaterial({side:T.DoubleSide,fog:false}),NP);IM.frustumCulled=false;const c=new T.Color,K=[0xffc62e,0xff7a2a,0x5fc24a,0xfff0b8,0x37b6d8,0xe8483a];for(let i=0;i<NP;i++){IM.setColorAt(i,c.setHex(K[i%K.length]));Q.push({x:(Math.random()-.5)*7,y:Math.random()*9,z:(Math.random()-.5)*4,f:Math.random()*6.3,v:1.1+Math.random()*1.1})}caja.add(IM)};
 const llueve=(dt,k)=>{if(!IM)return;IM.visible=k>.01;if(!IM.visible)return;caja.position.set(px,0,0);for(let i=0;i<NP;i++){const q=Q[i];q.y-=q.v*dt;if(q.y<0){q.y=8+Math.random();q.x=(Math.random()-.5)*7}const s=su((8.6-q.y)*2)*k;ob.position.set(q.x+Math.sin(t*1.7+q.f)*.35,q.y,q.z);ob.rotation.set(t*2.3+q.f,q.f,t*1.6+q.f*2);ob.scale.setScalar(s*(1+(i%3)*.35));ob.updateMatrix();IM.setMatrixAt(i,ob.matrix)}IM.instanceMatrix.needsUpdate=true};
 /* ---------- acompañante ---------- */
 const clave=()=>String(dino&&dino.chi||"");
 B.prepara=()=>{try{if(ac||!dino||!dino.g||/^M_/.test(clave()))return;const alan=clave()==="alan",k=MU[window.drPos|0]||"tripo",d=alan?SP[FI[k]].b():FI[clave()]?alanDino(drPH):null;if(!d)return;
  d.g.visible=false;d.g.traverse(o=>{if(o.isMesh)o.castShadow=true});dino.g.add(d.g);ac={d,k:alan?k:"alan",de:dino.g,esc:alan?ALTO[k]/CHI_H[k]:1/Math.max(.1,window.drSF?window.drSF():1),lado:alan?LADO[k]:2.1/Math.max(.1,window.drSF?window.drSF():1),z:alan?-.75:.2};d.anim(0,false,0)}catch(e){console.warn("acompañante",e);ac=null}};
 /* junta los cuerpos que ya están cargados: cada uno queda quieto (sin su animación de siempre) mientras baila */
 const suma=D=>{if(!D||!D.g||L.some(x=>x.D===D))return false;const X={D,c:[],gs:D.g.userData.gs||null,w:0};let piel=null;D.g.traverse(o=>{if(!piel&&o.isSkinnedMesh&&o.skeleton.bones.some(b=>b.name==="Hips"))piel=o});
  /* el acompañante cuelga del corredor: no contar su piel como si fuera la de este */
  if(piel&&D===dino&&ac){let p=piel;while(p&&p!==ac.d.g)p=p.parent;if(p)piel=null}
  if(piel){const m=piel.parent;let b=m.userData.baile;if(b===undefined){try{b=window.drBaile.dino(m)}catch(e){console.warn("baile",e);b=null}Object.defineProperty(m.userData,"baile",{value:b,enumerable:false})}if(b)X.c.push(b)}
  if(X.gs&&X.gs.baile)X.c.push(X.gs.baile);if(!X.c.length)return false;
  if(X.gs){X.gs.corta();X.gs.rie&&X.gs.rie(1,1)}for(const b of X.c){b.suelo&&b.suelo();b.pon()}X.anim=D.anim;D.anim=()=>{};L.push(X);return true};
 const suelta=()=>{for(const X of L){for(const b of X.c)b.quita();X.D.anim=X.anim;if(X.gs)X.gs.corta()}L=[];if(ac){ac.de.remove(ac.d.g);ac=null}for(const o of oc)if(o.on)o.m.visible=true;oc=[]};
 const despeja=()=>{for(const k in pools)for(const o of pools[k])if(o.on&&o.m.visible&&o.z>-11&&o.z<9){o.m.visible=false;oc.push(o)}};
 B.esRecord=()=>{try{const s=score();return!B.on&&tok!==drRunTok&&s>0&&s>(Number(SV.best)||0)}catch(e){return false}};
 B.show=(k,f)=>{if(B.on)B.stop();if(window.drCarreraSolo&&!window.drCarreraSolo()){f&&f();return}/* en duelo la carrera del otro sigue */cb=f;tipo=k;tok=k==="record"?drRunTok:tok;try{if(!window.drBaile||!dino||!dino.g)throw new Error("sin corredor");
   if(window.drRexCatch&&window.drRexCatch.busy)window.drRexCatch.clear();B.prepara();papel();if(!suma(dino))throw new Error("sin esqueleto");
   B.on=true;B.fase="baila";t=0;w=0;wc=0;ultP=-1;sale=0;last=performance.now();despeja();document.body.classList.add("drBailando");
   const e=cartel();if(e){e.firstChild.src="jur/img/"+(k==="record"?"t_record":"t_ganaste")+".webp";e.firstChild.alt=k==="record"?"¡Nuevo récord!":"¡Ganaste!";e.className="si"}
   mus=window.drSon&&window.drSon.toca("baile",{v:.95,fijo:1});try{(!window.drVibra||window.drVibra.on)&&navigator.vibrate&&navigator.vibrate([40,60,40,60,140])}catch(e){}
  }catch(e){console.warn("baile",e);B.stop();cb=null;f&&f()}};
 const acaba=()=>{if(B.fase!=="baila")return;B.fase="sigue";if(mus&&mus.corta&&t<FIN-.2)mus.corta();mus=null;if(el)el.className="";document.body.classList.remove("drBailando");const f=cb;cb=null;f&&f()};
 B.salta=()=>B.fase==="baila"&&(acaba(),true);/* botón Atrás */
 B.stop=()=>{if(mus&&mus.corta)mus.corta();mus=null;cb=null;const on=B.on;B.on=false;B.fase="";wc=0;suelta();if(IM)IM.visible=false;if(el)el.className="";document.body.classList.remove("drBailando");if(on&&dino&&dino.g){dino.g.rotation.set(0,0,0)}};
 B.par=()=>B.on&&ac&&ac.d.g.visible?-ac.lado*.46*dino.g.scale.x:0;/* hacia dónde correr la cámara para que quepan los dos (también la usa derrota_inmodule.js) */
 B.pulso=n=>{fijo=n};B.cuerpos=()=>L;B.estado=()=>({on:B.on,fase:B.fase,t,cuerpos:L.map(x=>x.c.length),ac:ac&&ac.k,wc});
 /* ---------- cada cuadro, después de que el juego coloca al corredor y la cámara ---------- */
 const encuadra=()=>{const g=dino.g,e=g.scale.x,dos=!!(ac&&ac.d.g.visible),mon=/^M_/.test(clave());/* medio ancho y alto de lo que baila */
  const an=dos?2.75:mon?1.9:1.7,al=mon?4.6:dos?4.3:3.9,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(an*e/(f*cam.aspect),al*e*.62/f)*(mon?1.32:1.04-.05*Math.sin(t*.4)),a=Math.sin(t*.55)*.16,cx=g.position.x+(dos?B.par()*saluda:0);
  v1.set(cx+Math.sin(a)*d,al*e*.52+.35,-Math.cos(a)*d);cam.position.lerp(v1,wc);v0.set(cx,al*e*.47,0);q0.copy(cam.quaternion);ob.position.copy(cam.position);const m=cam.matrixWorldInverse;q1.setFromRotationMatrix(mira.lookAt(v1,v0,cam.up));cam.quaternion.copy(q0).slerp(q1,wc)};
 const mira=new T.Matrix4;
 const _f=window.drFxCam;window.drFxCam=function(dt){_f&&_f.apply(this,arguments);if(!B.on)return;try{
  const n=performance.now(),re=Math.min(.05,(n-last)/1000);last=n;if(document.hidden)return;
  if(!dino||!dino.g||inMenu&&state!=="over"&&state!=="play"){B.stop();return}
  if(tipo==="jefe"&&(state!=="play"||B.fase==="sigue"&&window.drEntrada&&window.drEntrada.estado().fase!=="victoria"&&!sale)){sale=1}
  if(fijo!=null)t=fijo/PUL;else t+=re;const F_=window.drBaile.FINAL,q=t*PUL,pul=fijo!=null||q<F_?q:q<FIN*PUL?F_:q-FIN*PUL+F_;/* sostienen la pose final hasta que sale la tabla */if(B.fase==="baila"&&t>=FIN&&fijo==null)acaba();if(!B.on)return;
  if(sale){wc=Math.max(0,wc-re*2.4);w=wc;if(wc<=0||state!=="play"){B.stop();return}}else{w=fijo!=null?1:Math.min(1,w+re*3);const fi=tipo==="record"&&B.fase==="sigue";/* en la tabla del récord manda derrota_inmodule.js */wc=fijo!=null&&!fi?1:Math.max(0,Math.min(1,wc+re*(fi?-1.4:1.7)))}
  if(B.fase==="baila"&&wc>0&&cam.view&&cam.view.enabled)cam.clearViewOffset();shake=0;
  /* llega el acompañante cuando termina de cargar */
  if(ac&&!L.some(x=>x.D===ac.d)&&t>.15&&suma(ac.d)){ac.d.g.visible=true;ac.d.g.rotation.set(0,ac.k==="alan"?-.15:-.25,0);saluda=0}
  const g=dino.g,wk=su(w);g.visible=true;shM.visible=false;/* sin el parpadeo de recién golpeado ni la burbuja del escudo */g.position.set(px,0,0);g.rotation.set(0,Math.PI*wk,0);if(rexM&&rexM.g&&tipo==="record")rexM.g.visible=false;
  if(ac&&ac.d.g.visible){saluda=fijo!=null?1:Math.min(1,saluda+re*2);const s=su(saluda);ac.d.g.scale.setScalar(Math.max(.001,ac.esc*s));ac.d.g.position.set(ac.lado*(1.9-.9*s),0,ac.z)}
  g.updateMatrixWorld(true);for(const X of L){X.w=fijo!=null?1:Math.min(1,X.w+re*3);for(const b of X.c){b.paso(pul,su(X.w)*(sale?wk:1))}}
  llueve(re,B.fase==="baila"?su(t*2):sale?wc:.6);
  if(wc>0)encuadra();
  /* voces del dinosaurio y chispas en los golpes de la música */
  const p=Math.floor(pul);if(p!==ultP){ultP=p;if(B.fase==="baila"){const k=ac&&ac.k!=="alan"?ac.k:/^M_/.test(clave())?(window.DR_MONTAS[clave().slice(2)]||{}).k:clave();if((p===3||p===7||p===15)&&FI[k]&&window.drSon)window.drSon.toca("d_"+k,{v:p===15?.95:.6,p:p===7?1.12:1});
    const F=window.drFx2;if(F&&F.estalla&&(p===0||p===2||p===15))for(const s of[-1,1])F.estalla(px+s*1.7,3.2,.6,s>0?"#ffd84b":"#ff9a3a",16,5)}}
 }catch(e){console.warn("baile",e);const f=cb;B.stop();f&&f()}};
 const _rr=window.drReviveReset;window.drReviveReset=function(){if(B.on||ac)B.stop();return _rr&&_rr.apply(this,arguments)};
})();
