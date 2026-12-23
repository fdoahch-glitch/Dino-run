/* ===== MUNDO "Hornitos 2.0" (Mundo 4, Humedal de Hornitos) =====
   Mundo 4 con TODO el escenario hecho en Blender y con identidad propia (fuente/mundo5/blender/kit_hornitos2.py → hornitos2_kit.glb,
   embebido en <script id="drMundo5Kit">). Base científica: Formación Hornitos (Campaniano, ~75 Ma, Región de Atacama): calizas,
   margas, caliche y tobas; allí vivió Arackar licanantay (titanosaurio). Camino de caliche, paredes en capas crema/blanco/ocre,
   laguna baja a la izquierda con Arackar, juncos y un volcán lejano con ceniza (sin lava).
   Mismas reglas, obstáculos, jefe y premios del Mundo 4: solo cambia lo que se ve.
   Seguridad contra "objetos pegados en pantalla": el grupo del escenario 2.0 SOLO está dentro de la escena mientras
   corres en Hornitos 2.0 (se agrega y se quita de la escena), y toda instancia sin colocar tiene escala 0 y count 0. */
(()=>{
const M5=window.drM5={want:true,on:false,ready:false,WIN:3};
M5.setWant=()=>{M5.want=true}; /* 19-dic: siempre activo (los mundos clásicos se quitaron) */
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_hornitos2.py (ground_h). y de Blender = -z local del juego */
function rcx(y){const per=TAU/TL;return 19+1.6*Math.sin(per*y+.6)+.8*Math.sin(per*2*y+2)}
function rhw(y){return 5+.9*Math.sin(TAU/TL*3*y+1)}
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .03*(1-(ax/PW)**2);
 const bank=ss(PW,PW+1.2,ax)*.18;let und=(.3*Math.sin(y*per*2+x*.3)+.18*Math.sin(y*per*3-x*.17+1))*ss(PW+1,PW+6,ax);
 const d=Math.abs(x-rcx(y))-rhw(y);if(x>0)und*=ss(1,5,d);
 const s0=x>0?38:20,far=ss(s0,s0+42,ax)*.3*(2.0+1.2*Math.sin(y*per+ax*.05+(x>0?2:0))+.6*Math.sin(y*per*2-ax*.09));
 let h=bank+und+far;if(x>0)h-=.6*(1-ss(-.5,2.5,d));return h}
let rs=20261219;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},root=null,TI=null,tiles=[],groups=[],obst=new Map(),loading=null,T=null;
/* reparto (al azar en cada vuelta de 192 m): modelo, cantidad, franja x (m desde el centro; xl = lado de la laguna (izquierda de la pantalla)),
   escala, sombra. En el lado de la laguna nada cae dentro del agua (m = metros mínimos desde la orilla); lago = va DENTRO de la laguna. */
const RULES=[
 {k:"arbol_1",maxZ:85,n:16,x:[9,36],xl:[30,44],s:[.75,1.05],sh:3},{k:"arbol_2",maxZ:85,n:14,x:[9.5,38],xl:[30,44],s:[.65,.95],sh:3},
 {k:"arbusto",n:30,x:[6.6,26],xl:[7,40],s:[.9,1.6],sh:1.2},
 {k:"junco",n:34,x:[6.4,16],xl:[6.4,30],s:[.8,1.3],m:.1},{k:"junco",maxZ:120,n:12,x:[6.6,12],xl:[6.6,12],s:[.6,.9]},
 {k:"roca_1",n:12,x:[7.2,36],s:[.6,1.4],sh:1.6},{k:"roca_2",n:10,x:[7.2,36],s:[.6,1.3],sh:1.8},{k:"roca_3",n:8,x:[7.5,36],s:[.6,1.2],sh:1.3},
 {k:"roca_laja",n:8,x:[7,32],s:[.7,1.3],sh:1.6},{k:"roca_toba",n:8,x:[8,34],s:[.6,1.3],sh:1.4},
 {k:"arackar",n:1,lago:1,minZ:25,s:[1.0,1.0]},{k:"arackar",n:1,lago:1,minZ:25,s:[.55,.6]}];
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const S=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.15},o));
 /* CAL = corrección por la luz y el post-proceso del juego (luz cálida + contraste + saturación se comen el azul).
    Se calibra midiendo píxeles contra el Mundo 3 clásico y contra la lámina de concepto aprobada. */
 const CAL={pista:[1.1,1.06,1.38],suelo:[1.0,1.0,1.5],mtn:[1.0,.98,1.35],vega:[1.02,1.06,1.35],agua:[1.0,1.1,1.5],prop:[1.2,1.16,1.5],leaf:[1.04,1.2,.95],dino:[1.15,1.1,1.4],deco:[1.08,1.06,1.3]},c=k=>new T.Color().setRGB(...CAL[k]);
 M5.CAL=CAL;
 return{prop:S({color:c("prop"),map:tx("roca_t")}),dino:S({color:c("dino")}),deco:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:c("deco")}),leaf:S({side:T.DoubleSide,color:c("leaf"),map:tx("follaje")}),
  pista:new T.MeshLambertMaterial({vertexColors:true,map:tx("pista"),color:c("pista")}),suelo:new T.MeshLambertMaterial({vertexColors:true,map:tx("suelo"),color:c("suelo")}),
  orilla:new T.MeshLambertMaterial({vertexColors:true,color:c("pista")}),
  agua:new T.MeshLambertMaterial({vertexColors:true,color:c("agua"),emissive:0x0c2a2a}),
  coin:new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.3,emissive:0x2a0c50,fog:false,envMapIntensity:1.0}),
  mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn"),map:tx("roca_t")}),vega:new T.MeshLambertMaterial({vertexColors:true,color:c("vega")})}}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(40,36,30,.5)");g.addColorStop(.6,"rgba(40,36,30,.22)");g.addColorStop(1,"rgba(40,36,30,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo5Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();return K})}
const Z0=new Float32Array(16);/* matriz de escala 0: una instancia sin colocar no se ve en ningún lado */
function IM(geo,mat,n,keep){const x=new T.InstancedMesh(geo,mat,n);x.frustumCulled=false;for(let i=0;i<n;i++)x.instanceMatrix.array.set(Z0,i*16);x.count=keep?n:0;x.userData.m5=1;if(keep){x.userData.keep=1;x.renderOrder=3}root.add(x);return x}
/* Humo del volcán: columna de partículas suaves y translúcidas que suben, se ensanchan y se desvanecen (se anima en el shader: 1 llamada) */
let SM=null;
function smoke(){const N=26,pos=new Float32Array(N*3),seed=new Float32Array(N);for(let i=0;i<N;i++)seed[i]=(i+rnd()*.6)/N;
 const geo=new T.BufferGeometry;geo.setAttribute("position",new T.BufferAttribute(pos,3));geo.setAttribute("aSeed",new T.BufferAttribute(seed,1));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uTime:{value:0},uScale:{value:600},uO:{value:new T.Vector3(20,20,285)}},
  vertexShader:"attribute float aSeed;uniform float uTime,uScale;uniform vec3 uO;varying float vA;varying float vT;void main(){float a=fract(uTime*.045+aSeed);vec3 p=uO+vec3(a*6.+sin(a*5.+aSeed*40.)*(2.+a*5.),a*70.,sin(aSeed*60.)*3.);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float sz=10.+a*46.;gl_PointSize=clamp(sz*uScale/max(1.,-mv.z),1.,160.);vA=smoothstep(0.,.1,a)*pow(1.-a,1.2)*1.25;vT=a;}",
  fragmentShader:"varying float vA;varying float vT;void main(){float d=length(gl_PointCoord-.5)*2.;float al=smoothstep(1.,.15,d)*vA;if(al<.01)discard;gl_FragColor=vec4(mix(vec3(.30,.36,.46),vec3(.66,.76,.92),vT),al);}"});
 SM=new T.Points(geo,mat);SM.frustumCulled=false;SM.renderOrder=3;SM.userData.m5=1;root.add(SM)}
function build(){const MT=mats();M5.mats=MT;root=new T.Group;root.name="drM5";root.userData.m5=1;M5.root=root;
 TI=IM(K.pista_caliche,MT.pista,NTILE);TI.receiveShadow=true;
 M5.DN=IM(K.pista_costado,MT.suelo,NTILE);M5.DF=IM(K.pista_costado_far||K.pista_costado,MT.suelo,NTILE);M5.DE=IM(K.pista_deco,MT.deco,NTILE);
 M5.RI=IM(K.laguna,MT.agua,NTILE);M5.OR=IM(K.orilla,MT.orilla,NTILE);
 for(let i=0;i<NTILE;i++)tiles.push({z:ZMIN+12+i*TL}); for(const m of[TI,M5.DN,M5.DF,M5.RI,M5.OR])m.renderOrder=2;/* el suelo se pinta después de los objetos: la GPU no gasta en lo tapado */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;M5.SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);M5.SH.renderOrder=1;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/arbusto|junco|arbol|pino/.test(r.k)?MT.leaf:r.k==="arackar"?MT.dino:MT.prop;
  const near=IM(geo,mat,r.n);near.castShadow=(/^roca/.test(r.k)&&!r.id)||r.k==="arackar";const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,it,rad:Math.max(window.drVista.radio(geo),(r.sh||0)*.9+.6)+(near.castShadow?5:0)})}
 /* paredes en capas (caliza, marga, toba) y volcán lejano con su pluma de ceniza, quietos al fondo, y la llanura verde al pie */
 const MP=[[-48,200,1.0,"pared_1"],[62,214,.9,"pared_2"],[-132,206,1.1,"pared_3"],[142,210,1.1,"pared_1"],[-240,214,1.0,"pared_2"],[250,220,1.1,"pared_3"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=IM(K[k],MT.mtn,byK[k].length,true);byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-3,z);O0.scale.setScalar(s);O0.rotation.set(0,ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 if(K.volcan){const v=IM(K.volcan,MT.mtn,1,true);O0.position.set(20,-4,285);O0.scale.setScalar(.9);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 if(K.vega){const v=IM(K.vega,MT.vega,1,true);O0.position.set(0,0,290);O0.scale.set(1,1,1);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 M5.ready=true}
function zlAt(z){const p=tiles[0]?tiles[0].z:0;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return zl}
function spawn(r,o,z){let x=0;
 if(r.lago){const y=-zlAt(z);o.x=rcx(y)+ru(-1.2,1.2);o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=ru(-.5,.5);o.fl=1;o.lago=1;return}
 for(let t=0;t<10;t++){const side=rnd()<.5?-1:1,rg=side>0&&r.xl?r.xl:r.x;x=side*(rg[0]+(rg[1]-rg[0])*Math.pow(rnd(),1.9));
  if(side<0)break;const y=-zlAt(z);if(Math.abs(x-rcx(y))-rhw(y)>(r.m!=null?r.m:1.4))break}
 o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=rnd()*TAU;o.fl=rnd()<.5?-1:1}
function groundAt(x,z){const p=tiles[0].z;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0,SH=M5.SH,V=window.drVista;let shk=0,tn=0,tf=0;
 for(const t of V.orden(tiles)){if(!V.tramo(t.z,TL+2))continue;O.position.set(0,0,t.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);
  if(t.z<FAR+12){M5.DN.setMatrixAt(tn,O.matrix);M5.DE.setMatrixAt(tn,O.matrix);M5.RI.setMatrixAt(tn,O.matrix);M5.OR.setMatrixAt(tn,O.matrix);tn++}else M5.DF.setMatrixAt(tf++,O.matrix)}
 TI.count=tn+tf;M5.DN.count=M5.DE.count=M5.RI.count=M5.OR.count=tn;M5.DF.count=tf;for(const m of[TI,M5.DN,M5.DF,M5.DE,M5.RI,M5.OR])m.instanceMatrix.needsUpdate=true;
 for(const gr of groups){let c0=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||110)||z<(gr.r.minZ||-99))continue;const x=o.x+(o.x>0?1:-1)*dlw;if(!V.ve(o.lago?o.x:x,z,gr.rad*o.s+1.5))continue;
   O.position.set(o.lago?o.x:x,o.lago?-.22:groundAt(x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.06;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  gr.near.count=c0;gr.near.instanceMatrix.needsUpdate=true}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true}
/* polvo del caliche al correr: nubecitas claras detrás del jugador */
let DU=null,duI=0,duAcc=0,wasAir=false;
function dustTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(226,216,196,.95)");g.addColorStop(.5,"rgba(216,206,184,.55)");g.addColorStop(1,"rgba(210,200,178,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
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
  if(on){if(m.geometry!==geo){m.geometry=geo;m.material=M5.mats.coin}}else if(m.geometry!==s.g){m.geometry=s.g;m.material=s.m}}}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM5Step=function(ds){if(!M5.on||!M5.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;
 for(const t of tiles){t.z-=ds;if(t.z<ZMIN)t.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.lago){const y=-zlAt(o.z);o.x+=(rcx(y)-o.x)*Math.min(1,ds*.05)}if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}};/* se colocan al dibujar (hook), con la cámara de ese cuadro */
/* qué se esconde del mundo 4 clásico mientras corres en Hornitos 2.0: suelo, pista, árboles, rocas, cerros, rayos de luz; el cielo y el sol quedan */
function isClassic(o){if(o===root||o.userData.m2||o.userData.m3||o.userData.m4||o.userData.m5||o.name==="drM2")return false;
 if(o.isInstancedMesh)return true;
 if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"){const p=o.geometry.parameters||{};if(p.height>=150)return true;if(o.position.y>=5&&Math.abs(o.position.x)>=7&&o.position.y<40)return true}
 if(o.isGroup||o.type==="Object3D"){let mt=false;o.traverse(x=>{if(!mt&&/^mountain/i.test(x.name||""))mt=true});return mt}
 return false}
const CL=new WeakMap();function cls(o){let v=CL.get(o);if(v===undefined){v=isClassic(o);CL.set(o,v)}return v}
/* obstáculos de Blender: tronco caído, bloque de caliza con amonite y montículo con juncos (misma colisión: solo cambia lo que se ve) */
const OB={log:"obst_tronco",boulder:"obst_roca",stump:"obst_tocon"},OBS={log:{x:3.5,y:1.0},boulder:{x:2.3,y:1.75},stump:{x:2.1,y:1.9}};
function skinObst(on){const g=G();if(!g||!g.pools)return;for(const k in OB){for(const o of g.pools[k]||[]){let s=obst.get(o);
  if(on&&!s&&K&&K[OB[k]]){const g2=K[OB[k]],b2=g2.boundingBox,s2=b2.getSize(new T.Vector3()),c2=b2.getCenter(new T.Vector3()),Z=OBS[k];
    let kx,ky,kz;if(k==="log"){kx=Z.x/s2.x;ky=kz=Z.y/s2.y}else{kx=kz=Z.x/Math.max(s2.x,s2.z);ky=Z.y/s2.y}
    const mesh=new T.Mesh(g2,M5.mats.prop);mesh.castShadow=true;mesh.userData.m5=1;{const B=window.DR_OBJ_BOOST||1;kx*=B;ky*=B;kz*=B}mesh.scale.set(kx,ky,kz);mesh.position.set(-c2.x*kx,-b2.min.y*ky,-c2.z*kz);
    const ext=window.drObstSkin&&window.drObstSkin(k,Z,"m5");const mm=ext||mesh;s={mesh:mm};obst.set(o,s);o.m.add(mm)}
  if(s)s.mesh.visible=on}}}
function setOn(g,on){M5.on=on;if(on){if(root.parent!==g.sc)g.sc.add(root);place()}else if(root.parent)root.parent.remove(root);skinObst(on);skinCoins(g,on)}
/* Antes de cada dibujo: apaga lo clásico y anota qué apagó; después del dibujo lo deja EXACTAMENTE como estaba.
   (Si se guardara "visible" por varios cuadros y se restaurara al salir, un objeto que el juego apagó entretanto
   —por ejemplo el árbol del Humedal al cambiar de mundo— volvería a aparecer pegado en medio de la pista.) */
const OFF=[];
function enforce(g){const want=M5.want&&g.WIN===M5.WIN&&M5.ready&&!(window.drM2&&window.drM2.on);
 if(want!==M5.on)setOn(g,want);
 if(!M5.on){if(root.parent)root.parent.remove(root);return}
 skinCoins(g,true);
 for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;s.mesh.visible=true;
  for(const c of o.m.children)if(c!==s.mesh&&c.visible&&!c.userData.m2&&!c.userData.m3&&!c.userData.m4&&!c.userData.m5){c.visible=false;OFF.push(c)}}
 for(const o of g.sc.children)if(o.visible&&(cls(o)||isPolvo(o))){o.visible=false;OFF.push(o)}}
/* polvo blanco del juego detrás del jugador (nube de 90 puntos con textura): en Hornitos 2.0 manchaba el caliche claro */
function isPolvo(o){return o.isPoints&&!o.userData.m5&&o.material&&o.material.map&&o.material.type==="PointsMaterial"&&o.geometry.attributes.position&&o.geometry.attributes.position.count===90}
function restore(){for(let i=0;i<OFF.length;i++)OFF[i].visible=true;OFF.length=0}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
/* bruma más lejana solo mientras se dibuja Hornitos 2.0 (como Aysén 2.0): el fondo no se lava a blanco; se devuelve igual después */
let FG=null,FN=0,FF=0;
/* 23-dic: paleta acercada al basalto con lava de los obstáculos (el suelo y las plantas, en paleta.py). El cielo y la bruma se entibian
   un poco: multiplicadores r,g,b sobre el color del momento, así también sirven de noche y con tormenta. Se devuelven igual después. */
const CIELO=[1.22,.95,.90],BRUMA=[1.5,.88,.78];let BG=null,B0=null,F0=null;
const tibio=(c,m)=>c.setRGB(Math.min(1,c.r*m[0]),c.g*m[1],c.b*m[2],T.ColorManagement.workingColorSpace);
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){M5.cam=c;if(SM&&M5.on&&c&&c.fov){const sz=R.getDrawingBufferSize?R.getDrawingBufferSize(new T.Vector2()):null;if(sz){SM.material.uniforms.uScale.value=sz.y/(2*Math.tan(c.fov*Math.PI/360));SM.material.uniforms.uTime.value=performance.now()/1000}}if(M5.want&&g.WIN===M5.WIN&&!M5.ready)load().catch(e=>console.warn("M5",e));if(M5.ready){enforce(g);if(M5.on){window.drVista.prep(c);place()}};if(M5.on&&g.sc.fog){FG=g.sc.fog;FN=FG.near;FF=FG.far;FG.near=FN*2.4;FG.far=FF*2.6;if(!B0){B0=new T.Color;F0=new T.Color}F0.copy(FG.color);tibio(FG.color,BRUMA);if(s.background&&s.background.isColor){BG=s.background;B0.copy(BG);tibio(BG,CIELO)}}}}catch(e){console.warn("M5",e)}try{return r0.call(this,s,c)}finally{if(OFF.length)restore();if(FG){FG.near=FN;FG.far=FF;FG.color.copy(F0);FG=null}if(BG){BG.copy(B0);BG=null}}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M5.want)load().catch(e=>console.warn("M5",e))}},300);
M5.load=load;M5.sync=()=>{const g=G();if(g&&M5.ready){enforce(g);restore()}};M5.count=()=>{let tri=0,calls=0;if(root)root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
