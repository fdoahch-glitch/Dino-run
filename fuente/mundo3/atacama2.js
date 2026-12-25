/* ===== MUNDO "Atacama 2.0" =====
   Clon del Mundo 2 (Desierto de Atacama) con TODO el escenario hecho en Blender
   (fuente/mundo3/blender/kit_atacama2.py → atacama2_kit.glb, embebido en <script id="drMundo3Kit">).
   Mismas reglas, obstáculos, jefe y premios que el Mundo 2: solo cambia lo que se ve.
   El código carga los modelos y decide al azar qué aparece y dónde (InstancedMesh: 1 llamada de dibujo por modelo).
   Seguridad contra "objetos pegados en pantalla": el grupo del escenario 2.0 SOLO está dentro de la escena mientras
   corres en Atacama 2.0 (se agrega y se quita de la escena), y toda instancia sin colocar tiene escala 0 y count 0. */
(()=>{
const M3=window.drM3={want:true,on:false,ready:false,WIN:1};
M3.setWant=()=>{M3.want=true}; /* 19-dic: siempre activo (los mundos clásicos se quitaron) */
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_atacama2.py (ground_h). y de Blender = -z local del juego */
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .03*(1-(ax/PW)**2);
 const bank=ss(PW,PW+1.2,ax)*.18,dune=(.34*Math.sin(y*per*2+x*.3)+.2*Math.sin(y*per*3-x*.17+1))*ss(PW+1,PW+6,ax),
 far=ss(18,60,ax)*(2.0+1.2*Math.sin(y*per+ax*.05+(x>0?0:2))+.6*Math.sin(y*per*2-ax*.09));return bank+dune+far}
let rs=20261214;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},root=null,TI=null,tiles=[],groups=[],obst=new Map(),loading=null,T=null;
/* reparto (al azar en cada vuelta de 192 m): modelo, cantidad, franja x (m desde el centro), escala, sombra */
const RULES=[
 {k:"roca_1",n:16,x:[7.2,34],s:[.6,1.5],sh:1.5},{k:"roca_2",n:12,x:[7.2,34],s:[.6,1.3],sh:1.7},{k:"roca_3",n:10,x:[7.5,34],s:[.6,1.3],sh:1.3},
 {k:"roca_laja",n:10,x:[7,30],s:[.7,1.3],sh:1.6},
 {k:"matorral",maxZ:120,n:24,x:[6.4,24],s:[1.2,1.9],sh:1.2},{k:"brote",maxZ:100,n:22,x:[6.2,20],s:[1,1.6]},
 {k:"mata_seca",maxZ:100,n:22,x:[6.6,22],s:[1,1.5]},
 {k:"flores_1",maxZ:80,n:12,x:[6.2,15],s:[1.6,2.3]},{k:"flores_2",maxZ:80,n:12,x:[6.2,15],s:[1.6,2.3]},
 {k:"roca_1",maxZ:205,minZ:120,n:6,x:[12,26],s:[2.2,3.2],sh:0,id:"grande"}];
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=(n,clamp)=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=clamp?T.ClampToEdgeWrapping:T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const S=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.15},o));
 /* CAL = corrección por la luz y el post-proceso del juego (luz cálida + contraste + saturación se comen el azul).
    Calibrado midiendo píxeles contra el Mundo 2 clásico: así la arena sale crema-anaranjada y no amarilla. */
 const CAL={arena:[1.12,1.08,2.0],duna:[1.08,1.02,1.7],mtn:[1.05,1.0,2.0],vega:[.92,.86,1.5],prop:[1.0,1.08,1.45]},c=k=>new T.Color().setRGB(...CAL[k]);
 return{prop:S({color:c("prop")}),leaf:S({side:T.DoubleSide,color:c("prop")}),
  arena:new T.MeshLambertMaterial({vertexColors:true,map:tx("arena"),color:c("arena")}),duna:new T.MeshLambertMaterial({vertexColors:true,map:tx("duna"),color:c("duna")}),
  coin:new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.35,emissive:0xd89000,fog:false,envMapIntensity:1.1}),
  mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn")}),
  /* cada cerro trae su dibujo nítido en textura (franjas, cárcavas, gorro de arena) */
  cerro_1:new T.MeshLambertMaterial({vertexColors:true,fog:false,map:tx("cerro_1",1),color:c("mtn")}),cerro_2:new T.MeshLambertMaterial({vertexColors:true,fog:false,map:tx("cerro_2",1),color:c("mtn")}),
  cerro_3:new T.MeshLambertMaterial({vertexColors:true,fog:false,map:tx("cerro_3",1),color:c("mtn")}),vega:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("vega")})}}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(90,50,20,.5)");g.addColorStop(.6,"rgba(90,50,20,.22)");g.addColorStop(1,"rgba(90,50,20,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo3Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();return K})}
const Z0=new Float32Array(16);/* matriz de escala 0: una instancia sin colocar no se ve en ningún lado */
function IM(geo,mat,n,keep){const x=new T.InstancedMesh(geo,mat,n);x.frustumCulled=false;for(let i=0;i<n;i++)x.instanceMatrix.array.set(Z0,i*16);x.count=keep?n:0;x.userData.m3=1;if(keep){x.userData.keep=1;x.renderOrder=3}root.add(x);return x}
function build(){const MT=mats();M3.mats=MT;root=new T.Group;root.name="drM3";root.userData.m3=1;
 TI=IM(K.pista_arena,MT.arena,NTILE);TI.receiveShadow=true;
 M3.DN=IM(K.pista_dunas,MT.duna,NTILE);M3.DF=IM(K.pista_dunas_far||K.pista_dunas,MT.duna,NTILE);M3.DE=IM(K.pista_deco,MT.leaf,NTILE);
 for(let i=0;i<NTILE;i++)tiles.push({z:ZMIN+12+i*TL}); for(const m of[TI,M3.DN,M3.DF])m.renderOrder=2;/* el suelo se pinta después de los objetos: la GPU no gasta en lo tapado */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;M3.SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);M3.SH.renderOrder=1;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/brote|mata|flores|matorral/.test(r.k)?MT.leaf:MT.prop;
  const near=IM(geo,mat,r.n);near.castShadow=/^roca/.test(r.k)&&!r.id;const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,it,rad:Math.max(window.drVista.radio(geo),(r.sh||0)*.9+.6)+(near.castShadow?5:0)})}
 /* cerros rayados con gorro de arena, quietos al fondo (como el mundo 2) y pradera verde al pie */
 const MP=[[-175,250,1.25,"cerro_3"],[-105,226,1.0,"cerro_1"],[-38,262,1.35,"cerro_2"],[30,238,1.15,"cerro_3"],[98,228,1.05,"cerro_2"],[165,252,1.3,"cerro_1"],[-240,214,1.0,"cerro_2"],[235,220,1.1,"cerro_3"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=IM(K[k],MT[k]&&MT[k].map?MT[k]:MT.mtn,byK[k].length,true);byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-6,z);O0.scale.setScalar(s);O0.rotation.set(0,ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 if(K.vega){const v=IM(K.vega,MT.vega,1,true);O0.position.set(0,.6,172);O0.scale.setScalar(1);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 M3.gD={near:M3.DE};window.drVista.prepara([M3.gD,...groups]);M3.ready=true}
function spawn(r,o,z){const side=rnd()<.5?-1:1,x=side*(r.x[0]+(r.x[1]-r.x[0])*Math.pow(rnd(),1.5));o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=rnd()*TAU;o.fl=rnd()<.5?-1:1}
function groundAt(x,z){const p=tiles[0].z;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0,SH=M3.SH,V=window.drVista;let shk=0,tn=0,tf=0,dc=0,dl=0;const gD=M3.gD;
 for(const t of V.orden(tiles)){if(!V.tramo(t.z,TL+2))continue;O.position.set(0,0,t.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);
  if(t.z<FAR+12){M3.DN.setMatrixAt(tn,O.matrix);if(V.lejos(gD,t.z-TL/2))gD.far.setMatrixAt(dl++,O.matrix);else M3.DE.setMatrixAt(dc++,O.matrix);tn++}else M3.DF.setMatrixAt(tf++,O.matrix)}
 TI.count=tn+tf;M3.DN.count=tn;M3.DF.count=tf;for(const m of[TI,M3.DN,M3.DF])m.instanceMatrix.needsUpdate=true;V.fin(gD,dc,dl);
 for(const gr of groups){let c0=0,c1=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205)||z<(gr.r.minZ||-99))continue;const x=o.x+(o.x>0?1:-1)*dlw;if(!V.ve(x,z,gr.rad*o.s+1.5))continue;
   O.position.set(x,groundAt(x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();if(V.lejos(gr,z-gr.rad*o.s))gr.far.setMatrixAt(c1++,O.matrix);else gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.06;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  V.fin(gr,c0,c1)}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true}
/* polvo del desierto al correr: nubecitas de arena detrás del jugador */
let DU=null,duI=0,duAcc=0,wasAir=false;
function dustTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(240,214,170,.95)");g.addColorStop(.5,"rgba(232,200,150,.55)");g.addColorStop(1,"rgba(226,192,140,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function dustEmit(px,n,up){for(let k=0;k<n;k++){const d=DU[duI++%DU.length];d.life=1;d.vx=(Math.random()-.5)*1.6;d.vy=up*(.5+Math.random()*.6);d.vz=-.4-Math.random()*.8;d.sz=.6+Math.random()*.5;
  d.sp.position.set(px+(Math.random()-.5)*.5,.4,-.7-Math.random()*.4);d.sp.visible=true}}
function dustStep(ds,dt){if(!DU){const tx=dustTex();DU=[];for(let i=0;i<20;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,depthTest:false,opacity:0}));sp.visible=false;sp.renderOrder=4;root.add(sp);DU.push({sp,life:0,vx:0,vy:0,vz:0,sz:1})}}
 const B=window.drBossAPI,g=G();if(!B||!g)return;const px=B.px(),py=B.py(),air=py>.06;
 if(g.state==="play"&&!air){duAcc+=dt*13;while(duAcc>=1){duAcc--;dustEmit(px,1,.9)}}
 if(wasAir&&!air)dustEmit(px,7,1.6);wasAir=air;
 for(const d of DU){if(d.life<=0)continue;d.life-=dt/.95;if(d.life<=0){d.sp.visible=false;continue}const p=d.sp.position;p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt-ds;
  const a=1-d.life;d.sp.scale.setScalar(d.sz*(1+a*2.4));d.sp.material.opacity=.62*Math.min(1,d.life*2.2)}}
/* moneda dorada con dinosaurio (misma colisión, cambia lo que se ve) */
const CO=new WeakMap();
function skinCoins(g,on){const geo=K&&K.moneda_dino?(window.drBoostGeo?window.drBoostGeo(K.moneda_dino):K.moneda_dino):null;if(!geo||!g.pools||!g.pools.coin)return;for(const o of g.pools.coin){const m=o.m;if(!m||!m.isMesh)continue;let s=CO.get(m);
  if(!s){if(!on)continue;s={g:m.geometry,m:m.material};CO.set(m,s)}
  if(on){if(m.geometry!==geo){m.geometry=geo;m.material=M3.mats.coin}}else if(m.geometry!==s.g){m.geometry=s.g;m.material=s.m}}}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM3Step=function(ds){if(!M3.on||!M3.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;try{dustStep(ds,dt)}catch(e){}
 for(const t of tiles){t.z-=ds;if(t.z<ZMIN)t.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}};/* se colocan al dibujar (hook), con la cámara de ese cuadro */
/* qué se esconde del mundo 2 clásico mientras corres en Atacama 2.0: suelo, pista, rocas, matas, cordillera; el cielo y el sol quedan */
function isClassic(o){if(o===root||o.userData.m2||o.userData.m3||o.name==="drM2")return false;
 if(o.isInstancedMesh)return true;
 if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"){const p=o.geometry.parameters||{};if(p.height>=150)return true;if(o.position.y>=5&&Math.abs(o.position.x)>=7&&o.position.y<40)return true}
 if(o.isGroup||o.type==="Object3D"){let mt=false;o.traverse(x=>{if(!mt&&/^mountain/i.test(x.name||""))mt=true});return mt}
 return false}
const CL=new WeakMap();function cls(o){let v=CL.get(o);if(v===undefined){v=isClassic(o);CL.set(o,v)}return v}
/* obstáculos de Blender: tronco seco, roca del desierto y fósil real (misma colisión: solo cambia lo que se ve) */
const OB={log:"obst_tronco",boulder:"obst_roca",stump:"obst_tocon"},OBS={log:{x:3.5,y:1.0},boulder:{x:2.3,y:1.75},stump:{x:2.1,y:1.9}};
function skinObst(on){const g=G();if(!g||!g.pools)return;for(const k in OB){for(const o of g.pools[k]||[]){let s=obst.get(o);
  if(on&&!s&&K&&K[OB[k]]){const g2=K[OB[k]],b2=g2.boundingBox,s2=b2.getSize(new T.Vector3()),c2=b2.getCenter(new T.Vector3()),Z=OBS[k];
    let kx,ky,kz;if(k==="log"){kx=Z.x/s2.x;ky=kz=Z.y/s2.y}else{kx=kz=Z.x/Math.max(s2.x,s2.z);ky=Z.y/s2.y}
    const mesh=new T.Mesh(g2,M3.mats.prop);mesh.castShadow=true;mesh.userData.m3=1;{const B=window.DR_OBJ_BOOST||1;kx*=B;ky*=B;kz*=B}mesh.scale.set(kx,ky,kz);mesh.position.set(-c2.x*kx,-b2.min.y*ky,-c2.z*kz);
    const ext=window.drObstSkin&&window.drObstSkin(k,Z,"m3");const mm=ext||mesh;s={mesh:mm};obst.set(o,s);o.m.add(mm)}
  if(s)s.mesh.visible=on}}}
function setOn(g,on){M3.on=on;if(on){if(root.parent!==g.sc)g.sc.add(root);place()}else if(root.parent)root.parent.remove(root);skinObst(on);skinCoins(g,on)}
/* Antes de cada dibujo: apaga lo clásico y anota qué apagó; después del dibujo lo deja EXACTAMENTE como estaba.
   (Si se guardara "visible" por varios cuadros y se restaurara al salir, un objeto que el juego apagó entretanto
   —por ejemplo el árbol del Humedal al cambiar de mundo— volvería a aparecer pegado en medio de la pista.) */
const OFF=[];
function enforce(g){const want=M3.want&&g.WIN===M3.WIN&&M3.ready&&!(window.drM2&&window.drM2.on);
 if(want!==M3.on)setOn(g,want);
 if(!M3.on){if(root.parent)root.parent.remove(root);return}
 skinCoins(g,true);
 for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;if(s.mesh.parent!==o.m)o.m.add(s.mesh);/* 24-dic: al volver de otro mundo el juego vacía el obstáculo y quedaba INVISIBLE */s.mesh.visible=true;
  if(s.mesh.userData.drSkin&&!window.drPielLista(s.mesh))continue;/* su modelo aún no carga: se ve la figura original */
  for(const c of o.m.children)if(c!==s.mesh&&c.visible&&!c.userData.m2&&!c.userData.m3){c.visible=false;OFF.push(c)}}
 for(const o of g.sc.children)if(o.visible&&cls(o)){o.visible=false;OFF.push(o)}}
function restore(){for(let i=0;i<OFF.length;i++)OFF[i].visible=true;OFF.length=0}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){if(M3.want&&g.WIN===M3.WIN&&!M3.ready)load().catch(e=>console.warn("M3",e));if(M3.ready){enforce(g);if(M3.on){window.drVista.prep(c);place()}}}}catch(e){console.warn("M3",e)}try{return r0.call(this,s,c)}finally{if(OFF.length)restore()}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M3.want)load().catch(e=>console.warn("M3",e))}},300);
M3.load=load;M3.sync=()=>{const g=G();if(g&&M3.ready){enforce(g);restore()}};M3.count=()=>{let tri=0,calls=0;if(root)root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
