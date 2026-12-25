/* ===== MUNDO "Loma Koken" (Gonkoken, Formación Dorotea): LA COSTA =====
   Todo el escenario hecho en Blender (fuente/mundo6/blender/kit_lomakoken3.py → lomakoken3_kit.glb, embebido en <script id="drMundo6Kit">).
   23-dic: paisaje propio (antes se parecía a Hornitos y Toqui por la laguna a la izquierda). Mar abierto a la DERECHA de la pantalla con
   rompiente, playa y farallones; a la izquierda dunas, acantilado bajo de arenisca clara y árboles inclinados por el viento.
   Mismas reglas, obstáculos, jefe y premios de siempre: solo cambia lo que se ve.
   Seguridad contra "objetos pegados en pantalla": el grupo del escenario 2.0 SOLO está dentro de la escena mientras
   corres en Magallanes 2.0 (se agrega y se quita de la escena), y toda instancia sin colocar tiene escala 0 y count 0. */
(()=>{
const M6=window.drM6={want:true,on:false,ready:false,WIN:4,aqui:()=>window.drPos!==4};/* Cerro Guido (posición 4) usa la misma casilla, con su propio escenario: mundo7/cerroguido2.js */
M6.setWant=()=>{M6.want=true}; /* 19-dic: siempre activo (los mundos clásicos se quitaron) */
const TL=24,PW=5.4,NTILE=8,LOOP=TL*NTILE,ZMIN=-26,FAR=80;
const TAU=Math.PI*2,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* misma altura del suelo que kit_lomakoken3.py (ground_h, orilla_x, acan_x). y de Blender = -z local del juego. x > 0 = izquierda de la pantalla */
const MAR=-.55;
function orx(y){const per=TAU/TL;return 10.6+.8*Math.sin(per*y+.5)+.35*Math.sin(per*2*y+2)}
function acx(y){const per=TAU/TL;return 14.2+1.2*Math.sin(per*y+2.2)+.6*Math.sin(per*2*y+.9)}
function gH(x,zl){const y=-zl,ax=Math.abs(x),per=TAU/TL;if(ax<PW)return .03*(1-(ax/PW)**2);
 if(x<0)return ss(PW,PW+.9,ax)*.12-1.5*ss(6.4,6.4+(orx(y)-6.4)/.35,ax)-.12*ss(6.4,9,ax);
 const und=(.22*Math.sin(y*per*2+x*.5)+.14*Math.sin(y*per*3-x*.3+1))*ss(PW+.6,PW+3,ax);
 return ss(PW,PW+1.4,ax)*.3+und+.6*ss(9,13,ax)+(3.3+.5*Math.sin(per*y+1))*ss(0,1.1,x-acx(y))+ss(20,66,ax)*(7+1.4*Math.sin(y*per+ax*.05))}
let rs=20261220;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},ru=(a,b)=>a+(b-a)*rnd();
const G=()=>window.drGet&&window.drGet();
let K=null,KM={},root=null,TI=null,tiles=[],groups=[],obst=new Map(),loading=null,T=null;
/* reparto (al azar en cada vuelta de 192 m): modelo, cantidad, franja x con signo (m; + = izquierda de la pantalla, - = lado del mar), escala, sombra.
   vi = inclinado por el viento (no gira); ma = metido en el agua (se apoya en el nivel del mar); ry = hacia dónde mira. */
const RULES=[
 {k:"arbol_1",maxZ:150,n:16,x:[18.5,40],s:[.7,1.0],vi:1},{k:"arbol_2",maxZ:150,n:16,x:[17.8,36],s:[.7,1.0],vi:1},{k:"araucaria",n:16,x:[19,44],s:[.75,1.1],vi:1},
 {k:"helecho",maxZ:130,n:12,x:[17.4,22],s:[.8,1.2]},{k:"arbusto",maxZ:140,n:18,x:[17.4,26],s:[.8,1.3]},{k:"arbusto",maxZ:110,n:8,x:[8.6,12],s:[.6,.9],sh:1.2,id:"duna"},
 {k:"pasto",maxZ:120,n:34,x:[7.4,12.2],s:[.8,1.3]},{k:"pasto",maxZ:120,n:14,x:[17.2,22],s:[.9,1.4],id:"alto"},{k:"pasto",maxZ:100,n:8,x:[-8.4,-7],s:[.6,.9],id:"playa"},
 {k:"madero",maxZ:150,n:4,x:[-9.2,-7.8],s:[.8,1.15],sh:1.8},{k:"madero",maxZ:150,n:2,x:[8,10.5],s:[.7,1],sh:1.8,id:"duna"},
 {k:"roca_amonite",maxZ:150,n:3,x:[-9,-7.8],s:[.6,.85],sh:1.4},{k:"roca_1",maxZ:150,n:6,x:[8,11.8],s:[.5,.9],sh:1.6},
 {k:"roca_mar",n:16,x:[-22,-12.2],s:[.7,1.7],ma:1},{k:"roca_mar",n:7,x:[-46,-24],s:[1.6,3],ma:1,id:"lejos"},
 {k:"gonkoken",n:1,x:[-9.6,-9],minZ:16,s:[1,1.05],sh:2.6,ry:-1.2},{k:"gonkoken",n:1,x:[-12.6,-11.4],minZ:16,s:[.9,1],ma:1,ry:-1.9},{k:"gonkoken",n:1,x:[-10,-9.2],minZ:16,s:[.55,.62],sh:2.6,ry:-1.5}];
function mats(){
 const an=Math.min(8,(window.drR&&window.drR.capabilities.getMaxAnisotropy())||1);
 const tx=n=>{const m=KM[n],t=m&&m.map;if(t){t.anisotropy=an;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}return t||null};
 const S=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.15},o));
 /* CAL = corrección por la luz y el post-proceso del juego (luz cálida + contraste + saturación se comen el azul).
    Mismos factores de partida que Hornitos 2.0, ajustados mirando capturas del juego. */
 const CAL={pista:[1.04,1.04,1.42],suelo:[1.0,1.0,1.4],mtn:[1.02,1.08,1.7],vega:[1.0,1.0,1.25],agua:[1.0,1.06,1.3],arena:[1.05,1.04,1.3],acan:[1.18,1.22,1.8],prop:[1.15,1.14,1.4],leaf:[1.02,1.16,1.0],dino:[1.15,1.1,1.35],deco:[1.06,1.06,1.3]},c=k=>new T.Color().setRGB(...CAL[k]);
 M6.CAL=CAL;
 return{prop:S({color:c("prop"),map:tx("roca_t")}),dino:S({color:c("dino")}),deco:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:c("deco")}),leaf:S({side:T.DoubleSide,color:c("leaf"),map:tx("follaje")}),
  pista:new T.MeshLambertMaterial({vertexColors:true,map:tx("pista"),color:c("pista")}),suelo:new T.MeshLambertMaterial({vertexColors:true,map:tx("suelo"),color:c("suelo")}),
  arena:new T.MeshLambertMaterial({vertexColors:true,map:tx("arena"),color:c("arena")}),acan:new T.MeshLambertMaterial({vertexColors:true,map:tx("roca_t"),color:c("acan")}),
  agua:new T.MeshLambertMaterial({vertexColors:true,map:tx("agua"),color:c("agua"),emissive:0x0a2232}),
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
/* rompiente: franjas de espuma que avanzan hacia la playa y se deshacen (se anima en el shader: 1 llamada, sigue la línea del agua) */
let ES=null;const drB=()=>({value:window.drBend?window.drBend.value:new T.Vector3(0,0,20)});
function espuma(){const NY=40,NX=10,p=[],u=[],ix=[];for(let j=0;j<=NY;j++){const y=-TL/2+j*TL/NY;for(let i=0;i<=NX;i++){const d=-1.1+i*.72;p.push(-(orx(y)+d),0,-y);u.push(d,y/TL)}}
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i;ix.push(a,a+1,a+NX+1,a+1,a+NX+2,a+NX+1)}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);
 ES=IM(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-2,uniforms:{uTime:{value:0},uB:drB()},
  vertexShader:"uniform vec3 uB;uniform float uTime;varying vec2 vU;varying float vZ;void main(){vU=uv;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);w.y="+(MAR+.05).toFixed(2)+"+.42*smoothstep(.3,-1.1,uv.x);vZ=w.z;vec4 mv=viewMatrix*w;float q=max(0.,-mv.z-uB.z);mv.xy+=uB.xy*q*q;gl_Position=projectionMatrix*mv;}",
  fragmentShader:"uniform float uTime;varying vec2 vU;varying float vZ;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float w=48.;return mix(mix(h(vec2(i.x,mod(i.y,w))),h(vec2(i.x+1.,mod(i.y,w))),f.x),mix(h(vec2(i.x,mod(i.y+1.,w))),h(vec2(i.x+1.,mod(i.y+1.,w))),f.x),f.y);}void main(){float y=vU.y+.5,k=n(vec2(vU.x*1.6+uTime*.5,y*48.)),k2=n(vec2(vU.x*5.,y*48.*3.));float a=0.;for(int i=0;i<3;i++){float t=fract(uTime*.13+float(i)/3.+.05*sin(y*6.2832+float(i)*2.)),c=mix(5.8,-.75,t),d=vU.x-c+(k-.5)*.9;float w=mix(.16,.75,t);float b=smoothstep(w,0.,abs(d))+.55*smoothstep(0.,.1,d)*smoothstep(1.7,.2,d)*step(.42,k2*.6+k*.4)*t;a=max(a,b*smoothstep(0.,.18,t)*smoothstep(1.,.82,t));}a=max(a,smoothstep(.28,0.,abs(vU.x+.1+(k-.5)*.5))*.75);a*=smoothstep(.12,.45,k2*.5+k*.6)*smoothstep(150.,60.,vZ);if(a<.02)discard;gl_FragColor=vec4(.96,.98,1.,min(.92,a));}"}),NTILE);ES.renderOrder=3}
function build(){const MT=mats();M6.mats=MT;root=new T.Group;root.name="drM6";root.userData.m6=1;M6.root=root;
 TI=IM(K.pista_arena,MT.pista,NTILE);TI.receiveShadow=true;
 M6.DN=IM(K.pista_costado,MT.suelo,NTILE);M6.DF=IM(K.pista_costado_far||K.pista_costado,MT.suelo,NTILE);M6.DE=IM(K.pista_deco,MT.deco,NTILE);
 M6.PL=IM(K.playa,MT.arena,NTILE);M6.PF=IM(K.playa_far,MT.arena,NTILE);M6.AC=IM(K.acantilado,MT.acan,NTILE);M6.AF=IM(K.acantilado_far,MT.acan,NTILE);
 const O1=new T.Object3D;O1.updateMatrix();const mr=IM(K.mar,MT.agua,1,true);mr.setMatrixAt(0,O1.matrix);mr.renderOrder=2;espuma();
 for(let i=0;i<NTILE;i++)tiles.push({z:ZMIN+12+i*TL}); for(const m of[TI,M6.DN,M6.DF,M6.PL,M6.PF])m.renderOrder=2;/* el suelo se pinta después de los objetos: la GPU no gasta en lo tapado */
 const shM=new T.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let nsh=0;for(const r of RULES)if(r.sh)nsh+=r.n;M6.SH=IM(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,nsh);M6.SH.renderOrder=1;
 for(const r of RULES){const geo=K[r.k];if(!geo)continue;const mat=/arbusto|arbol|araucaria|helecho/.test(r.k)?MT.leaf:r.k==="pasto"?MT.deco:/gonkoken|stegouros/.test(r.k)?MT.dino:MT.prop;
  const near=IM(geo,mat,r.n);near.castShadow=(/^roca/.test(r.k)&&!r.id)||/gonkoken|stegouros/.test(r.k);const it=[];for(let i=0;i<r.n;i++){const o={};spawn(r,o,ZMIN+rnd()*LOOP);it.push(o)}groups.push({r,near,it,rad:Math.max(window.drVista.radio(geo),(r.sh||0)*.9+.6)+(near.castShadow?5:0)})}
 /* cabo de acantilados que entra al mar, farallones y arco de roca; quietos al fondo */
 const MP=[[16,214,1.0,"cabo",.12],[-30,176,.8,"arco",.35],[-62,214,1.25,"islote",.4],[-112,232,1.5,"islote",1.9],[-19,226,.55,"islote",1.1]];
 const O0=new T.Object3D,byK={};for(const m of MP)(byK[m[3]]=byK[m[3]]||[]).push(m);
 for(const k in byK){const im=IM(K[k],MT.mtn,byK[k].length,true);byK[k].forEach(([x,z,s,,ry],i)=>{O0.position.set(x,MAR,z);O0.scale.setScalar(s);O0.rotation.set(0,ry,0);O0.updateMatrix();im.setMatrixAt(i,O0.matrix)})}
 M6.gD={near:M6.DE};window.drVista.prepara([M6.gD,...groups]);M6.ready=true}
function spawn(r,o,z){const c=r.x[0]<0,u=Math.pow(rnd(),r.id==="lejos"?1:1.6);o.x=c?r.x[1]+(r.x[0]-r.x[1])*u:r.x[0]+(r.x[1]-r.x[0])*u;o.z=z;o.s=ru(r.s[0],r.s[1]);
 const f=r.vi||r.ry!=null;o.ry=r.ry!=null?r.ry+ru(-.35,.35):r.vi?ru(-.35,.35):rnd()*TAU;o.fl=f||rnd()<.5?1:-1}
function groundAt(x,z){const p=tiles[0].z;let zl=((z-p)%TL+TL)%TL;if(zl>TL/2)zl-=TL;return gH(x,zl)}
let O=null;
function place(){if(!O)O=new T.Object3D;const dlw=window.drDLW||0,SH=M6.SH,V=window.drVista;let shk=0,tn=0,tf=0,dc=0,dl=0;const gD=M6.gD;
 for(const t of V.orden(tiles)){if(!V.tramo(t.z,TL+2))continue;O.position.set(0,0,t.z);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();TI.setMatrixAt(tn+tf,O.matrix);
  if(t.z<FAR+12){M6.DN.setMatrixAt(tn,O.matrix);if(V.lejos(gD,t.z-TL/2))gD.far.setMatrixAt(dl++,O.matrix);else M6.DE.setMatrixAt(dc++,O.matrix);M6.PL.setMatrixAt(tn,O.matrix);M6.AC.setMatrixAt(tn,O.matrix);ES.setMatrixAt(tn,O.matrix);tn++}else{M6.DF.setMatrixAt(tf,O.matrix);M6.PF.setMatrixAt(tf,O.matrix);M6.AF.setMatrixAt(tf++,O.matrix)}}
 TI.count=tn+tf;M6.DN.count=M6.PL.count=M6.AC.count=ES.count=tn;M6.DF.count=M6.PF.count=M6.AF.count=tf;for(const m of[TI,M6.DN,M6.DF,M6.PL,M6.PF,M6.AC,M6.AF,ES])m.instanceMatrix.needsUpdate=true;V.fin(gD,dc,dl);
 for(const gr of groups){let c0=0,c1=0;for(const o of gr.it){const z=o.z;if(z>(gr.r.maxZ||205)||z<(gr.r.minZ||-99))continue;const x=o.x+(o.x>0?1:-1)*dlw;if(!V.ve(x,z,gr.rad*o.s+1.5))continue;
   O.position.set(x,gr.r.ma?MAR-.12*o.s:groundAt(x,z)-.05,z);O.rotation.set(0,o.ry,0);O.scale.set(o.s*o.fl,o.s,o.s);O.updateMatrix();if(V.lejos(gr,z-gr.rad*o.s))gr.far.setMatrixAt(c1++,O.matrix);else gr.near.setMatrixAt(c0++,O.matrix);
   if(gr.r.sh&&z<FAR+30){const w=gr.r.sh*o.s;O.position.y+=.06;O.rotation.set(0,0,0);O.scale.set(w*1.15,1,w);O.position.x+=.35;O.position.z+=.45;O.updateMatrix();SH.setMatrixAt(shk++,O.matrix)}}
  V.fin(gr,c0,c1)}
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
window.drM6Step=function(ds){if(!M6.on||!M6.ready)return;const now=performance.now(),dt=lastT?Math.min(.05,(now-lastT)/1000):.016;lastT=now;
 if(ES)ES.material.uniforms.uTime.value=(now/1000)%1000;{const m=M6.mats.agua.map;if(m){m.offset.y=(m.offset.y+ds/16)%1;m.offset.x=(m.offset.x-dt*.05)%1}}/* el mar corre junto con la pista y las olas van hacia la playa */
 try{dustStep(ds,dt)}catch(e){}
 for(const t of tiles){t.z-=ds;if(t.z<ZMIN)t.z+=LOOP}
 for(const gr of groups)for(const o of gr.it){o.z-=ds;if(o.z<ZMIN+4)spawn(gr.r,o,o.z+LOOP)}};/* se colocan al dibujar (hook), con la cámara de ese cuadro */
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
 R.render=function(s,c){try{const g=G();if(g&&s===g.sc){M6.cam=c;if(M6.want&&g.WIN===M6.WIN&&M6.aqui()&&!M6.ready)load().catch(e=>console.warn("M6",e));if(M6.ready){enforce(g);if(M6.on){window.drVista.prep(c);place()}}}}catch(e){console.warn("M6",e)}try{return r0.call(this,s,c)}finally{if(OFF.length||FG.f)restore()}}}
const iv=setInterval(()=>{if(window.drR&&G()){clearInterval(iv);hook();if(M6.want)load().catch(e=>console.warn("M6",e))}},300);
M6.load=load;M6.sync=()=>{const g=G();if(g&&M6.ready){enforce(g);restore()}};M6.count=()=>{let tri=0,calls=0;if(root)root.traverse(o=>{if(o.isMesh&&o.visible){const n=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;if(o.isInstancedMesh){if(o.count){tri+=n*o.count;calls++}}else{tri+=n;calls++}}});return{tri:Math.round(tri),calls}};
})();
