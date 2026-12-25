/* ===== HORNITOS: DETALLES QUE CASI NO CUESTAN (24-dic) =====
   Solo existe dentro de Hornitos: todo cuelga del grupo del mundo (drM5) o de la piel "o0" de sus obstáculos. No toca cielo ni bruma.
   - sombras planas bajo obstáculos, huevos, monedas y pies del corredor: 1 dibujo para todas.
   - contorno cálido en lo que hay que esquivar: la misma malla, apenas inflada y vista por dentro.
   - matas con flores al borde del camino, solo cerca de la cámara: 1 dibujo.
   - polvo al correr, destello de monedas y pavesas de lava: 1 dibujo (antes solo el polvo gastaba hasta 20).
   - ajuste automático: si el teléfono baja de 54 FPS por 4 s apaga ESTOS adornos por pasos. Nunca toca resolución, texturas ni modelos.
   La luz y las sombras del paisaje vienen horneadas en los colores: mundo5/blender/hornea_luz.py. */
(()=>{
const M5=window.drM5,D=M5.det={nivel:2};let T=null,root=null,SO=null,MA=null,FX=null,O=null,HM=null;
const mats=[],azar=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};let iR=0;const rn=()=>azar(++iR%9973);/* azar propio: no mueve la serie del juego ni la del duelo */
/* sombra de cada cosa: ancho y fondo en metros */
const SOM={log:[5,3.1],boulder:[4.3,4.1],stump:[3.8,3.8],vine:[5.6,2.9],anky:[4,3.6],egg:[1.4,1.2],coin:[1.4,1]},PIEL=["log","boulder","stump","vine","anky"],NS=110;
const MATAS=70,LARGO=64,LEJOS=48,NP=150;
function lienzo(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,"rgba(44,24,40,.78)");g.addColorStop(.5,"rgba(44,24,40,.7)");g.addColorStop(.78,"rgba(44,24,40,.26)");g.addColorStop(1,"rgba(44,24,40,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
/* mata: hojas en abanico y tres flores naranjas (añañuca, la flor del desierto florido de Atacama) */
function mata(){const p=[],c=[],hoja=(a,l,w,inc)=>{const s=Math.sin(a),k=Math.cos(a),x=s*inc,z=k*inc;p.push(-k*w,0,s*w,k*w,0,-s*w,x,l,z);c.push(.05,.10,.02,.05,.10,.02,.30,.42,.07)};
 for(let i=0;i<9;i++)hoja(i*2.4,.34+.2*azar(i),.045,.16+.16*azar(i+9));
 for(let i=0;i<3;i++){const a=i*2.1+.4,x=Math.sin(a)*.13,z=Math.cos(a)*.13,y=.46+.12*azar(i+30);p.push(x-.012,0,z,x+.012,0,z,x,y,z);c.push(.08,.16,.03,.08,.16,.03,.2,.3,.05);
  for(let q=0;q<5;q++){const b=q*1.2566,d=b+.55,r=.115;p.push(x,y-.03,z,x+Math.sin(b)*r,y+.05,z+Math.cos(b)*r,x+Math.sin(d)*r,y+.05,z+Math.cos(d)*r);c.push(1,.62,.08,1,.17,.015,1,.17,.015)}}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(c,3));
 const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute("normal",new T.BufferAttribute(n,3));return g}
D.build=(t,r)=>{T=t;root=r;O=new T.Object3D;
 /* 24-dic: el contorno de cada obstáculo se calcula al cargar el mundo; antes se calculaba la primera vez que salía, en plena carrera */
 for(const k of["log","boulder","stump","vine","fosil"])window.drKitPieza&&window.drKitPieza("o0_"+k,g=>{const a=g.children.find(x=>x.isMesh);if(a)inflada(a.geometry,(k==="fosil"?.018:.05)/a.scale.x)});
 const im=(g,m,n,o)=>{const x=new T.InstancedMesh(g,m,n);x.frustumCulled=false;x.count=0;x.userData.m5=1;x.renderOrder=o;root.add(x);return x};
 SO=im(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:lienzo(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),NS,2);
 MA=im(mata(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),MATAS,0);
 for(let i=0;i<MATAS;i++){const l=i%2?1:-1;mats.push({x:l*(5.95+azar(i)*2),z:i/MATAS*LARGO-8,s:1.5+azar(i+200)*.9,r:azar(i+400)*6.28})}
 /* partículas: aP = posición, aQ = [tamaño en m, opacidad, tipo: 0 polvo, 1 destello, 2 pavesa] */
 const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(new Float32Array(NP*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute("aQ",new T.BufferAttribute(new Float32Array(NP*3),3).setUsage(T.DynamicDrawUsage));g.setDrawRange(0,0);
 FX=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uE:{value:600},uL:{value:1}},
  vertexShader:"attribute vec3 aQ;uniform float uE;varying vec2 vQ;void main(){vec3 transformed=position;\n#include <project_vertex>\ngl_PointSize=clamp(aQ.x*uE/max(1.,-mvPosition.z),1.,220.);vQ=aQ.yz;if(aQ.z<.5)gl_Position.z=-.99*gl_Position.w;}",
  fragmentShader:"uniform float uL;varying vec2 vQ;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);if(vQ.y<.5){float a=(1.-smoothstep(.1,1.,d))*vQ.x;gl_FragColor=vec4(vec3(.62,.47,.31)*uL*a,a);}else if(vQ.y<1.5){vec2 q=abs(p);float s=max(0.,1.-d)*(.035/(q.x+.035)+.035/(q.y+.035))*vQ.x;gl_FragColor=vec4(vec3(1.,.93,.66)*s,0.);}else{float a=(1.-smoothstep(0.,1.,d));a*=a*vQ.x;gl_FragColor=vec4(vec3(1.,.42,.08)*a,a*.35);}}"}));
 FX.frustumCulled=false;FX.renderOrder=6;FX.userData.m5=1;root.add(FX);
 /* contorno: la malla se infla en el teléfono; a lo lejos engorda para no parpadear */
 HM=new T.MeshBasicMaterial({color:0xff9430,side:T.BackSide});HM.onBeforeCompile=function(sh,r){T.Material.prototype.onBeforeCompile.call(this,sh,r);
  sh.vertexShader=sh.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/,"attribute vec3 aN;\nvoid main() {").replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed+=aN*clamp(-(modelViewMatrix*vec4(position,1.)).z/15.,.8,2.4);")};HM.customProgramCacheKey=()=>"drM5contorno"};
/* normales unidas por punto (sin unirlas, el contorno se abre en las aristas); su largo ya es el grosor del contorno */
const HG=new WeakMap;function inflada(geo,ancho){let g=HG.get(geo);if(g)return g;const P=geo.attributes.position,N=geo.attributes.normal,m=new Map,ks=[],n=P.count,a=new Float32Array(n*3);
 for(let i=0;i<n;i++){const k=Math.round(P.getX(i)*2e3)+","+Math.round(P.getY(i)*2e3)+","+Math.round(P.getZ(i)*2e3);ks.push(k);let v=m.get(k);if(!v)m.set(k,v=[0,0,0]);v[0]+=N.getX(i);v[1]+=N.getY(i);v[2]+=N.getZ(i)}
 for(let i=0;i<n;i++){const v=m.get(ks[i]),l=ancho/(Math.hypot(v[0],v[1],v[2])||1);a[i*3]=v[0]*l;a[i*3+1]=v[1]*l;a[i*3+2]=v[2]*l}
 g=new T.BufferGeometry;g.setAttribute("position",P);g.setAttribute("aN",new T.BufferAttribute(a,3));g.setIndex(geo.index);g.boundingSphere=geo.boundingSphere;HG.set(geo,g);return g}
function contorno(o){let s=o._m5s;if(!s||s.parent!==o.m){s=o.m.children.find(c=>c.userData.drSkin&&c.userData.m5)||o.m.children.find(c=>c.userData.drSkin);if(!s)return;o._m5s=s}const v=s.userData.vars&&s.userData.vars[0];if(!v)return;
 let h=v.userData.cont;if(!h){const a=v.children.find(x=>x.isMesh);if(!a)return;h=new T.Mesh(inflada(a.geometry,(s.userData.drSkin==='fosil'?.018:.05)/a.scale.x),HM);h.position.copy(a.position);h.quaternion.copy(a.quaternion);h.scale.copy(a.scale);h.userData.m5=1;v.add(h);v.userData.cont=h}
 h.visible=D.nivel>0&&o.m.position.z<75}
/* se llama justo antes de dibujar; g = juego */
D.place=(g,escala)=>{const t=performance.now()/1000,B=window.drBossAPI,tam=window.DR_OBJ_BOOST||1;let k=0,n=0;
 const som=(x,z,w,l)=>{if(k>=NS)return;O.position.set(x,.055,z);O.rotation.set(0,0,0);O.scale.set(w,1,l);O.updateMatrix();SO.setMatrixAt(k++,O.matrix)};
 const pos=FX.geometry.attributes.position,q=FX.geometry.attributes.aQ,pt=(x,y,z,s,a,tp)=>{if(n>=NP)return;pos.setXYZ(n,x,y,z);q.setXYZ(n++,s,a,tp)};
 for(const d of polvo)if(d.v>0){const a=1-d.v;pt(d.x,d.y,d.z,d.s*(1+a*2.4),.34*Math.min(1,d.v*1.6),0)}
 if(B&&g.state==="play"){const e=1/(1+B.py()*.55),b=g.spI?1.35:1;som(B.px(),.05,1.5*e*b,1.25*e*b*b)}
 for(const key in SOM){const S=SOM[key],piel=PIEL.includes(key);for(const o of g.pools[key]||[]){const m=o.m;if(!o.on||!m.visible)continue;const p=m.position;if(p.z<-7||p.z>90)continue;
  if(piel){som(p.x+.12,p.z-.4,S[0]*tam,S[1]*tam);contorno(o);
   if(D.nivel>1&&key!=="anky"&&p.z<42)for(let i=0;i<4;i++){const f=o._m5h||(o._m5h=1+rn()*50),a=(t*(.38+.1*i)+azar(f+i))%1,x=(azar(f+i*3)-.5)*S[0]*.6;pt(p.x+x+Math.sin(a*6+i)*.14,(key==="vine"?2.6:.7)+a*2.1,p.z+(azar(f+i*7)-.5)*.8,.17*(1-a*.5),(1-a)*Math.min(1,a*8),2)}}
  else{const e=1/(1+Math.max(0,p.y-.8)*.4);som(p.x+.08,p.z+.1,S[0]*e,S[1]*e);
   if(D.nivel>0&&p.z<40){const f=o._m5h||(o._m5h=1+rn()*50),a=(t*.55+azar(f))%1;if(a<.3)pt(p.x-.24,p.y+(key==="egg"?.45:.35),p.z-.35,1.15,Math.sin(a/.3*Math.PI),1)}}}}
 SO.count=k;SO.instanceMatrix.needsUpdate=true;FX.geometry.setDrawRange(0,n);FX.visible=n>0;pos.needsUpdate=q.needsUpdate=true;FX.material.uniforms.uE.value=escala;{const c=g.sc.background;if(c&&c.isColor)FX.material.uniforms.uL.value=Math.max(.22,Math.min(1,(c.r+c.g+c.b)/2))}/* de noche el polvo también se oscurece */
 k=0;if(D.nivel>1)for(const m of mats){const e=Math.min(1,(LEJOS-m.z)/9)*m.s;if(e<=0||m.z<-7)continue;O.position.set(m.x,D.suelo(m.x,m.z)-.02,m.z);O.rotation.set(0,m.r,0);O.scale.setScalar(e);O.updateMatrix();MA.setMatrixAt(k++,O.matrix)}
 MA.count=k;MA.instanceMatrix.needsUpdate=true};
/* polvo del camino detrás del corredor */
const polvo=Array.from({length:24},()=>({v:0,x:0,y:0,z:0,a:0,b:0,c:0,s:1}));let iP=0,ac=0,aire=false;
const sopla=(px,n,up)=>{for(let i=0;i<n;i++){const d=polvo[iP++%polvo.length];d.v=1;d.a=(rn()-.5)*1.6;d.b=up*(.5+rn()*.6);d.c=-.4-rn()*.8;d.s=.6+rn()*.5;d.x=px+(rn()-.5)*.5;d.y=.3;d.z=-.7-rn()*.4}};
D.step=(g,ds,dt)=>{const B=window.drBossAPI;for(const m of mats){m.z-=ds;if(m.z<-8)m.z+=LARGO}
 if(B){const px=B.px(),a=B.py()>.06;if(g.state==="play"&&!a){ac+=dt*13;while(ac>=1){ac--;sopla(px,1,.9)}}if(aire&&!a)sopla(px,7,1.6);aire=a}
 for(const d of polvo)if(d.v>0){d.v-=dt/.95;d.x+=d.a*dt;d.y+=d.b*dt;d.z+=d.c*dt-ds}
 vigila(g)};
/* ajuste automático con los FPS que ya mide medidor.js (uno por segundo) */
let visto=null,mal=0,bien=0,subidas=0;
function vigila(g){const h=window.drHz&&window.drHz.hist,u=h&&h[h.length-1];if(!u||u===visto)return;visto=u;D.mide(u[1],g.state==="play"&&!g.paused&&!document.hidden)}
D.mide=(fps,jugando)=>{if(!jugando){mal=bien=0;return}if(fps<54){mal++;bien=0}else{mal=0;bien=fps>=58?bien+1:0}
 if(mal>=4&&D.nivel>0){D.nivel--;mal=0}else if(bien>=30&&D.nivel<2&&subidas<1){D.nivel++;subidas++;bien=0}};
})();
