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
let K=null,KM={},root=null,TI=null,TF=null,tiles=[],phase=0,groups=[],mtn=null,clouds=[],hidden=new Map(),obst=new Map(),loading=null,T=null;
/* reglas de reparto (al azar en cada vuelta): modelo, cantidad por vuelta de 192 m, franja x, escala */
const RULES=[
 {k:"arbol_pino",n:22,x:[7.8,34],s:[.95,1.35],far:1,sh:3.0},{k:"arbol_copa",n:24,x:[8,32],s:[1,1.35],far:1,sh:3.8},
 {k:"arbol_coihue",n:8,x:[9,36],s:[1,1.3],far:1,sh:3.8},{k:"arbol_helecho",n:8,x:[6.8,22],s:[1,1.45],far:1,sh:2.4},
 {k:"arbusto_nalca",maxZ:100,n:12,x:[6.3,18],s:[1.1,1.6],sh:1.6},{k:"arbusto_helechos",maxZ:100,n:20,x:[6.1,20],s:[1,1.6],sh:1.3},
 {k:"arbusto_calafate",maxZ:100,n:10,x:[6.4,22],s:[1,1.4],sh:1.4},{k:"arbusto_equiseto",maxZ:100,n:10,x:[6.2,16],s:[1,1.4]},
 {k:"hojas_tropicales",maxZ:100,n:14,x:[6.0,16],s:[1,1.5],sh:1.4},
 {k:"flores_1",maxZ:90,n:16,x:[5.9,15],s:[1.5,2.2]},{k:"flores_2",maxZ:90,n:16,x:[5.9,15],s:[1.5,2.2]},
 {k:"hongos",maxZ:90,n:9,x:[6.2,14],s:[1.3,2],sh:1},
 {k:"totem",maxZ:150,n:4,x:[7.2,9.5],s:[1,1.25],face:.55,sh:1.8},
 {k:"roca_1",maxZ:150,n:11,x:[6.8,34],s:[.7,1.5],sh:1.4},{k:"roca_2",maxZ:150,n:10,x:[6.8,34],s:[.7,1.4],sh:1.6},{k:"roca_3",maxZ:150,n:9,x:[7,34],s:[.7,1.3],sh:1},
 {k:"deco_tronco",maxZ:150,n:5,x:[7.5,22],s:[.85,1.15],sh:2},{k:"deco_tocon",maxZ:150,n:6,x:[7,24],s:[.8,1.2],sh:1}];
function plastic(m,rim){/* brillo de juguete: borde luminoso suave + realce especular; mantiene la curvatura global del juego */
 m.onBeforeCompile=function(sh){T.Material.prototype.onBeforeCompile.call(this,sh);
  sh.fragmentShader=sh.fragmentShader.replace("#include <dithering_fragment>","#include <dithering_fragment>\n{vec3 vd=normalize(vViewPosition);float fr=pow(1.0-abs(dot(normalize(vNormal),vd)),3.0);gl_FragColor.rgb+=fr*"+rim.toFixed(3)+"*vec3(1.0,.98,.9);}")};
 m.customProgramCacheKey=()=>"drM2plastic"+rim;return m}
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};const S=(o)=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.7,metalness:0,envMapIntensity:.18},o));
 return{prop:plastic(S({}),.1),leaf:plastic(S({roughness:.75,side:T.DoubleSide}),.08),
  ground:new T.MeshLambertMaterial({vertexColors:true}),
  tierra:new T.MeshLambertMaterial({vertexColors:true,map:tx("tierra"),color:0xf6eee6}),pasto:new T.MeshLambertMaterial({vertexColors:true,map:tx("pasto")}),
  roca:new T.MeshLambertMaterial({vertexColors:true,map:tx("roca")}),
  coin:new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.35,emissive:0xd89000,fog:false,envMapIntensity:1.1}),mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false}),mtnT:new T.MeshLambertMaterial({vertexColors:true,map:tx("roca"),fog:false}),cloud:new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:.96,depthWrite:false})}}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(20,40,10,.55)");g.addColorStop(.6,"rgba(20,40,10,.25)");g.addColorStop(1,"rgba(20,40,10,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo2Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();return K})}
function build(){const g=G(),sc=g.sc,MT=mats();M2.mats=MT;root=new T.Group;root.name="drM2";root.visible=false;sc.add(root);
 /* pista en loop: 8 tramos de 24 m que se reciclan (una sola llamada de dibujo) */
 const IM0=(g,m,n)=>{const x=new T.InstancedMesh(g,m,n);x.frustumCulled=false;root.add(x);return x};
 TI=IM0(K.pista_tierra,MT.tierra,NTILE);TI.receiveShadow=true;
 M2.PN=IM0(K.pista_pasto,MT.pasto,NTILE);M2.PF=IM0(K.pista_pasto_far||K.pista_pasto,MT.pasto,NTILE);M2.DE=IM0(K.pista_deco,MT.prop,NTILE);
 for(let i=0;i<NTILE;i++)tiles.push({position:{z:ZMIN+12+i*TL}});
 /* sombras de contacto bajo árboles y arbustos (un solo dibujo) */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;const SH=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);SH.frustumCulled=false;SH.renderOrder=1;root.add(SH);M2.SH=SH;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/helech|nalca|equiseto|hojas|flores/.test(r.k)?MT.leaf:MT.prop;
  const near=new T.InstancedMesh(geo,mat,r.n);near.frustumCulled=false;near.castShadow=true;root.add(near);
  let far=null;if(r.far&&K[r.k+"_far"]){far=new T.InstancedMesh(K[r.k+"_far"],mat,r.n);far.frustumCulled=false;root.add(far)}
  const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,far,it})}
 /* cordillera nevada (quieta, al fondo, como la actual) y nubes de juguete: instancias por modelo */
 const MP=[[-175,250,1.25,"cerro_3"],[-105,225,1.0,"cerro_1"],[-40,262,1.35,"cerro_2"],[30,238,1.15,"cerro_3"],[100,228,1.05,"cerro_2"],[165,252,1.3,"cerro_1"],[-240,215,1.0,"cerro_2"],[235,220,1.1,"cerro_3"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=new T.InstancedMesh(K[k],MT.mtn,byK[k].length);im.frustumCulled=false;im.userData.keep=1;byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-6,z);O0.scale.setScalar(s);O0.rotation.set(0,ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)});root.add(im)}
 for(const k of["nube_1","nube_2"]){const im=new T.InstancedMesh(K[k],MT.cloud,5);im.frustumCulled=false;im.userData.keep=1;const cs=[];for(let i=0;i<5;i++)cs.push({x:ru(-150,150),y:ru(26,44),z:ru(170,260),s:ru(1.4,2.4),r:ru(-.4,.4),v:ru(.4,1.1)});clouds.push({im,cs});root.add(im)}
 moveClouds(0);
 root.traverse(o=>{if(o.isInstancedMesh&&!o.userData.keep)o.count=0});M2.ready=true}
function spawn(r,o,z){const side=rnd()<.5?-1:1,x=side*(r.x[0]+(r.x[1]-r.x[0])*Math.pow(rnd(),1.6));o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=r.face?Math.atan2(-Math.sign(x)*r.face,-1)+ru(-.12,.12):rnd()*TAU;o.fl=r.face?1:(rnd()<.5?-1:1);o.y=0}
function groundAt(x,z){const p=tiles.length?tiles[0].position.z:0;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0;let shk=0;const SH=M2.SH;
 let tn=0,tf=0;for(const t of tiles){O.position.set(0,0,t.position.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);if(t.position.z<FAR+12){M2.PN.setMatrixAt(tn,O.matrix);M2.DE.setMatrixAt(tn,O.matrix);tn++}else M2.PF.setMatrixAt(tf++,O.matrix)}
 TI.count=NTILE;M2.PN.count=M2.DE.count=tn;M2.PF.count=tf;for(const m of[TI,M2.PN,M2.PF,M2.DE])m.instanceMatrix.needsUpdate=true;
 for(const gr of groups){let c0=0,c1=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205))continue;const x=o.x+(o.x>0?1:-1)*dlw;
   O.position.set(x,groundAt(x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();
   if(gr.far&&z>62)gr.far.setMatrixAt(c1++,O.matrix);else gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.08;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  gr.near.count=c0;gr.near.instanceMatrix.needsUpdate=true;if(gr.far){gr.far.count=c1;gr.far.instanceMatrix.needsUpdate=true}}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true}

/* polvo al correr (solo Aysén 2.0): nubecitas beige que se levantan detrás del jugador, crecen y se desvanecen */
let DU=null,duI=0,duAcc=0,wasAir=false;
function dustTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(236,215,178,.95)");g.addColorStop(.5,"rgba(226,203,165,.55)");g.addColorStop(1,"rgba(220,196,158,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function dustEmit(px,n,up){for(let k=0;k<n;k++){const d=DU[duI++%DU.length];d.life=1;d.vx=(Math.random()-.5)*1.6;d.vy=up*(.5+Math.random()*.6);d.vz=-.4-Math.random()*.8;d.sz=.6+Math.random()*.5;
  d.sp.position.set(px+(Math.random()-.5)*.5,.4,-.7-Math.random()*.4);d.sp.visible=true}}
function dustStep(ds,dt){if(!DU){const tx=dustTex();DU=[];for(let i=0;i<20;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,depthTest:false,opacity:0}));sp.visible=false;sp.renderOrder=4;root.add(sp);DU.push({sp,life:0,vx:0,vy:0,vz:0,sz:1})}}
 const B=window.drBossAPI,g=G();if(!B||!g)return;const px=B.px(),py=B.py(),air=py>.06;
 if(g.state==="play"&&!air){duAcc+=dt*13;while(duAcc>=1){duAcc--;dustEmit(px,1,.9)}}
 if(wasAir&&!air)dustEmit(px,7,1.6);wasAir=air;
 for(const d of DU){if(d.life<=0)continue;d.life-=dt/.95;if(d.life<=0){d.sp.visible=false;continue}const p=d.sp.position;p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt-ds;
  const a=1-d.life;d.sp.scale.setScalar(d.sz*(1+a*2.4));d.sp.material.opacity=.62*Math.min(1,d.life*2.2)}}
/* moneda con cara de dinosaurio (solo en Aysén 2.0): mismo objeto y misma colisión, cambia lo que se ve */
const CO=new WeakMap();
function skinCoins(g,on){const geo=K&&K.moneda_dino?(window.drBoostGeo?window.drBoostGeo(K.moneda_dino):K.moneda_dino):null;if(!geo||!g.pools||!g.pools.coin)return;for(const o of g.pools.coin){const m=o.m;if(!m||!m.isMesh)continue;let s=CO.get(m);
  if(!s){s={g:m.geometry,m:m.material};CO.set(m,s)}
  if(on){if(m.geometry!==geo){m.geometry=geo;m.material=M2.mats.coin}}else if(m.geometry!==s.g){m.geometry=s.g;m.material=s.m}}}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM2Step=function(ds){if(!M2.on||!M2.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;try{dustStep(ds,dt)}catch(e){}
 for(const t of tiles){t.position.z-=ds;if(t.position.z<ZMIN)t.position.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}
 for(const t of clouds)for(const c of t.cs){c.x+=c.v*.016;if(c.x>200)c.x=-200}
 moveClouds();place()};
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
    const mesh=new T.Mesh(g2,M2.mats.prop);mesh.castShadow=true;mesh.userData.m2=1;{const B=window.DR_OBJ_BOOST||1;kx*=B;ky*=B;kz*=B}mesh.scale.set(kx,ky,kz);mesh.position.set(-c2.x*kx,-b2.min.y*ky,-c2.z*kz);
    s={mesh};obst.set(o,s);m.add(mesh)}
  if(s){s.mesh.visible=on;if(!on)for(const c of o.m.children)if(c!==s.mesh&&c.userData.m2h){c.visible=true;c.userData.m2h=0}}}}}
function hideObst(g){for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;s.mesh.visible=true;
  for(const c of o.m.children)if(c!==s.mesh&&c.visible){c.visible=false;hidden.set(c,true)}}}
let FOG0=null;
function fogSet(g,on){const f=g.sc.fog;if(!f)return;if(on){if(!FOG0)FOG0={n:f.near,f:f.far};f.near=FOG0.n*2.4;f.far=FOG0.f*2.6}else if(FOG0){f.near=FOG0.n;f.far=FOG0.f}}
function enforce(g){const want=M2.want&&g.WIN===0&&M2.ready;if(want!==M2.on){M2.on=want;root.visible=want;skinObst(want);skinCoins(g,want);fogSet(g,want);
  if(want)place()}
 if(!M2.on){root.visible=false;M2.off=1;for(const c of root.children)if(c.isInstancedMesh){if(c.userData.n==null)c.userData.n=c.count;c.count=0}return}root.visible=true;if(M2.off){M2.off=0;for(const c of root.children)if(c.isInstancedMesh&&c.userData.keep)c.count=c.userData.n}hideObst(g);skinCoins(g,true);for(const o of g.sc.children){if(o.visible&&cls(o)){if(!hidden.has(o))hidden.set(o,true);o.visible=false}}}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){if(M2.want&&!M2.ready)load().catch(e=>console.warn("M2",e));if(M2.ready)enforce(g)}}catch(e){console.warn("M2",e)}try{return r0.call(this,s,c)}finally{for(const o of hidden.keys())o.visible=true;hidden.clear()}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M2.want)load().catch(e=>console.warn("M2",e))}},300);
M2.load=load;M2.count=()=>{let tri=0,calls=0;root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
