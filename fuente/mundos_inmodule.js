/* ===== CADA MUNDO CON SU PROPIA IDENTIDAD (22-dic, propuesta aprobada, etapa 2) — dentro del módulo del juego =====
   1) OBSTÁCULOS PROPIOS: cada mundo tiene sus obstáculos con otra silueta y otro material (misma colisión que siempre):
        log (saltar) · boulder (cambiar de carril) · stump (cambiar de carril) · vine (agacharse por debajo, en TODOS los mundos) ·
        fosil (ocupa el lugar del anquilosaurio): esqueleto del dinosaurio de ese mundo.
        0 Hornitos: columnas de basalto · bomba volcánica · hornito · arco con estalactitas · Arackar.
        1 Atacama: cardón seco · cardón en flor · hongo de arenisca · arco de arenisca · Atacamatitán.
        2 Toqui: tronco de araucaria · piña de araucaria · cícada · rama de araucaria · Chilesaurus.
        3 Loma Koken: tronco varado · cantos apilados · amonite · cristales de agua · Gonkoken.
        4 Cerro Guido: tronco petrificado · lajas · monolito · dolmen con coirón · Stegouros.
      Todos son modelos de Blender (fuente/obstaculos). Los módulos de cada mundo piden la piel con window.drObstSkin(tipo, medidas, marca).
   2) REGLA PROPIA: Hornitos suelo caliente (un carril brilla y quema) · Atacama viento (te empuja de carril: agáchate para resistir) ·
      Toqui seguidillas (saltar-agacharse-saltar) · Loma Koken géiseres con ritmo (olas de chorros) · Cerro Guido derrumbe en cadena.
      Solo en carreras de un jugador y fuera de la pelea con el jefe. La frecuencia sube con la dificultad. Siempre queda un carril libre. */
(()=>{const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}},POS=()=>window.drPos|0,R=Math.random;
 const X=()=>window.drFx2||{},S=()=>window.drSfx||{};
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 const J=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)};
 const PI=Math.PI;

 /* ---------- modelos de Blender (obstaculos/blender): o<mundo>_<tipo> y, si brilla algo, o<mundo>_<tipo>_g ---------- */
 const matS=new T.MeshLambertMaterial({vertexColors:true}),matG=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 let KIT=null;const hechas=[],esperan=[];
 const kit=()=>{const el=document.getElementById("drObstKit"),GL=window.GLTFLoaderLocal;if(!el||!GL){console.warn("sin kit de obstáculos");return}
  const bin=(window.drB64?window.drB64(el.textContent.trim()):Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0))).buffer;
  new GL().parse(bin,"",gl=>{const k={};gl.scene.traverse(o=>{if(o.isMesh)k[o.name]=o});for(let p=0;p<5;p++)try{bajaArco(k["o"+p+"_vine"],k["o"+p+"_vine_g"])}catch(e){console.warn("arco",e)}KIT=k;for(const f of esperan.splice(0))try{f()}catch(e){console.warn("mundos kit",e)}},e=>console.warn("kit obstáculos",e))};
 /* 23-dic: los arcos se ven tan bajos como son. Había que agacharse, pero el hueco llegaba hasta 2,9 m (Alan mide 3) y parecía que se podía pasar
    corriendo: el golpe se sentía "sin obstáculo". El borde de abajo se engrosa hasta 1,75 m; la silueta de arriba y los pilares no cambian */
 function bajaArco(o,l){if(!o)return;const ALTO=1.75,v=new T.Vector3,L=[o,l].filter(Boolean);let bajo=99,alto=0;for(const m of L)m.updateMatrix();
  const cada=(m,f)=>{const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrix);f(v,i)}};
  cada(o,v=>{if(Math.abs(v.x)<.6)bajo=Math.min(bajo,v.y);alto=Math.max(alto,v.y)});const d=bajo-ALTO;if(d<.1||bajo>4)return;
  for(const m of L){const g=m.geometry.clone(),n=g.attributes.position.count,A=new Float32Array(n*3),inv=m.matrix.clone().invert();
   cada(m,(v,i)=>{const x=Math.abs(v.x),a=Math.max(0,Math.min(1,(1.9-x)/.7)),b=Math.max(0,Math.min(1,(alto-v.y)/(alto-bajo)));if(v.y>1.2)v.y-=d*b*a*a*(3-2*a);v.applyMatrix4(inv).toArray(A,i*3)});
   g.setAttribute("position",new T.BufferAttribute(A,3));g.computeBoundingBox();g.computeBoundingSphere();m.geometry=g}}
 /* copia de una pieza del kit (comparte geometría; el nodo trae la escala de la cuantización) */
 const pieza=n=>{const o=KIT&&KIT[n];if(!o)return null;const g=new T.Group,a=o.clone();a.material=matS;a.castShadow=true;g.add(a);const l=KIT[n+"_g"];if(l){const b=l.clone();b.material=matG;g.add(b)}return g};
 window.drKitPieza=(n,f)=>{const go=()=>{const p=pieza(n);p&&f(p)};KIT?go():esperan.push(go)};
 const TIPOS={log:1,boulder:1,stump:1,vine:1,fosil:1};
 /* piel de un obstáculo: grupo con un modelo por mundo (se crea al usarse) */
 function crea(k,Z,tag){const g=new T.Group;g.userData[tag||"m6"]=1;g.userData.drSkin=k;g.userData.vars={};const B=window.DR_OBJ_BOOST||1;g.scale.setScalar(k==="vine"?1:k==="fosil"?B*1.04:B);hechas.push(g);muestra(g,POS());return g}
 function muestra(g,pos){if(!KIT){g.userData.pos=-1;esperan.push(()=>muestra(g,POS()));return}const k=g.userData.drSkin,v=g.userData.vars;for(const q in v)v[q].visible=false;let n=v[pos];
  if(!n){n=pieza("o"+pos+"_"+k);if(!n)return;for(const q of["m2","m3","m4","m5","m6"])n.userData[q]=1;g.add(n);v[pos]=n}n.visible=true;g.userData.pos=pos}
 window.drObstSkin=function(k,Z,tag){if(!TIPOS[k])return null;try{return crea(k,Z,tag)}catch(e){console.warn("mundos piel",e);return null}};
 /* la enredadera y el anquilosaurio (ahora un esqueleto fósil) se visten con el modelo del mundo en todos los mundos */
 function viste(o,k){if(o.vsk)return;o.vsk=1;const s=crea(k,null,"m6"),v=[...o.m.children];o.m.add(s);/* la figura antigua se apaga solo cuando ya hay modelo que mostrar */const f=()=>{for(const c of v)c.visible=false};KIT?f():esperan.push(f)}
 /* ¿la piel ya tiene un modelo a la vista? Si no (kit aún cargando), se vuelve a pedir y el mundo deja puesta la figura original: nunca un obstáculo invisible */
 window.drPielLista=function(g){const v=g.userData.vars,p=g.userData.pos;if(v[p]&&v[p].visible)return true;if(KIT)muestra(g,POS());for(const q in v)if(v[q].visible)return true;return false};
 /* si cambia el mundo, cada piel muestra la suya */
 let posV=-1;function refresca(){const p=POS();if(p===posV)return;posV=p;for(const g of hechas)if(g.userData.pos!==p)muestra(g,p)}
 const _go=window.drGo;window.drGo=function(p){const r=_go.apply(this,arguments);try{refresca()}catch(e){}return r};
 kit();

 /* ---------- reglas de cada mundo ---------- */
 const dif=()=>{try{return window.drDifNow()}catch(e){return"easy"}},DF={easy:1,medium:.8,hard:.65,extreme:.52};
 const jefe=()=>{try{return window.drBossOn&&window.drBossOn()}catch(e){return false}};
 /* hay una regla por cada mundo; fuera de la pelea con el jefe */
 const PROB=[0,0,.2,.2,.2];/* probabilidad por fila de la regla que va por filas: Toqui, Loma Koken y Cerro Guido */
 const _sr=spawnRow;
 /* cur = metros hasta la próxima fila: cada patrón largo la atrasa para que no se le monte otra fila y tape los 3 carriles */
 const fRegla=z=>{const p=POS(),f=Math.floor(R()*3);
  if(p===2){/* Toqui: seguidilla en un carril: salta, agáchate, salta */
   const ks=R()<.5?["log","vine","log"]:["vine","log","vine"];ks.forEach((k,i)=>put(k,f,z+i*Math.max(9,speed*.62)));cur+=2*Math.max(9,speed*.62);for(let i=0;i<4;i++)put("coin",f,z+3+i*1.3,2.6);return true}
  if(p===3){/* Loma Koken: olas de géiseres, cada carril un compás distinto; siempre hay uno apagado */
   const ph=R()<.5?[0,.66,1.32]:[1.32,.66,0];for(let l=0;l<3;l++){const o=put2("hgeis",l,z,0);if(o){o.ph=ph[l];o.done=0;o.alt=0}}for(let i=0;i<4;i++)put("coin",f,z-3+i*1.9,.8);try{if(!window._drGeiTut){window._drGeiTut=1;toast("💦 ¡Géiseres con ritmo! Siempre hay un carril apagado",3)}}catch(e){}return true}
  if(p===4){/* Cerro Guido: derrumbe en cadena, tres filas de piedras con un camino libre que se mueve de a un carril */
   let libre=f;for(let i=0;i<3;i++){for(let l=0;l<3;l++){if(l===libre)continue;const o=put2("hroca",l,z+i*Math.max(11,speed*.78),0);if(o){o.done=0;o.ph=R()*2}}libre=Math.max(0,Math.min(2,libre+(R()<.5?-1:1)))}cur+=2*Math.max(11,speed*.78);
   try{if(!window._drDerTut){window._drDerTut=1;toast("🪨 ¡Derrumbe en cadena! Mira las sombras y sigue el camino libre",3)}}catch(e){}return true}
  return false};
 spawnRow=function(z){if(solo()&&dist>160&&!jefe()&&POS()>=2&&R()<PROB[POS()]*(1.5-DF[dif()||"easy"]*.5)){try{if(fRegla(z))return}catch(e){}}return _sr(z)};

 /* Hornitos: suelo caliente · Atacama: viento. Se calculan en cada cuadro, pegados al corredor */
 const tapado=l=>{const lejos=Math.max(16,speed*.9);for(const o of all)if(o.on&&(o.y1>0||(o.k&&o.k[0]==="h"))&&o.z>-2&&o.z<lejos&&Math.abs(o.baseX-LANES[l])<.4)return true;return false};/* ¿hay algo que golpee en ese carril dentro del próximo segundo? */
 const reg={pisa:0,t:0,cd:12,fase:0,l:1,tipo:0,ph:0,gol:0,sig:0,tut:{}};
 const franja=new T.Mesh(new T.PlaneGeometry(2.3,60).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));franja.visible=false;franja.renderOrder=2;sc.add(franja);
 /* ráfaga de Atacama (25-dic): vetas de arena que cruzan la pantalla, dibujadas dentro del 3D en UN solo dibujo que solo pinta las vetas.
    Antes era una capa de la página a pantalla completa con mezcla "screen" y un degradado que se repintaba en cada cuadro: el teléfono tenía que
    copiar y mezclar la imagen entera del juego cada vez, y los FPS caían a la mitad mientras soplaba. No volver a poner capas con mezcla sobre el juego. */
 const VU={t:{value:0},k:{value:0},l:{value:1},asp:{value:2},uLin:drLin};
 const viento=(()=>{const N=30,g=new T.InstancedBufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(N*4);for(let i=0;i<N;i++){a[i*4]=(i+J(i,1,2)*.7)/N;a[i*4+1]=J(i,3,4);a[i*4+2]=J(i,5,6);a[i*4+3]=J(i,7,8)}g.setAttribute("aR",new T.InstancedBufferAttribute(a,4));g.instanceCount=N;
  const m=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:VU,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false,
   /* x e y en anchos de pantalla: largo .5 a 1,3, grosor de 3 a 7 puntos, 8 grados de inclinación */
   vertexShader:"in vec4 aR;uniform float t,l,asp;out vec2 q;out float al;void main(){float L=.5+.8*aR.z,h=.008+.010*aR.w,x=(fract(aR.y+t*(1.5+1.1*aR.w))-.5)*(1.+L)*1.02+position.x*L,y=(aR.x-.5)*(asp+.16)+position.y*h;"
    +"vec2 p=vec2(x,y-x*.139)*2.;q=position.xy*2.;al=.55+.45*aR.z;gl_Position=vec4(p.x*l,p.y/asp,0.,1.);}",
   fragmentShader:"layout(location=0) out highp vec4 fragColor;in vec2 q;in float al;uniform float k,uLin;void main(){vec3 c=vec3(1.,.95,.80);float a=k*al*(1.-q.y*q.y)*smoothstep(1.,.35,abs(q.x));fragColor=vec4(mix(c,pow(c,vec3(2.2)),uLin),a*.5);}"}));
  m.name="drViento";m.frustumCulled=false;m.renderOrder=8;m.visible=false;sc.add(m);return m})();
 let vieK=0,vieQ=0;/* cuánto se ve y cuánto se pide: 0 sin viento, .55 aviso, .9 ráfaga: entra y sale en medio segundo */
 const sopla=(k,dt)=>{vieK+=Math.max(-dt*2,Math.min(dt*2,k-vieK));viento.visible=vieK>.01;if(viento.visible){VU.k.value=vieK;VU.l.value=reg.l;VU.t.value=(VU.t.value+dt)%600;VU.asp.value=1/cam.aspect}};
 const _fa=window.drFrameTick;
 const reinicia=()=>{reg.t=0;reg.cd=14+R()*6;reg.fase=0;franja.visible=false;reg.gol=0};
 window.drFrameTick=function(dt){_fa&&_fa(dt);vieQ=0;try{refresca();
  if(state!=="play"||paused||!solo()||jefe()||dist<150){franja.visible=false;if(reg.fase&&state!=="play")reinicia();return}
  const p=POS(),real=dt/(window.drTS||1),F=DF[dif()||"easy"]||1;if(p>1){franja.visible=false;return}
  reg.t+=real;
  if(p===0){/* HORNITOS: un carril se pone al rojo; se salta o se cambia de carril */
   if(reg.fase===0&&reg.t>=reg.cd){reg.fase=1;reg.t=0;reg.l=Math.floor(R()*3);reg.gol=0;const S_=S();S_.golpe&&S_.golpe(70,45,.8,.14,"sine");S_.aire&&S_.aire(300,120,1.2,.05,.8);if(!reg.tut.h){reg.tut.h=1;toast("🔥 ¡Suelo caliente! El carril rojo quema: salta o cámbiate",3)}}
   else if(reg.fase===1&&reg.t>=1.3*(.6+.4*F)){reg.fase=2;reg.t=0;const S_=S();S_.aire&&S_.aire(1800,500,.5,.09,1.4);vib(25)}
   else if(reg.fase===2&&reg.t>=2.4){reg.fase=0;reg.t=0;reg.cd=(12+R()*5)*F}
   const on=reg.fase>0;franja.visible=on;if(on){const x=LANES[reg.l]+drCurveAt(25,speed),warn=reg.fase===1;franja.position.set(x,.2,24);franja.material.opacity=warn?.28+.16*Math.sin(clock*18):.72+.18*Math.sin(clock*30);franja.material.color.setHex(warn?0xff3a1a:0xff8a2a);
    if(!warn){const F2=X();if(F2.chispa&&R()<dt*40)F2.chispa(x+(R()-.5)*1.8,.2,R()*6-1,0,2.5+R()*2,-1,R()<.5?"#ff8a2a":"#ffd04a",.5);
     if(Math.abs(px-LANES[reg.l])<1.3&&py<.12)reg.pisa+=real;else reg.pisa=0;
     if(!reg.gol&&reg.pisa>.35&&inv<=0&&[lane-1,lane+1].some(l=>l>=0&&l<=2&&!tapado(l))){reg.gol=1;try{toast("🔥 ¡Quema! Salta o cambia de carril",1.8)}catch(e){}hurt(null,"el suelo caliente|salta o cambia de carril")}}}}
  else{/* ATACAMA: viento de costado; agacharse resiste */franja.visible=false;
   if(reg.fase===0&&reg.t>=reg.cd){reg.fase=1;reg.t=0;reg.l=R()<.5?-1:1;reg.gol=0;const S_=S();S_.aire&&S_.aire(500,1400,1.4,.09,.7);if(!reg.tut.w){reg.tut.w=1;toast("🌬️ ¡Viento! Agáchate para resistir o te empuja de carril",3.2)}}
   else if(reg.fase===1&&reg.t>=1.4){reg.fase=2;reg.t=0;reg.sig=0}
   else if(reg.fase===2){reg.sig-=real;if(reg.sig<=0){reg.sig=.9;if(duckT>0){const S_=S();S_.nota&&S_.nota(330,.12,.05,"triangle");try{window.drPop&&window.drPop("¡Resistes!","#ffe9a0")}catch(e){}}
     else{const nl=lane+reg.l;const libre=nl>=0&&nl<=2&&!tapado(nl);
      if(libre){lane=nl;const S_=S();S_.aire&&S_.aire(900,400,.25,.09,1);vib(20);const F2=X();if(F2.estalla)F2.estalla(px,1,.2,"#ecc98a",14,4)}}}
     if(reg.t>=3){reg.fase=0;reg.t=0;reg.cd=(11+R()*5)*F}}
   vieQ=reg.fase===1?.55:reg.fase===2?.9:0}
 }catch(e){if(!window._drMunErr){window._drMunErr=1;console.warn("mundos",e)}}};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();reinicia();posV=-1;refresca()};
 /* enredadera y fósil de cada mundo: se preparan al empezar */
 const _fx=window.drFxCam;window.drFxCam=function(dt){_fx&&_fx(dt);if(state!=="play")vieQ=0;if(vieQ||vieK)sopla(inMenu?vieK=0:vieQ,paused?0:dt);for(const[n,k]of[["vine","vine"],["anky","fosil"]]){const P=pools[n];if(P&&!P._ok){P._ok=1;try{for(const o of P)viste(o,k)}catch(e){console.warn(n,e)}}}};
 window.drMundos={reg,fRegla,refresca};
})();
