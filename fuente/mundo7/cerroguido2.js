/* ===== MUNDO "Cerro Guido 2.0" (posición 4, Stegouros) =====
   22-dic: Cerro Guido compartía el escenario de Loma Koken (Magallanes 2.0). Ahora tiene el suyo, hecho entero en Blender
   (fuente/mundo7/blender/kit_cerroguido2.py → cerroguido2_kit.glb, embebido en <script id="drMundo7Kit">): quebrada seca de otoño,
   acantilado de areniscas en gradas a la izquierda, estepa dorada a la derecha con la familia de Stegouros, lengas rojas, naranjas y
   amarillas, coirones, calafates, madera petrificada, concreciones, la cola fósil y torres de granito nevadas al fondo.
   Usa la misma casilla que Loma Koken (WIN 4: mismas reglas y premios) y se distingue por la posición: window.drPos===4.
   Mismo sistema que magallanes2.js: el grupo del escenario solo está en la escena mientras corres aquí. */
(()=>{
const M7=window.drM7={want:true,on:false,ready:false,WIN:4,aqui:()=>window.drPos===4};
M7.setWant=()=>{M7.want=true}; /* 19-dic: siempre activo (los mundos clásicos se quitaron) */
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_cerroguido2.py (ground_h). y de Blender = -z local del juego */
function gcx(y){const per=TAU/TL;return 13.2+.9*Math.sin(per*y+1.1)+.4*Math.sin(per*2*y+.4)}
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .03*(1-(ax/PW)**2);
 const bank=ss(PW,PW+1.2,ax)*.25;let und=(.35*Math.sin(y*per*2+x*.27)+.2*Math.sin(y*per*3-x*.19+1))*ss(PW+1,PW+6,ax);
 if(x>0){und*=ss(23,28,x);const d=x-gcx(y);return bank+und+3.3*ss(0,.8,d)+2.6*ss(4.2,5,d)+ss(28,70,x)*(3+1.2*Math.sin(y*per+x*.05+2))}
 return bank+und+ss(20,60,ax)*(2.8+1.4*Math.sin(y*per+ax*.05)+.7*Math.sin(y*per*2-ax*.08))}
let rs=20261222;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},root=null,TI=null,tiles=[],groups=[],obst=new Map(),loading=null,T=null;
/* reparto (al azar en cada vuelta de 192 m): modelo, cantidad, franja x (m desde el centro; xl = lado del acantilado, izquierda de la pantalla),
   escala, sombra; der = parte que cae a la derecha; w = metros libres que necesita respecto de las paredes; lado:-1 = solo a la derecha (estepa); mira = da el costado o la cara a la pista. */
const RULES=[
 {k:"lenga_roja",maxZ:150,n:22,x:[12,38],xl:[20.5,40],s:[.8,1.15],sh:2.6,v:1,der:.62},{k:"lenga_naranja",maxZ:150,n:20,x:[11.5,36],xl:[20.5,38],s:[.8,1.15],sh:2.4,v:1,der:.62},
 {k:"lenga_amarilla",maxZ:150,n:16,x:[12.5,40],xl:[21,42],s:[.75,1.1],sh:2.6,v:1,der:.62},{k:"lenga_seca",maxZ:120,n:7,x:[8.5,22],xl:[8,11.5],s:[.75,1.1],sh:1.6,v:1},
 {k:"coiron",maxZ:110,n:58,x:[6.8,26],xl:[6.6,22],s:[.8,1.35],w:.5},{k:"calafate",maxZ:130,n:22,x:[7,26],xl:[7,21],s:[.8,1.2],sh:1.1,w:.9},
 {k:"roca_lajas",n:9,x:[7.6,30],xl:[8,11],s:[.65,1.2],sh:1.6,w:1.5},{k:"roca_bolas",n:9,x:[7.6,28],xl:[8,11],s:[.7,1.3],sh:1.7,w:1.6},
 {k:"roca_bloque",n:7,x:[8,32],xl:[8.2,11],s:[.6,1.1],sh:1.7,w:1.6},{k:"roca_tronco",n:6,x:[8,20],xl:[8.4,10.6],s:[.8,1.1],sh:1.8,w:1.8,mira:1},
 {k:"roca_cola",n:3,x:[8,12],xl:[8.2,10.2],s:[1.0,1.25],sh:1.7,w:1.8,mira:2},
 {k:"stegouros",n:8,x:[8.2,10.8],minZ:10,s:[1.15,1.4],sh:2.2,lado:-1,mira:1},{k:"stegouros",n:8,x:[7.2,9],minZ:10,s:[.5,.65],sh:2.2,lado:-1,mira:1},
 {k:"roca_bloque",maxZ:205,minZ:110,n:5,x:[14,30],xl:[25,34],s:[2.4,3.4],sh:0,id:"grande"}];
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const S=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.15},o));
 /* CAL = corrección por la luz y el post-proceso del juego (luz cálida + contraste + saturación se comen el azul), como en los otros mundos 2.0 */
 const CAL={pista:[1.02,1.03,1.4],suelo:[1.0,1.0,1.35],grada:[1.06,1.05,1.3],mtn:[1.0,1.0,1.35],vega:[1.0,1.0,1.3],prop:[1.15,1.14,1.4],leaf:[1.06,1.04,1.1],dino:[1.15,1.1,1.35],deco:[1.06,1.06,1.3]},c=k=>new T.Color().setRGB(...CAL[k]);
 M7.CAL=CAL;
 return{prop:S({color:c("prop"),map:tx("roca_t")}),dino:S({color:c("dino")}),deco:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:c("deco")}),leaf:S({side:T.DoubleSide,color:c("leaf"),map:tx("follaje")}),
  pista:new T.MeshLambertMaterial({vertexColors:true,map:tx("pista"),color:c("pista")}),suelo:new T.MeshLambertMaterial({vertexColors:true,map:tx("suelo"),color:c("suelo")}),
  grada:new T.MeshLambertMaterial({vertexColors:true,color:c("grada"),map:tx("roca_t")}),
  coin:new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.3,emissive:0x2a0c50,fog:false,envMapIntensity:1.0}),
  mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn"),map:tx("roca_t")}),far:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn")}),vega:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("vega"),map:tx("suelo")})}}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(40,36,30,.5)");g.addColorStop(.6,"rgba(40,36,30,.22)");g.addColorStop(1,"rgba(40,36,30,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo7Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();M7.K=K;return K})}
const Z0=new Float32Array(16);/* matriz de escala 0: una instancia sin colocar no se ve en ningún lado */
function IM(geo,mat,n,keep){const x=new T.InstancedMesh(geo,mat,n);x.frustumCulled=false;for(let i=0;i<n;i++)x.instanceMatrix.array.set(Z0,i*16);x.count=keep?n:0;x.userData.m6=1;if(keep){x.userData.keep=1;x.renderOrder=3}root.add(x);return x}
function build(){const MT=mats();M7.mats=MT;root=new T.Group;root.name="drM7";root.userData.m6=1;M7.root=root;
 TI=IM(K.pista_lajas,MT.pista,NTILE);TI.receiveShadow=true;
 M7.DN=IM(K.pista_costado,MT.suelo,NTILE);M7.DF=IM(K.pista_costado_far||K.pista_costado,MT.suelo,NTILE);M7.DE=IM(K.pista_deco,MT.deco,NTILE);
 M7.GR=IM(K.gradas,MT.grada,NTILE);M7.GR.receiveShadow=true;
 for(let i=0;i<NTILE;i++)tiles.push({z:ZMIN+12+i*TL}); for(const m of[TI,M7.DN,M7.DF,M7.GR])m.renderOrder=2;/* el suelo se pinta después de los objetos: la GPU no gasta en lo tapado */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;M7.SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);M7.SH.renderOrder=1;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/^lenga_[rna]|calafate/.test(r.k)?MT.leaf:/coiron|lenga_seca/.test(r.k)?MT.deco:r.k==="stegouros"?MT.dino:MT.prop;
  const near=IM(geo,mat,r.n);near.castShadow=(/^roca/.test(r.k)&&!r.id)||r.k==="stegouros";const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,it,rad:Math.max(window.drVista.radio(geo),(r.sh||0)*.9+.6)+(near.castShadow?5:0)})}
 /* quietos al fondo: Cerro Guido (mesa en capas), lomas de estepa y, detrás, las torres de granito nevadas; la llanura dorada al pie */
 const MP=[[-62,206,.95,"cerro_guido"],[92,214,1.0,"loma_1"],[-150,212,1.05,"loma_1"],[170,218,1.0,"cerro_guido"],[-250,220,1.1,"loma_1"],[262,224,1.1,"loma_1"],[14,226,.7,"loma_1"],
  [22,292,1.0,"torres"],[-170,318,1.0,"torres"],[215,322,1.05,"torres"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){if(!K[k])continue;const im=IM(K[k],k==='torres'?MT.far:MT.mtn,byK[k].length,true);byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-3,z);O0.scale.setScalar(s);O0.rotation.set(0,k==="torres"?i*.25:ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 if(K.vega){const v=IM(K.vega,MT.vega,1,true);O0.position.set(0,-2.4,232);O0.scale.set(1,1,3.4);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 M7.gD={near:M7.DE};M7.gG={near:M7.GR};window.drVista.prepara([M7.gD,M7.gG,...groups]);M7.ready=true}
function zlAt(z){const p=tiles[0]?tiles[0].z:0;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return zl}
function spawn(r,o,z){let x=0;for(let t=0;t<12;t++){const side=r.lado||(rnd()<(r.der||.5)?-1:1),rg=side>0&&r.xl?r.xl:r.x;x=side*(rg[0]+(rg[1]-rg[0])*Math.pow(rnd(),1.7));if(side<0)break;
  /* en el acantilado: nada atravesado en una pared (0 y 4,2 m desde el borde) */
  const d=x-gcx(-zlAt(z)),w=r.w||1.2;if(![[0,.8],[4.2,5]].some(p=>d>p[0]-w&&d<p[1]+w*.5))break}
 o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.fl=rnd()<.5?-1:1;o.ry=rnd()*TAU;
 if(r.v){o.fl=1;o.ry=ru(-.5,.5)}                                             /* las lengas se inclinan todas con el mismo viento */
 if(r.mira===1){o.ry=(r.k==="stegouros"?-Math.PI/2:0)+ru(-.7,.7);if(r.k==="stegouros")o.fl=1}
 if(r.mira===2){o.fl=1;o.ry=(x>0?.35:-.35)}}
function groundAt(x,z){const p=tiles[0].z;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const SH=M7.SH,V=window.drVista;let shk=0,tn=0,tf=0,dc=0,dl=0;const gD=M7.gD,gG=M7.gG;let gc=0,gl=0;
 for(const t of V.orden(tiles)){if(!V.tramo(t.z,TL+2))continue;O.position.set(0,0,t.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);if(V.lejos(gG,t.z-TL/2))gG.far.setMatrixAt(gl++,O.matrix);else M7.GR.setMatrixAt(gc++,O.matrix);
  if(t.z<FAR+12){M7.DN.setMatrixAt(tn,O.matrix);if(V.lejos(gD,t.z-TL/2))gD.far.setMatrixAt(dl++,O.matrix);else M7.DE.setMatrixAt(dc++,O.matrix);tn++}else M7.DF.setMatrixAt(tf++,O.matrix)}
 TI.count=tn+tf;M7.DN.count=tn;M7.DF.count=tf;for(const m of[TI,M7.DN,M7.DF])m.instanceMatrix.needsUpdate=true;V.fin(gD,dc,dl);V.fin(gG,gc,gl);
 for(const gr of groups){let c0=0,c1=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205)||z<(gr.r.minZ||-99))continue;const x=o.x;if(!V.ve(x,z,gr.rad*o.s+1.5))continue;
   O.position.set(x,groundAt(o.x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();if(V.lejos(gr,z-gr.rad*o.s))gr.far.setMatrixAt(c1++,O.matrix);else gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.06;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  V.fin(gr,c0,c1)}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true}
/* polvo de arena al correr: nubecitas claras detrás del jugador */
let DU=null,duI=0,duAcc=0,wasAir=false;
function dustTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(190,184,196,.95)");g.addColorStop(.5,"rgba(176,170,184,.55)");g.addColorStop(1,"rgba(170,164,178,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function dustEmit(px,n,up){for(let k=0;k<n;k++){const d=DU[duI++%DU.length];d.life=1;d.vx=(Math.random()-.5)*1.6;d.vy=up*(.5+Math.random()*.6);d.vz=-.4-Math.random()*.8;d.sz=.6+Math.random()*.5;
  d.sp.position.set(px+(Math.random()-.5)*.5,.4,-.7-Math.random()*.4);d.sp.visible=true}}
function dustStep(ds,dt){if(!DU){const tx=dustTex();DU=[];for(let i=0;i<20;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,depthTest:false,opacity:0}));sp.visible=false;sp.renderOrder=4;root.add(sp);DU.push({sp,life:0,vx:0,vy:0,vz:0,sz:1})}}
 const B=window.drBossAPI,g=G();if(!B||!g)return;const px=B.px(),py=B.py(),air=py>.06;
 if(g.state==="play"&&!air){duAcc+=dt*13;while(duAcc>=1){duAcc--;dustEmit(px,1,.9)}}
 if(wasAir&&!air)dustEmit(px,7,1.6);wasAir=air;
 for(const d of DU){if(d.life<=0)continue;d.life-=dt/.95;if(d.life<=0){d.sp.visible=false;continue}const p=d.sp.position;p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt-ds;
  const a=1-d.life;d.sp.scale.setScalar(d.sz*(1+a*2.4));d.sp.material.opacity=.62*Math.min(1,d.life*2.2)}}
/* moneda morada con dinosaurio (la misma de Toqui 2.0 y Hornitos 2.0) (misma colisión, cambia lo que se ve) */
const CO=new WeakMap();
function skinCoins(g,on){const geo=K&&K.moneda_dino?(window.drBoostGeo?window.drBoostGeo(K.moneda_dino):K.moneda_dino):null;if(!geo||!g.pools||!g.pools.coin)return;for(const o of g.pools.coin){const m=o.m;if(!m||!m.isMesh)continue;let s=CO.get(m);
  if(!s){if(!on)continue;s={g:m.geometry,m:m.material};CO.set(m,s)}
  if(on){if(m.geometry!==geo){m.geometry=geo;m.material=M7.mats.coin}}else if(m.geometry!==s.g){m.geometry=s.g;m.material=s.m}}}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM7Step=function(ds){if(!M7.on||!M7.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;try{dustStep(ds,dt)}catch(e){}
 for(const t of tiles){t.z-=ds;if(t.z<ZMIN)t.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}};/* se colocan al dibujar (hook), con la cámara de ese cuadro */
/* qué se esconde del mundo clásico mientras corres en Cerro Guido: suelo, pista, árboles, rocas, cerros, rayos de luz; el cielo y el sol quedan */
function isClassic(o){if(o===root||o.userData.m2||o.userData.m3||o.userData.m4||o.userData.m5||o.userData.m6||o.name==="drM2")return false;
 if(o.isInstancedMesh)return true;
 if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"){const p=o.geometry.parameters||{};if(p.height>=150)return true;if(o.position.y>=5&&Math.abs(o.position.x)>=7&&o.position.y<40)return true}
 if(o.isGroup||o.type==="Object3D"){let mt=false;o.traverse(x=>{if(!mt&&/^mountain/i.test(x.name||""))mt=true});return mt}
 return false}
const CL=new WeakMap();function cls(o){let v=CL.get(o);if(v===undefined){v=isClassic(o);CL.set(o,v)}return v}
/* obstáculos: tronco petrificado, pila de lajas y monolito (mundos_inmodule.js, drObstSkin); misma colisión, solo cambia lo que se ve */
const OB={log:1,boulder:1,stump:1};
function skinObst(on){const g=G();if(!g||!g.pools)return;for(const k in OB)for(const o of g.pools[k]||[]){let s=obst.get(o);
  if(on&&!s){const m=window.drObstSkin&&window.drObstSkin(k,null,"m6");if(!m)continue;s={mesh:m};obst.set(o,s);o.m.add(m)}
  if(s)s.mesh.visible=on}}
function setOn(g,on){M7.on=on;if(on){if(root.parent!==g.sc)g.sc.add(root);place()}else if(root.parent)root.parent.remove(root);skinObst(on);skinCoins(g,on)}
/* Antes de cada dibujo: apaga lo clásico y anota qué apagó; después del dibujo lo deja EXACTAMENTE como estaba.
   (Si se guardara "visible" por varios cuadros y se restaurara al salir, un objeto que el juego apagó entretanto
   —por ejemplo el árbol del Humedal al cambiar de mundo— volvería a aparecer pegado en medio de la pista.) */
const OFF=[];
function enforce(g){const want=M7.want&&g.WIN===M7.WIN&&M7.aqui()&&M7.ready&&!(window.drM2&&window.drM2.on);
 if(want!==M7.on)setOn(g,want);
 if(!M7.on){if(root.parent)root.parent.remove(root);return}
 skinCoins(g,true);
 for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;if(s.mesh.parent!==o.m)o.m.add(s.mesh);/* 24-dic: al volver de otro mundo el juego vacía el obstáculo y quedaba INVISIBLE */s.mesh.visible=true;
  if(s.mesh.userData.drSkin&&!window.drPielLista(s.mesh))continue;/* su modelo aún no carga: se ve la figura original */
  for(const c of o.m.children)if(c!==s.mesh&&c.visible&&!c.userData.m2&&!c.userData.m3&&!c.userData.m4&&!c.userData.m5&&!c.userData.m6){c.visible=false;OFF.push(c)}}
 for(const o of g.sc.children)if(o.visible&&cls(o)){o.visible=false;OFF.push(o)}
 /* bruma más lejana SOLO durante este dibujo (como Aysén 2.0): sin esto los árboles del fondo salen blanquecinos */
 const f=g.sc.fog;if(f&&f.isFog){FG.f=f;FG.n=f.near;FG.r=f.far;f.near=FG.n*1.9;f.far=FG.r*2.1}}
const FG={f:null,n:0,r:0};
function restore(){for(let i=0;i<OFF.length;i++)OFF[i].visible=true;OFF.length=0;if(FG.f){FG.f.near=FG.n;FG.f.far=FG.r;FG.f=null}}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){M7.cam=c;if(M7.want&&g.WIN===M7.WIN&&M7.aqui()&&!M7.ready)load().catch(e=>console.warn("M7",e));if(M7.ready){enforce(g);if(M7.on){window.drVista.prep(c);place()}}}}catch(e){console.warn("M7",e)}try{return r0.call(this,s,c)}finally{if(OFF.length||FG.f)restore()}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M7.want)load().catch(e=>console.warn("M7",e))}},300);
M7.load=load;M7.sync=()=>{const g=G();if(g&&M7.ready){enforce(g);restore()}};M7.count=()=>{let tri=0,calls=0;if(root)root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
