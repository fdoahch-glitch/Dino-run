/* ===== MUNDO "Magallanes 2.0" (Mundo 5, Llanura de Magallanes) =====
   Mundo 5 con TODO el escenario hecho en Blender y con identidad propia (fuente/mundo6/blender/kit_magallanes2.py → magallanes2_kit.glb,
   embebido en <script id="drMundo6Kit">). Base científica: Formación Dorotea (Campaniano–Maastrichtiano, ~72-66 Ma, Magallanes,
   Cerro Guido): ambiente de río y estuario cerca del mar, areniscas y arcillas; allí vivieron Stegouros y Gonkoken.
   Camino de arena de río con ondas y conchitas, estuario ancho a la izquierda con Gonkoken en el agua, Stegouros en la pradera,
   coigües, araucarias, helechos arborescentes, arbustos con frutos rojos, lomas redondas y cordillera azulada al fondo.
   Mismas reglas, obstáculos, jefe y premios del Mundo 5: solo cambia lo que se ve. Obstáculos y monedas 20 % más grandes (DR_OBJ_BOOST).
   Seguridad contra "objetos pegados en pantalla": el grupo del escenario 2.0 SOLO está dentro de la escena mientras
   corres en Magallanes 2.0 (se agrega y se quita de la escena), y toda instancia sin colocar tiene escala 0 y count 0. */
(()=>{
const M6=window.drM6={want:true,on:false,ready:false,WIN:4,aqui:()=>window.drPos!==4};/* Cerro Guido (posición 4) usa la misma casilla, con su propio escenario: mundo7/cerroguido2.js */
M6.setWant=()=>{M6.want=true}; /* 19-dic: siempre activo (los mundos clásicos se quitaron) */
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_magallanes2.py (ground_h). y de Blender = -z local del juego */
function rcx(y){const per=TAU/TL;return 20.5+1.8*Math.sin(per*y+1.1)+.7*Math.sin(per*2*y+.4)}
function rhw(y){return 6.5+1.0*Math.sin(TAU/TL*2*y+2)}
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .03*(1-(ax/PW)**2);
 const bank=ss(PW,PW+1.2,ax)*.2;let und=(.35*Math.sin(y*per*2+x*.27)+.2*Math.sin(y*per*3-x*.19+1))*ss(PW+1,PW+6,ax);
 const d=Math.abs(x-rcx(y))-rhw(y);if(x>0)und*=ss(1,5,d);
 const s0=x>0?40:18,far=ss(s0,s0+40,ax)*(2.4+1.4*Math.sin(y*per+ax*.05+(x>0?2:0))+.7*Math.sin(y*per*2-ax*.08));
 let h=bank+und+far;if(x>0)h-=.7*(1-ss(-.5,2.5,d));return h}
let rs=20261220;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},root=null,TI=null,tiles=[],groups=[],obst=new Map(),loading=null,T=null;
/* reparto (al azar en cada vuelta de 192 m): modelo, cantidad, franja x (m desde el centro; xl = lado del estuario (izquierda de la pantalla)),
   escala, sombra. En el lado del estuario nada cae dentro del agua (m = metros mínimos desde la orilla); lago = va DENTRO del estuario; fix = siempre en esa franja x (Stegouros a la derecha de la pantalla). */
const RULES=[
 {k:"arbol_1",maxZ:140,n:22,x:[9,36],xl:[31,44],s:[.8,1.1],sh:3},{k:"arbol_2",maxZ:140,n:18,x:[9.5,38],xl:[31,44],s:[.75,1.05],sh:3},
 {k:"araucaria",maxZ:150,n:8,x:[13,40],xl:[33,46],s:[.85,1.15],sh:2.6},{k:"pino_1",maxZ:140,n:6,x:[12,36],xl:[32,44],s:[.75,1.0],sh:2.4},
 {k:"helecho_arb",n:22,x:[7.2,22],xl:[7.4,30],s:[.8,1.2],sh:1.4,m:.6},
 {k:"helecho",n:26,x:[6.6,24],xl:[6.8,34],s:[.8,1.3],m:.3},{k:"arbusto",n:26,x:[6.8,26],xl:[7,38],s:[.9,1.4],sh:1.2,m:.5},
 {k:"junco",n:22,x:[6.4,16],xl:[6.4,30],s:[.8,1.3],m:.1},
 {k:"roca_1",n:10,x:[7.2,36],s:[.6,1.3],sh:1.6},{k:"roca_2",n:8,x:[7.2,36],s:[.6,1.2],sh:1.8},{k:"roca_3",n:10,x:[7,30],s:[.6,1.2],sh:1.3},
 {k:"roca_laja",n:6,x:[7,32],s:[.7,1.3],sh:1.6},{k:"roca_amonite",n:5,x:[7.5,30],s:[.7,1.1],sh:1.4},
 {k:"gonkoken",n:1,lago:1,minZ:22,s:[1.0,1.0]},{k:"gonkoken",n:1,lago:1,minZ:22,s:[.7,.75]},
 {k:"stegouros",n:2,x:[-24,-11],minZ:18,s:[1.1,1.3],sh:2.2,fix:1},
 {k:"roca_1",maxZ:205,minZ:120,n:6,x:[12,26],s:[2.2,3.2],sh:0,id:"grande"}];
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const S=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.15},o));
 /* CAL = corrección por la luz y el post-proceso del juego (luz cálida + contraste + saturación se comen el azul).
    Mismos factores de partida que Hornitos 2.0, ajustados mirando capturas del juego. */
 const CAL={pista:[1.04,1.04,1.42],suelo:[1.0,1.0,1.4],mtn:[1.0,1.0,1.35],vega:[1.0,1.0,1.25],agua:[1.0,1.08,1.45],prop:[1.15,1.14,1.4],leaf:[1.02,1.16,1.0],dino:[1.15,1.1,1.35],deco:[1.06,1.06,1.3]},c=k=>new T.Color().setRGB(...CAL[k]);
 M6.CAL=CAL;
 return{prop:S({color:c("prop"),map:tx("roca_t")}),dino:S({color:c("dino")}),deco:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:c("deco")}),leaf:S({side:T.DoubleSide,color:c("leaf"),map:tx("follaje")}),
  pista:new T.MeshLambertMaterial({vertexColors:true,map:tx("pista"),color:c("pista")}),suelo:new T.MeshLambertMaterial({vertexColors:true,map:tx("suelo"),color:c("suelo")}),
  orilla:new T.MeshLambertMaterial({vertexColors:true,color:c("pista")}),
  agua:new T.MeshLambertMaterial({vertexColors:true,color:c("agua"),emissive:0x0a2232}),
  coin:new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.3,emissive:0x2a0c50,fog:false,envMapIntensity:1.0}),
  mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn"),map:tx("roca_t")}),far:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn")}),vega:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("vega"),map:tx("suelo")})}}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(40,36,30,.5)");g.addColorStop(.6,"rgba(40,36,30,.22)");g.addColorStop(1,"rgba(40,36,30,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo6Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();M6.K=K;return K})}
const Z0=new Float32Array(16);/* matriz de escala 0: una instancia sin colocar no se ve en ningún lado */
function IM(geo,mat,n,keep){const x=new T.InstancedMesh(geo,mat,n);x.frustumCulled=false;for(let i=0;i<n;i++)x.instanceMatrix.array.set(Z0,i*16);x.count=keep?n:0;x.userData.m6=1;if(keep){x.userData.keep=1;x.renderOrder=3}root.add(x);return x}
function build(){const MT=mats();M6.mats=MT;root=new T.Group;root.name="drM6";root.userData.m6=1;M6.root=root;
 TI=IM(K.pista_arena,MT.pista,NTILE);TI.receiveShadow=true;
 M6.DN=IM(K.pista_costado,MT.suelo,NTILE);M6.DF=IM(K.pista_costado_far||K.pista_costado,MT.suelo,NTILE);M6.DE=IM(K.pista_deco,MT.deco,NTILE);
 M6.RI=IM(K.estuario,MT.agua,NTILE);M6.OR=IM(K.orilla,MT.orilla,NTILE);
 for(let i=0;i<NTILE;i++)tiles.push({z:ZMIN+12+i*TL}); for(const m of[TI,M6.DN,M6.DF,M6.RI,M6.OR])m.renderOrder=2;/* el suelo se pinta después de los objetos: la GPU no gasta en lo tapado */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;M6.SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);M6.SH.renderOrder=1;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/arbusto|junco|arbol|pino|araucaria|helecho/.test(r.k)?MT.leaf:/gonkoken|stegouros/.test(r.k)?MT.dino:MT.prop;
  const near=IM(geo,mat,r.n);near.castShadow=(/^roca/.test(r.k)&&!r.id)||/gonkoken|stegouros/.test(r.k);const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,it,rad:Math.max(window.drVista.radio(geo),(r.sh||0)*.9+.6)+(near.castShadow?5:0)})}
 /* lomas redondas y Cerro Guido (mesa redondeada), quietos al fondo; la cordillera azulada más atrás y la llanura verde al pie */
 const MP=[[-46,198,1.0,"loma_1"],[60,210,.95,"cerro_guido"],[-130,206,1.1,"loma_2"],[140,212,1.0,"loma_1"],[-236,214,1.0,"cerro_guido"],[250,220,1.1,"loma_2"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=IM(K[k],MT.mtn,byK[k].length,true);byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-3,z);O0.scale.setScalar(s);O0.rotation.set(0,ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 if(K.cordillera){const v=IM(K.cordillera,MT.far,1,true);O0.position.set(0,-4,330);O0.scale.set(1.3,1,1);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 if(K.vega){const v=IM(K.vega,MT.vega,1,true);O0.position.set(0,-2.4,232);O0.scale.set(1,1,3.4);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 M6.ready=true}
function zlAt(z){const p=tiles[0]?tiles[0].z:0;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return zl}
function spawn(r,o,z){let x=0;
 if(r.lago){const y=-zlAt(z);o.x=rcx(y)+ru(-1.2,1.2);o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=ru(-.5,.5);o.fl=1;o.lago=1;return}
 if(r.fix){o.x=ru(r.x[0],r.x[1]);o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=-Math.PI/2+ru(-.6,.6);o.fl=1;o.fix=1;return}
 for(let t=0;t<10;t++){const side=rnd()<.5?-1:1,rg=side>0&&r.xl?r.xl:r.x;x=side*(rg[0]+(rg[1]-rg[0])*Math.pow(rnd(),1.9));
  if(side<0)break;const y=-zlAt(z);if(Math.abs(x-rcx(y))-rhw(y)>(r.m!=null?r.m:1.4))break}
 o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=rnd()*TAU;o.fl=rnd()<.5?-1:1}
function groundAt(x,z){const p=tiles[0].z;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0,SH=M6.SH,V=window.drVista;let shk=0,tn=0,tf=0;
 for(const t of V.orden(tiles)){if(!V.tramo(t.z,TL+2))continue;O.position.set(0,0,t.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);
  if(t.z<FAR+12){M6.DN.setMatrixAt(tn,O.matrix);M6.DE.setMatrixAt(tn,O.matrix);M6.RI.setMatrixAt(tn,O.matrix);M6.OR.setMatrixAt(tn,O.matrix);tn++}else M6.DF.setMatrixAt(tf++,O.matrix)}
 TI.count=tn+tf;M6.DN.count=M6.DE.count=M6.RI.count=M6.OR.count=tn;M6.DF.count=tf;for(const m of[TI,M6.DN,M6.DF,M6.DE,M6.RI,M6.OR])m.instanceMatrix.needsUpdate=true;
 for(const gr of groups){let c0=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205)||z<(gr.r.minZ||-99))continue;const x=o.x+(o.x>0?1:-1)*dlw;if(!V.ve(o.lago||o.fix?o.x:x,z,gr.rad*o.s+1.5))continue;
   O.position.set(o.lago||o.fix?o.x:x,o.lago?-.24:groundAt(o.fix?o.x:x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.06;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  gr.near.count=c0;gr.near.instanceMatrix.needsUpdate=true}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true}
/* polvo de arena al correr: nubecitas claras detrás del jugador */
let DU=null,duI=0,duAcc=0,wasAir=false;
function dustTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(214,202,176,.95)");g.addColorStop(.5,"rgba(204,192,166,.55)");g.addColorStop(1,"rgba(200,188,160,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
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
  if(on){if(m.geometry!==geo){m.geometry=geo;m.material=M6.mats.coin}}else if(m.geometry!==s.g){m.geometry=s.g;m.material=s.m}}}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM6Step=function(ds){if(!M6.on||!M6.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;try{dustStep(ds,dt)}catch(e){}
 for(const t of tiles){t.z-=ds;if(t.z<ZMIN)t.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.lago){const y=-zlAt(o.z);o.x+=(rcx(y)-o.x)*Math.min(1,ds*.05)}if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}};/* se colocan al dibujar (hook), con la cámara de ese cuadro */
/* qué se esconde del mundo 5 clásico mientras corres en Magallanes 2.0: suelo, pista, árboles, rocas, cerros, rayos de luz; el cielo y el sol quedan */
function isClassic(o){if(o===root||o.userData.m2||o.userData.m3||o.userData.m4||o.userData.m5||o.userData.m6||o.name==="drM2")return false;
 if(o.isInstancedMesh)return true;
 if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"){const p=o.geometry.parameters||{};if(p.height>=150)return true;if(o.position.y>=5&&Math.abs(o.position.x)>=7&&o.position.y<40)return true}
 if(o.isGroup||o.type==="Object3D"){let mt=false;o.traverse(x=>{if(!mt&&/^mountain/i.test(x.name||""))mt=true});return mt}
 return false}
const CL=new WeakMap();function cls(o){let v=CL.get(o);if(v===undefined){v=isClassic(o);CL.set(o,v)}return v}
/* obstáculos de Blender: tronco de coigüe con hongos, canto de arenisca con amonite y tocón con helecho (misma colisión: solo cambia lo que se ve) */
const OB={log:"obst_tronco",boulder:"obst_roca",stump:"obst_tocon"},OBS={log:{x:3.5,y:1.0},boulder:{x:2.3,y:1.75},stump:{x:2.1,y:1.9}};
function skinObst(on){const g=G();if(!g||!g.pools)return;for(const k in OB){for(const o of g.pools[k]||[]){let s=obst.get(o);
  if(on&&!s&&K&&K[OB[k]]){const g2=K[OB[k]],b2=g2.boundingBox,s2=b2.getSize(new T.Vector3()),c2=b2.getCenter(new T.Vector3()),Z=OBS[k];
    let kx,ky,kz;if(k==="log"){kx=Z.x/s2.x;ky=kz=Z.y/s2.y}else{kx=kz=Z.x/Math.max(s2.x,s2.z);ky=Z.y/s2.y}
    const mesh=new T.Mesh(g2,M6.mats.prop);mesh.castShadow=true;mesh.userData.m6=1;{const B=window.DR_OBJ_BOOST||1;kx*=B;ky*=B;kz*=B}mesh.scale.set(kx,ky,kz);mesh.position.set(-c2.x*kx,-b2.min.y*ky,-c2.z*kz);
    const ext=window.drObstSkin&&window.drObstSkin(k,Z,"m6");const mm=ext||mesh;s={mesh:mm};obst.set(o,s);o.m.add(mm)}
  if(s)s.mesh.visible=on}}}
function setOn(g,on){M6.on=on;if(on){if(root.parent!==g.sc)g.sc.add(root);place()}else if(root.parent)root.parent.remove(root);skinObst(on);skinCoins(g,on)}
/* Antes de cada dibujo: apaga lo clásico y anota qué apagó; después del dibujo lo deja EXACTAMENTE como estaba.
   (Si se guardara "visible" por varios cuadros y se restaurara al salir, un objeto que el juego apagó entretanto
   —por ejemplo el árbol del Humedal al cambiar de mundo— volvería a aparecer pegado en medio de la pista.) */
const OFF=[];
function enforce(g){const want=M6.want&&g.WIN===M6.WIN&&M6.aqui()&&M6.ready&&!(window.drM2&&window.drM2.on);
 if(want!==M6.on)setOn(g,want);
 if(!M6.on){if(root.parent)root.parent.remove(root);return}
 skinCoins(g,true);
 for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;s.mesh.visible=true;
  for(const c of o.m.children)if(c!==s.mesh&&c.visible&&!c.userData.m2&&!c.userData.m3&&!c.userData.m4&&!c.userData.m5&&!c.userData.m6){c.visible=false;OFF.push(c)}}
 for(const o of g.sc.children)if(o.visible&&cls(o)){o.visible=false;OFF.push(o)}
 /* bruma más lejana SOLO durante este dibujo (como Aysén 2.0): sin esto los árboles del fondo salen blanquecinos */
 const f=g.sc.fog;if(f&&f.isFog){FG.f=f;FG.n=f.near;FG.r=f.far;f.near=FG.n*1.9;f.far=FG.r*2.1}}
const FG={f:null,n:0,r:0};
function restore(){for(let i=0;i<OFF.length;i++)OFF[i].visible=true;OFF.length=0;if(FG.f){FG.f.near=FG.n;FG.f.far=FG.r;FG.f=null}}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){M6.cam=c;if(M6.want&&g.WIN===M6.WIN&&M6.aqui()&&!M6.ready)load().catch(e=>console.warn("M6",e));if(M6.ready){enforce(g);if(M6.on){window.drVista.prep(c);place()}}}}catch(e){console.warn("M6",e)}try{return r0.call(this,s,c)}finally{if(OFF.length||FG.f)restore()}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M6.want)load().catch(e=>console.warn("M6",e))}},300);
M6.load=load;M6.sync=()=>{const g=G();if(g&&M6.ready){enforce(g);restore()}};M6.count=()=>{let tri=0,calls=0;if(root)root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
