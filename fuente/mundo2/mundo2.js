/* ===== MUNDO DE PRUEBA "Aysén 2.0" =====
   Mundo aparte (clon del Bosque de Aysén en reglas y obstáculos) donde TODO el escenario sale del kit de Blender
   (fuente/mundo2/blender/kit_aysen2.py → aysen2_kit.glb, embebido en <script id="drMundo2Kit">).
   El código solo carga los modelos y decide al azar qué aparece y dónde (InstancedMesh, 1 llamada de dibujo por modelo).
   Los 5 mundos de siempre no cambian: este modo solo se activa al elegir "Aysén 2.0" en Mundos (window.drM2.want). */
(()=>{
const M2=window.drM2={want:(()=>{try{return localStorage.getItem("drM2")==="1"}catch(e){return false}})(),on:false,ready:false,stats:null};
M2.setWant=v=>{M2.want=!!v;try{localStorage.setItem("drM2",v?"1":"0")}catch(e){}};
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_aysen2.py (ground_h). y de Blender = -z local del juego */
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .035*(1-(ax/PW)**2);
 const bank=ss(PW,PW+.9,ax)*.32,bump=(.22*Math.sin(y*per*2+x*.35)+.14*Math.sin(y*per*3-x*.21+1))*ss(PW+1,PW+5,ax),
 hill=ss(20,62,ax)*(7.5+3.5*Math.sin(y*per+ax*.06+(x>0?0:2))+2*Math.sin(y*per*2-ax*.1));return bank+bump+hill}
let rs=20261213;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},bugs=[],TR=null,WAT=null,AR=null,arcZ=120,root=null,TI=null,TF=null,tiles=[],phase=0,groups=[],mtn=null,clouds=[],hidden=new Map(),obst=new Map(),loading=null,T=null;
/* reglas de reparto (al azar en cada vuelta): modelo, cantidad por vuelta de 192 m, franja x, escala */
const RULES=[
 {k:"arbol_frondoso",n:12,x:[8,30],s:[.9,1.25],far:1,sh:4.2},
 {k:"arbol_araucaria",n:12,x:[9,38],s:[.95,1.3],far:1,sh:3.2},{k:"arbol_coihue",n:12,x:[8.5,36],s:[1,1.35],far:1,sh:3.8},
 {k:"arbol_cipres",n:10,x:[9,36],s:[.9,1.3],far:1,sh:2.8},{k:"arbol_helecho",n:12,x:[6.8,22],s:[1,1.45],far:1,sh:2.4},
 {k:"arbusto_nalca",maxZ:100,n:10,x:[6.4,18],s:[1.1,1.6],sh:1.6},{k:"arbusto_helechos",maxZ:100,n:14,x:[6.1,20],s:[1,1.6],sh:1.3},
 {k:"arbusto_calafate",maxZ:100,n:6,x:[6.4,22],s:[1,1.4],sh:1.4},{k:"arbusto_equiseto",maxZ:100,n:6,x:[6.2,16],s:[1,1.4]},
 {k:"hojas_tropicales",maxZ:100,n:16,x:[6.0,16],s:[1,1.5],sh:1.4},
 {k:"flores_1",maxZ:90,n:20,x:[5.9,15],s:[1.5,2.2]},{k:"flores_2",maxZ:90,n:20,x:[5.9,15],s:[1.5,2.2]},
 {k:"hongos",maxZ:90,n:10,x:[6.2,14],s:[1.3,2],sh:1},
 {k:"totem",maxZ:150,n:4,x:[7.2,9.5],s:[1,1.25],face:.55,sh:1.8},
 {k:"acantilado",n:1,x:[11.5,13],s:[.62,.7],face:.6,with:["cascada_agua"],min:30},
 {k:"sauropodo",n:2,x:[17,26],s:[1.3,1.6],side:1,min:60},
 {k:"roca_1",maxZ:150,n:6,x:[6.8,34],s:[.7,1.5],sh:1.4},{k:"roca_2",maxZ:150,n:6,x:[6.8,34],s:[.7,1.4],sh:1.6},{k:"roca_3",maxZ:150,n:5,x:[7,34],s:[.7,1.3],sh:1},
 {k:"deco_tronco",maxZ:150,n:4,x:[7.5,22],s:[.85,1.15],sh:2},{k:"deco_tocon",maxZ:150,n:4,x:[7,24],s:[.8,1.2],sh:1}];
function plastic(m,rim){/* brillo de juguete: borde luminoso suave + realce especular; mantiene la curvatura global del juego */
 m.onBeforeCompile=function(sh){T.Material.prototype.onBeforeCompile.call(this,sh);
  sh.fragmentShader=sh.fragmentShader.replace("#include <dithering_fragment>","#include <dithering_fragment>\n{vec3 vd=normalize(vViewPosition);float fr=pow(1.0-abs(dot(normalize(vNormal),vd)),3.0);gl_FragColor.rgb+=fr*"+rim.toFixed(3)+"*vec3(1.0,.98,.9);}")};
 m.customProgramCacheKey=()=>"drM2plastic"+rim;return m}
function mats(){const S=(o)=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.42,metalness:0,envMapIntensity:.55},o));
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n];const t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const tierra=tx("tierra"),pasto=tx("pasto"),roca=tx("roca"),agua=tx("agua");
 return{prop:plastic(S({}),.22),leaf:plastic(S({roughness:.5,side:T.DoubleSide}),.18),
  rock:plastic(S({map:roca,roughness:.6,emissive:0x4a4a42,emissiveMap:roca}),.16),
  ground:new T.MeshLambertMaterial({vertexColors:true}),
  tierra:new T.MeshLambertMaterial({vertexColors:true,map:tierra,color:0xf6eee6}),pasto:new T.MeshLambertMaterial({vertexColors:true,map:pasto}),
  water:new T.MeshBasicMaterial({map:agua,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide}),
  mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:0xdbe8f0,emissive:0x1c2c38}),cloud:new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:.96,depthWrite:false}),
  bug:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})}}
function glowTex(){const c=document.createElement("canvas");c.width=64;c.height=128;const x=c.getContext("2d");
 const g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,"rgba(255,245,170,1)");g.addColorStop(.4,"rgba(255,205,70,.7)");g.addColorStop(1,"rgba(255,170,30,0)");
 x.save();x.scale(1,2);x.fillStyle=g;x.fillRect(0,0,64,64);x.restore();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function mistTex(){const c=document.createElement("canvas");c.width=4;c.height=128;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,128);
 g.addColorStop(0,"rgba(235,245,255,0)");g.addColorStop(.45,"rgba(235,245,255,.55)");g.addColorStop(.8,"rgba(225,240,250,.85)");g.addColorStop(1,"rgba(220,238,248,.9)");
 x.fillStyle=g;x.fillRect(0,0,4,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(20,40,10,.55)");g.addColorStop(.6,"rgba(20,40,10,.25)");g.addColorStop(1,"rgba(20,40,10,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo2Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();return K})}
const IM=(geo,mat,n)=>{const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;root.add(m);return m};
function build(){const g=G(),sc=g.sc,MT=mats();M2.mats=MT;root=new T.Group;root.name="drM2";root.visible=false;sc.add(root);
 /* suelo en loop: 8 tramos de 24 m que se reciclan. Tierra con grietas/huellas/piedras (textura horneada en Blender),
    pasto con textura (cerca con más detalle, lejos liviano) y decoración del borde solo cerca. */
 TI=IM(K.pista_tierra,MT.tierra,NTILE);TI.receiveShadow=true;
 M2.PN=IM(K.pista_pasto,MT.pasto,NTILE);M2.PF=IM(K.pista_pasto_far||K.pista_pasto,MT.pasto,NTILE);
 M2.DE=IM(K.pista_deco,MT.prop,NTILE);
 for(let i=0;i<NTILE;i++)tiles.push({position:{z:ZMIN+12+i*TL}});
 /* sombras de contacto bajo árboles y arbustos (un solo dibujo) */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;const SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);SH.renderOrder=1;M2.SH=SH;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;
  const mat=/helech|nalca|equiseto|hojas|flores/.test(r.k)?MT.leaf:(/totem|acantilado/.test(r.k)?MT.rock:MT.prop);
  const near=IM(geo,mat,r.n);near.castShadow=!/flores|hongos/.test(r.k);
  let far=null;if(r.far&&K[r.k+"_far"])far=IM(K[r.k+"_far"],mat,r.n);
  const extra=(r.with||[]).filter(k=>K[k]).map(k=>{const m=IM(K[k],k==="cascada_agua"?MT.water:MT.prop,r.n);if(k==="cascada_agua")WAT=MT.water;return m});
  const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+(r.min||0)+rnd()*(LOOP-(r.min||0)));it.push(o)}groups.push({r,near,far,extra,it})}
 /* arco de piedra con musgo que cruza la pista, una vez por vuelta */
 if(K.arco){AR=IM(K.arco,MT.rock,1);AR.castShadow=true;arcZ=120}
 /* cordillera con volumen y textura de roca (quieta, al fondo) + bruma suave delante */
 const MP=[[-175,250,1.25,"cerro_3"],[-105,225,1.0,"cerro_1"],[-40,262,1.35,"cerro_2"],[30,238,1.15,"cerro_3"],[100,228,1.05,"cerro_2"],[165,252,1.3,"cerro_1"],[-240,215,1.0,"cerro_2"],[235,220,1.1,"cerro_3"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=IM(K[k],MT.mtn,byK[k].length);byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-9,z+20);O0.scale.setScalar(s*.9);O0.rotation.set(0,ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 const mm=new T.MeshBasicMaterial({map:mistTex(),transparent:true,depthWrite:false,fog:false});
 for(const [z,y,h] of [[205,6,34],[178,2,22]]){const p=new T.Mesh(new T.PlaneGeometry(900,h),mm);p.position.set(0,y,z);p.rotation.y=Math.PI;p.renderOrder=2;p.frustumCulled=false;root.add(p)}
 for(const k of["nube_1","nube_2"]){const im=IM(K[k],MT.cloud,6);const cs=[];for(let i=0;i<6;i++)cs.push({x:ru(-170,170),y:ru(30,52),z:ru(180,270),s:ru(1.5,2.6),r:ru(-.4,.4),v:ru(.4,1.1)});clouds.push({im,cs})}
 /* mariposas cerca de la orilla y pajaritos en el cielo (se mueven con la pista y aletean) */
 for(const [k,n,fly] of [["mariposa_1",7,0],["mariposa_2",7,0],["pajaro",6,1]]){if(!K[k])continue;const im=IM(K[k],MT.bug,n);const it=[];
  for(let i=0;i<n;i++){const o={fly};bugSpawn(o,ru(0,110));it.push(o)}bugs.push({im,it})}
 /* estela brillante bajo las monedas */
 TR=IM(new T.PlaneGeometry(.95,2.3).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowTex(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.85}),48);TR.renderOrder=3;TR.count=0;M2.TR=TR;
 moveClouds(0);
 M2.groups=groups;M2.ready=true}
function bugSpawn(o,z){const side=rnd()<.5?-1:1;o.z=z;o.ph=rnd()*TAU;
 if(o.fly){o.x=ru(-30,30);o.y=ru(11,19);o.vx=(rnd()<.5?-1:1)*ru(3,6);o.s=ru(1.6,2.2)}else{o.x=side*ru(5.6,10);o.y=ru(.9,2.4);o.vx=0;o.s=ru(1.6,2.1)}}
function spawn(r,o,z){const side=r.side||(rnd()<.5?-1:1),x=side*(r.x[0]+(r.x[1]-r.x[0])*Math.pow(rnd(),1.6));o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.fl=r.face||r.side?1:(rnd()<.5?-1:1);o.y=0;
 /* los modelos con "cara" (tótem, cascada) miran hacia la cámara y un poco hacia la pista */
 o.ry=r.face?Math.atan2(-Math.sign(x)*r.face,-1)+ru(-.12,.12):(r.side?(rnd()<.5?0:Math.PI)+ru(-.25,.25):rnd()*TAU)}
function groundAt(x,z){const p=tiles.length?tiles[0].position.z:0;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0;let shk=0;const SH=M2.SH;
 let tn=0,tf=0;for(const t of tiles){O.position.set(0,0,t.position.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();
  TI.setMatrixAt(tn+tf,O.matrix);if(t.position.z<FAR+12){M2.PN.setMatrixAt(tn,O.matrix);M2.DE.setMatrixAt(tn,O.matrix);tn++}else M2.PF.setMatrixAt(tf++,O.matrix)}
 TI.count=NTILE;M2.PN.count=M2.DE.count=tn;M2.PF.count=tf;for(const m of [TI,M2.PN,M2.PF,M2.DE])m.instanceMatrix.needsUpdate=true;
 for(const gr of groups){let c0=0,c1=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205))continue;const x=o.x+(o.x>0?1:-1)*dlw;
   O.position.set(x,groundAt(x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();
   if(gr.far&&z>62)gr.far.setMatrixAt(c1++,O.matrix);else{for(const e of gr.extra)e.setMatrixAt(c0,O.matrix);gr.near.setMatrixAt(c0++,O.matrix)}
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.08;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  gr.near.count=c0;gr.near.instanceMatrix.needsUpdate=true;for(const e of gr.extra){e.count=c0;e.instanceMatrix.needsUpdate=true}if(gr.far){gr.far.count=c1;gr.far.instanceMatrix.needsUpdate=true}}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true;
 if(AR){O.position.set(0,groundAt(0,arcZ)-.1,arcZ);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();AR.setMatrixAt(0,O.matrix);AR.count=arcZ<205?1:0;AR.instanceMatrix.needsUpdate=true}
 const t=performance.now()/1000;for(const b of bugs){let n=0;for(const o of b.it){if(o.z>140)continue;
   const fl=Math.cos(t*(o.fly?9:16)+o.ph);O.position.set(o.x+(o.fly?0:Math.sin(t*1.3+o.ph)*.6),o.y+Math.sin(t*2.1+o.ph)*(o.fly?.6:.35),o.z);
   O.rotation.set(0,o.fly?(o.vx>0?-Math.PI/2:Math.PI/2):Math.sin(t*.9+o.ph)*1.2,0);O.scale.set(o.s*(o.fly?1:.25+.75*Math.abs(fl)),o.s*(o.fly?.6+.4*fl:1),o.s);O.updateMatrix();b.im.setMatrixAt(n++,O.matrix)}
  b.im.count=n;b.im.instanceMatrix.needsUpdate=true}}
/* estela de luz bajo cada moneda visible (se arma justo antes de dibujar) */
function trails(g){if(!TR)return;let n=0;const pc=g.pools.coin||[];for(const o of pc){if(!o.on||!o.m.visible||n>=48)continue;const p=o.m.position;if(p.z>110)continue;
  O.position.set(p.x,.07,p.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TR.setMatrixAt(n++,O.matrix)}TR.count=n;TR.instanceMatrix.needsUpdate=true}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM2Step=function(ds){if(!M2.on||!M2.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;
 for(const t of tiles){t.position.z-=ds;if(t.position.z<ZMIN)t.position.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.z<ZMIN+(gr.r.n<3?-10:4))spawn(gr.r,o,o.z+LOOP)}
 arcZ-=ds;if(arcZ<-20)arcZ+=LOOP*2;
 for(const b of bugs)for(const o of b.it){o.z-=ds*(o.fly?.35:1);o.x+=o.vx*dt;if(o.z<-8||Math.abs(o.x)>60)bugSpawn(o,ru(90,140))}
 for(const t of clouds)for(const c of t.cs){c.x+=c.v*.016;if(c.x>200)c.x=-200}
 if(WAT&&WAT.map)WAT.map.offset.y=(WAT.map.offset.y+dt*.9)%1;
 moveClouds();place()};
/* monedas por carril (como la referencia): filas de monedas en los 3 carriles, olas que cambian de carril y arcos sobre troncos.
   Solo en Aysén 2.0 y en ~1 de cada 3 filas; el resto de filas son las del juego normal. */
const LN=[2.4,0,-2.4];
window.drM2Row=function(z,put){if(!M2.on||Math.random()>.34)return false;const g=G();if(!g||!g.pools||!g.pools.coin)return false;const pc=g.pools.coin;
 const C=(x,zz,y)=>{const o=pc.find(c=>!c.on);put("coin",1,zz,y);if(o&&o.on){o.baseX=x}};const r=Math.random(),f=Math.floor(Math.random()*3);
 if(r<.4){for(let l=0;l<3;l++){const lg=l===f;if(lg)put(Math.random()<.5?"log":"boulder",l,z+6.6);for(let i=0;i<5;i++){const dz=i*2.2+2.2,h=lg?Math.max(0,1-((dz-6.6)/3.4)**2):0;C(LN[l],z+dz,.8+h*1.9)}}}
 else if(r<.75){let a=f,b=(f+(Math.random()<.5?1:2))%3;for(let i=0;i<10;i++){const t=ss(0,1,(i-2)/6);C(LN[a]+(LN[b]-LN[a])*t,z+i*1.9,.8)}}
 else{for(let i=0;i<12;i++)C(Math.sin(i*.55)*2.4,z+i*1.8,.8+.5*Math.abs(Math.sin(i*.55)))}
 return true};
function moveClouds(){const O1=O||(O=new T.Object3D);for(const t of clouds){t.cs.forEach((c,i)=>{O1.position.set(c.x,c.y,c.z);O1.rotation.set(0,c.r,0);O1.scale.setScalar(c.s);O1.updateMatrix();t.im.setMatrixAt(i,O1.matrix)});t.im.instanceMatrix.needsUpdate=true}}
/* qué se esconde del mundo clásico mientras corres en Aysén 2.0: suelo, pista, árboles, arbustos, helechos, cordillera y rayos */
function isClassic(o){if(o===root||o.userData.m2)return false;
 if(o.isInstancedMesh)return true;
 if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"){const p=o.geometry.parameters||{};if(p.height>=150)return true;if(o.position.y>=5&&Math.abs(o.position.x)>=7&&o.position.y<40)return true}
 if(o.isGroup||o.type==="Object3D"){let mt=false;o.traverse(x=>{if(!mt&&/^mountain/i.test(x.name||""))mt=true});return mt}
 return false}
const CL=new WeakMap();function cls(o){let v=CL.get(o);if(v===undefined){v=isClassic(o);CL.set(o,v)}return v}
/* obstáculos con modelo de Blender: mismo objeto y misma colisión, solo cambia lo que se ve */
const OB={log:"obst_tronco",boulder:"obst_roca",stump:"obst_tocon"};
/* tamaño de los obstáculos de Blender (en unidades del objeto, igual que los del juego: el juego luego escala por drK) */
const OBS={log:{x:3.5,y:1.0},boulder:{x:2.3,y:1.75},stump:{x:2.1,y:1.9}};
function skinObst(on){const g=G();if(!g||!g.pools)return;for(const k in OB){for(const o of g.pools[k]||[]){let s=obst.get(o);
  if(on&&!s&&K&&K[OB[k]]){const m=o.m,g2=K[OB[k]],b2=g2.boundingBox,s2=b2.getSize(new T.Vector3()),c2=b2.getCenter(new T.Vector3()),Z=OBS[k];
    let kx,ky,kz;if(k==="log"){kx=Z.x/s2.x;ky=kz=Z.y/s2.y}else{kx=kz=Z.x/Math.max(s2.x,s2.z);ky=Z.y/s2.y}
    const mesh=new T.Mesh(g2,M2.mats.prop);mesh.castShadow=true;mesh.userData.m2=1;mesh.scale.set(kx,ky,kz);mesh.position.set(-c2.x*kx,-b2.min.y*ky,-c2.z*kz);
    s={mesh};obst.set(o,s);m.add(mesh)}
  if(s){s.mesh.visible=on;if(!on)for(const c of o.m.children)if(c!==s.mesh&&c.userData.m2h){c.visible=true;c.userData.m2h=0}}}}}
function hideObst(g){for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;s.mesh.visible=true;
  for(const c of o.m.children)if(c!==s.mesh&&c.visible){c.visible=false;c.userData.m2h=1}}}
function enforce(g){const want=M2.want&&g.WIN===0&&M2.ready;if(want!==M2.on){M2.on=want;root.visible=want;skinObst(want);
  if(!want){for(const [o,v] of hidden)o.visible=v;hidden.clear()}else{if(!O)O=new T.Object3D;place()}}
 if(!M2.on)return;root.visible=true;hideObst(g);try{trails(g)}catch(e){}for(const o of g.sc.children){if(o.visible&&cls(o)){if(!hidden.has(o))hidden.set(o,true);o.visible=false}}}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){if(M2.want&&!M2.ready)load().catch(e=>console.warn("M2",e));if(M2.ready)enforce(g)}}catch(e){console.warn("M2",e)}return r0.call(this,s,c)}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M2.want)load().catch(e=>console.warn("M2",e))}},300);
M2.load=load;M2.count=()=>{let tri=0,calls=0;root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
