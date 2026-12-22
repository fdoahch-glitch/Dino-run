/* ===== MUNDO "Toqui 2.0" (Mundo 3, Valle del Toqui) =====
   Mundo 3 con TODO el escenario hecho en Blender y con identidad propia (fuente/mundo4/blender/kit_toqui2.py → toqui2_kit.glb,
   embebido en <script id="drMundo4Kit">). Base científica: Formación Toqui (Tithoniano, ~148 Ma): areniscas y capas de ceniza,
   ríos y deltas, un arco volcánico lejano (ceniza, no lava), pinos, araucarias, cicadáceas, helechos y colas de caballo.
   Mismas reglas, obstáculos, jefe y premios del Mundo 3: solo cambia lo que se ve.
   El código carga los modelos y decide al azar qué aparece y dónde (InstancedMesh: 1 llamada de dibujo por modelo).
   Seguridad contra "objetos pegados en pantalla": el grupo del escenario 2.0 SOLO está dentro de la escena mientras
   corres en Toqui 2.0 (se agrega y se quita de la escena), y toda instancia sin colocar tiene escala 0 y count 0. */
(()=>{
const M4=window.drM4={want:true,on:false,ready:false,WIN:2};
M4.setWant=()=>{M4.want=true}; /* 19-dic: siempre activo (los mundos clásicos se quitaron) */
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_toqui2.py (ground_h). y de Blender = -z local del juego */
function rcx(y){const per=TAU/TL;return 15+2.4*Math.sin(per*y+.6)+1.1*Math.sin(per*2*y+2)}
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .03*(1-(ax/PW)**2);
 const bank=ss(PW,PW+1.2,ax)*.18;let und=(.3*Math.sin(y*per*2+x*.3)+.18*Math.sin(y*per*3-x*.17+1))*ss(PW+1,PW+6,ax);
 if(x>0)und*=ss(2.5,6,Math.abs(x-rcx(y)));
 const s0=x>0?34:20,far=ss(s0,s0+42,ax)*(2.0+1.2*Math.sin(y*per+ax*.05+(x>0?2:0))+.6*Math.sin(y*per*2-ax*.09));
 let h=bank+und+far;if(x>0)h-=.5*(1-ss(1.4,4.4,Math.abs(x-rcx(y))));return h}
let rs=20261219;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},root=null,TI=null,tiles=[],groups=[],obst=new Map(),loading=null,T=null;
/* reparto (al azar en cada vuelta de 192 m): modelo, cantidad, franja x (m desde el centro; xl = lado del río (izquierda de la pantalla)),
   escala, sombra. En el lado del río nada cae dentro del agua (ver spawn). */
const RULES=[
 {k:"pino_1",n:26,x:[8.4,38],xl:[23,40],s:[1.1,1.6],sh:2.2},{k:"pino_2",n:20,x:[8.2,34],xl:[23,38],s:[1.1,1.6],sh:1.8},
 {k:"araucaria",n:14,x:[9,36],xl:[24,42],s:[.8,1.2],sh:2.6},
 {k:"cicada",n:22,x:[6.8,20],xl:[6.8,9.5],s:[1.2,1.8],sh:1.2},{k:"helecho_arb",n:16,x:[7,24],xl:[23,34],s:[1.3,1.9],sh:1.2},
 {k:"arbusto",n:30,x:[6.6,26],xl:[24,40],s:[.9,1.6],sh:1.2},{k:"equiseto",maxZ:110,n:30,x:[6.4,22],xl:[6.4,26],s:[1,1.7]},
 {k:"roca_1",n:12,x:[7.2,36],s:[.6,1.5],sh:1.5},{k:"roca_2",n:10,x:[7.2,36],s:[.6,1.3],sh:1.7},{k:"roca_3",n:8,x:[7.5,36],s:[.6,1.3],sh:1.3},
 {k:"roca_laja",n:8,x:[7,32],s:[.7,1.3],sh:1.6},
 {k:"basalto_1",n:10,x:[8,34],s:[1,1.8],sh:1.3},{k:"basalto_2",n:12,x:[7.5,30],s:[1,1.8],sh:1},
 {k:"hueso_chico",maxZ:80,n:6,x:[6.4,14],s:[.9,1.6]},
 {k:"roca_1",maxZ:205,minZ:120,n:6,x:[12,26],s:[2.2,3.2],sh:0,id:"grande"},{k:"basalto_1",maxZ:205,minZ:110,n:6,x:[14,40],s:[2.5,4],sh:0,id:"grande"}];
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const S=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.15},o));
 /* CAL = corrección por la luz y el post-proceso del juego (luz cálida + contraste + saturación se comen el azul).
    Se calibra midiendo píxeles contra el Mundo 3 clásico y contra la lámina de concepto aprobada. */
 const CAL={pista:[1.12,1.08,1.7],suelo:[1.0,1.0,1.5],mtn:[1.0,.98,1.35],vega:[1.02,1.06,1.35],agua:[1.0,1.1,1.5],prop:[1.2,1.16,1.5],leaf:[1.04,1.2,.95]},c=k=>new T.Color().setRGB(...CAL[k]);
 M4.CAL=CAL;
 return{prop:S({color:c("prop"),map:tx("roca_t")}),leaf:S({side:T.DoubleSide,color:c("leaf"),map:tx("follaje")}),
  pista:new T.MeshLambertMaterial({vertexColors:true,map:tx("pista"),color:c("pista")}),suelo:new T.MeshLambertMaterial({vertexColors:true,map:tx("suelo"),color:c("suelo")}),
  orilla:new T.MeshLambertMaterial({vertexColors:true,color:c("pista")}),
  agua:new T.MeshLambertMaterial({vertexColors:true,color:c("agua"),emissive:0x0c2a2a}),
  coin:new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.3,emissive:0x2a0c50,fog:false,envMapIntensity:1.0}),
  mtn:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("mtn"),map:tx("roca_t")}),vega:new T.MeshLambertMaterial({vertexColors:true,fog:false,color:c("vega"),map:tx("suelo")})}}
function shadowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,"rgba(40,36,30,.5)");g.addColorStop(.6,"rgba(40,36,30,.22)");g.addColorStop(1,"rgba(40,36,30,0)");x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function load(){if(loading)return loading;const g=G();if(!g)return Promise.reject("sin juego");T=g.T;
 loading=new Promise((res,rej)=>{const el=document.getElementById("drMundo4Kit");if(!el||!window.GLTFLoaderLocal)return rej("sin kit");
  const bin=Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0)).buffer;new window.GLTFLoaderLocal().parse(bin,"",gl=>{K={};gl.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();K[o.name]=o.geometry;if(o.material&&o.material.map)KM[o.material.name]=o.material}});res(K)},rej)});
 return loading.then(()=>{build();M4.K=K;return K})}
const Z0=new Float32Array(16);/* matriz de escala 0: una instancia sin colocar no se ve en ningún lado */
function IM(geo,mat,n,keep){const x=new T.InstancedMesh(geo,mat,n);x.frustumCulled=false;for(let i=0;i<n;i++)x.instanceMatrix.array.set(Z0,i*16);x.count=keep?n:0;x.userData.m4=1;if(keep){x.userData.keep=1;x.renderOrder=3}root.add(x);return x}
/* Humo del volcán: columna de partículas suaves y translúcidas que suben, se ensanchan y se desvanecen (se anima en el shader: 1 llamada) */
let SM=null;
function smoke(){const N=26,pos=new Float32Array(N*3),seed=new Float32Array(N);for(let i=0;i<N;i++)seed[i]=(i+rnd()*.6)/N;
 const geo=new T.BufferGeometry;geo.setAttribute("position",new T.BufferAttribute(pos,3));geo.setAttribute("aSeed",new T.BufferAttribute(seed,1));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uTime:{value:0},uScale:{value:600},uO:{value:new T.Vector3(75,29,262)}},
  vertexShader:"attribute float aSeed;uniform float uTime,uScale;uniform vec3 uO;varying float vA;varying float vT;void main(){float a=fract(uTime*.045+aSeed);vec3 p=uO+vec3(a*14.+sin(a*5.+aSeed*40.)*(2.+a*5.),a*70.,sin(aSeed*60.)*3.);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float sz=10.+a*46.;gl_PointSize=clamp(sz*uScale/max(1.,-mv.z),1.,160.);vA=smoothstep(0.,.1,a)*pow(1.-a,1.2)*1.25;vT=a;}",
  fragmentShader:"varying float vA;varying float vT;void main(){float d=length(gl_PointCoord-.5)*2.;float al=smoothstep(1.,.15,d)*vA;if(al<.01)discard;gl_FragColor=vec4(mix(vec3(.30,.36,.46),vec3(.66,.76,.92),vT),al);}"});
 SM=new T.Points(geo,mat);SM.frustumCulled=false;SM.renderOrder=3;SM.userData.m4=1;root.add(SM)}
function build(){const MT=mats();M4.mats=MT;root=new T.Group;root.name="drM4";root.userData.m4=1;
 TI=IM(K.pista_piedra,MT.pista,NTILE);TI.receiveShadow=true;
 M4.DN=IM(K.pista_costado,MT.suelo,NTILE);M4.DF=IM(K.pista_costado_far||K.pista_costado,MT.suelo,NTILE);M4.DE=IM(K.pista_deco,MT.leaf,NTILE);
 M4.RI=IM(K.rio,MT.agua,NTILE);M4.OR=IM(K.orilla,MT.orilla,NTILE);
 for(let i=0;i<NTILE;i++)tiles.push({z:ZMIN+12+i*TL}); for(const m of[TI,M4.DN,M4.DF,M4.RI,M4.OR])m.renderOrder=2;/* el suelo se pinta después de los objetos: la GPU no gasta en lo tapado */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;M4.SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);M4.SH.renderOrder=1;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/arbusto|equiseto|cicada|helecho|pino|araucaria/.test(r.k)?MT.leaf:MT.prop;
  const near=IM(geo,mat,r.n);near.castShadow=/^(roca|basalto)/.test(r.k)&&!r.id;const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,it,rad:Math.max(window.drVista.radio(geo),(r.sh||0)*.9+.6)+(near.castShadow?5:0)})}
 /* mesetas de estratos y volcán lejano con su pluma de ceniza, quietos al fondo, y la llanura verde al pie */
 const MP=[[-150,190,1.2,"meseta_1"],[-88,208,1.1,"meseta_3"],[236,176,.95,"meseta_2"],[262,206,1.15,"meseta_1"],[-232,188,1.0,"meseta_2"],[330,204,1.1,"meseta_3"]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=IM(K[k],MT.mtn,byK[k].length,true);byK[k].forEach(([x,z,s],i)=>{O0.position.set(x,-3,z);O0.scale.setScalar(s);O0.rotation.set(0,ru(-.3,.3),0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 if(K.volcan){const v=IM(K.volcan,MT.mtn,1,true);O0.position.set(75,-4,262);O0.scale.setScalar(1.4);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix);smoke()}
 if(K.vega){const v=IM(K.vega,MT.vega,1,true);O0.position.set(0,-1.6,232);O0.scale.set(1,1,3.4);O0.rotation.set(0,0,0);O0.updateMatrix();v.setMatrixAt(0,O0.matrix)}
 M4.ready=true}
function spawn(r,o,z){let x=0;for(let t=0;t<8;t++){const side=rnd()<.5?-1:1,rg=side>0&&r.xl?r.xl:r.x;x=side*(rg[0]+(rg[1]-rg[0])*Math.pow(rnd(),1.9));
  if(side<0)break;const p=tiles[0]?tiles[0].z:0;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;if(Math.abs(x-rcx(-zl))>3.6)break}
 o.x=x;o.z=z;o.s=ru(r.s[0],r.s[1]);o.ry=rnd()*TAU;o.fl=rnd()<.5?-1:1}
function groundAt(x,z){const p=tiles[0].z;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0,SH=M4.SH,V=window.drVista;let shk=0,tn=0,tf=0;
 for(const t of V.orden(tiles)){if(!V.tramo(t.z,TL+2))continue;O.position.set(0,0,t.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);
  if(t.z<FAR+12){M4.DN.setMatrixAt(tn,O.matrix);M4.DE.setMatrixAt(tn,O.matrix);M4.RI.setMatrixAt(tn,O.matrix);M4.OR.setMatrixAt(tn,O.matrix);tn++}else M4.DF.setMatrixAt(tf++,O.matrix)}
 TI.count=tn+tf;M4.DN.count=M4.DE.count=M4.RI.count=M4.OR.count=tn;M4.DF.count=tf;for(const m of[TI,M4.DN,M4.DF,M4.DE,M4.RI,M4.OR])m.instanceMatrix.needsUpdate=true;
 for(const gr of groups){let c0=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205)||z<(gr.r.minZ||-99))continue;const x=o.x+(o.x>0?1:-1)*dlw;if(!V.ve(x,z,gr.rad*o.s+1.5))continue;
   O.position.set(x,groundAt(x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.06;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  gr.near.count=c0;gr.near.instanceMatrix.needsUpdate=true}
 SH.count=shk;SH.instanceMatrix.needsUpdate=true}
/* polvo de la llanura al correr: nubecitas de arena y ceniza detrás del jugador */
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
  if(on){if(m.geometry!==geo){m.geometry=geo;m.material=M4.mats.coin}}else if(m.geometry!==s.g){m.geometry=s.g;m.material=s.m}}}
/* avance: lo llama scenery(ds) del juego (mismo ds que obstáculos y premios) */
let lastT=0;
window.drM4Step=function(ds){if(!M4.on||!M4.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;try{dustStep(ds,dt)}catch(e){}
 for(const t of tiles){t.z-=ds;if(t.z<ZMIN)t.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}};/* se colocan al dibujar (hook), con la cámara de ese cuadro */
/* qué se esconde del mundo 3 clásico mientras corres en Toqui 2.0: suelo, pista, árboles, rocas, cerros, rayos de luz; el cielo y el sol quedan */
function isClassic(o){if(o===root||o.userData.m2||o.userData.m3||o.userData.m4||o.name==="drM2")return false;
 if(o.isInstancedMesh)return true;
 if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"){const p=o.geometry.parameters||{};if(p.height>=150)return true;if(o.position.y>=5&&Math.abs(o.position.x)>=7&&o.position.y<40)return true}
 if(o.isGroup||o.type==="Object3D"){let mt=false;o.traverse(x=>{if(!mt&&/^mountain/i.test(x.name||""))mt=true});return mt}
 return false}
const CL=new WeakMap();function cls(o){let v=CL.get(o);if(v===undefined){v=isClassic(o);CL.set(o,v)}return v}
/* obstáculos de Blender: fémur de saurópodo, bomba volcánica y trío de columnas de basalto (misma colisión: solo cambia lo que se ve) */
const OB={log:"obst_tronco",boulder:"obst_roca",stump:"obst_tocon"},OBS={log:{x:3.5,y:1.0},boulder:{x:2.3,y:1.75},stump:{x:2.1,y:1.9}};
function skinObst(on){const g=G();if(!g||!g.pools)return;for(const k in OB){for(const o of g.pools[k]||[]){let s=obst.get(o);
  if(on&&!s&&K&&K[OB[k]]){const g2=K[OB[k]],b2=g2.boundingBox,s2=b2.getSize(new T.Vector3()),c2=b2.getCenter(new T.Vector3()),Z=OBS[k];
    let kx,ky,kz;if(k==="log"){kx=Z.x/s2.x;ky=kz=Z.y/s2.y}else{kx=kz=Z.x/Math.max(s2.x,s2.z);ky=Z.y/s2.y}
    const mesh=new T.Mesh(g2,M4.mats.prop);mesh.castShadow=true;mesh.userData.m4=1;{const B=window.DR_OBJ_BOOST||1;kx*=B;ky*=B;kz*=B}mesh.scale.set(kx,ky,kz);mesh.position.set(-c2.x*kx,-b2.min.y*ky,-c2.z*kz);
    const ext=window.drObstSkin&&window.drObstSkin(k,Z,"m4");const mm=ext||mesh;s={mesh:mm};obst.set(o,s);o.m.add(mm)}
  if(s)s.mesh.visible=on}}}
function setOn(g,on){M4.on=on;if(on){if(root.parent!==g.sc)g.sc.add(root);place()}else if(root.parent)root.parent.remove(root);skinObst(on);skinCoins(g,on)}
/* Antes de cada dibujo: apaga lo clásico y anota qué apagó; después del dibujo lo deja EXACTAMENTE como estaba.
   (Si se guardara "visible" por varios cuadros y se restaurara al salir, un objeto que el juego apagó entretanto
   —por ejemplo el árbol del Humedal al cambiar de mundo— volvería a aparecer pegado en medio de la pista.) */
const OFF=[];
function enforce(g){const want=M4.want&&g.WIN===M4.WIN&&M4.ready&&!(window.drM2&&window.drM2.on);
 if(want!==M4.on)setOn(g,want);
 if(!M4.on){if(root.parent)root.parent.remove(root);return}
 skinCoins(g,true);
 for(const k in OB)for(const o of g.pools[k]||[]){const s=obst.get(o);if(!s||!o.m.visible)continue;s.mesh.visible=true;
  for(const c of o.m.children)if(c!==s.mesh&&c.visible&&!c.userData.m2&&!c.userData.m3&&!c.userData.m4){c.visible=false;OFF.push(c)}}
 for(const o of g.sc.children)if(o.visible&&cls(o)){o.visible=false;OFF.push(o)}}
function restore(){for(let i=0;i<OFF.length;i++)OFF[i].visible=true;OFF.length=0}
/* se aplica justo antes de cada dibujo de la escena (después de que el juego mueve todo) */
let hooked=false;function hook(){const R=window.drR;if(!R||hooked)return;hooked=true;const r0=R.render;
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){M4.cam=c;if(SM&&M4.on&&c&&c.fov){const sz=R.getDrawingBufferSize?R.getDrawingBufferSize(new T.Vector2()):null;if(sz){SM.material.uniforms.uScale.value=sz.y/(2*Math.tan(c.fov*Math.PI/360));SM.material.uniforms.uTime.value=performance.now()/1000}}if(M4.want&&g.WIN===M4.WIN&&!M4.ready)load().catch(e=>console.warn("M4",e));if(M4.ready){enforce(g);if(M4.on){window.drVista.prep(c);place()}}}}catch(e){console.warn("M4",e)}try{return r0.call(this,s,c)}finally{if(OFF.length)restore()}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M4.want)load().catch(e=>console.warn("M4",e))}},300);
M4.load=load;M4.sync=()=>{const g=G();if(g&&M4.ready){enforce(g);restore()}};M4.count=()=>{let tri=0,calls=0;if(root)root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
