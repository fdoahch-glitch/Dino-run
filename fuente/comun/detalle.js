/* ===== DETALLES QUE CASI NO CUESTAN, EN LOS 5 MUNDOS (24-dic Hornitos, 25-dic los demás) =====
   Cada mundo tiene los suyos (tabla MUNDOS): cuelgan del grupo de ese mundo (drM3..drM7) o de la piel de sus obstáculos. No toca cielo ni bruma.
   - sombras planas bajo obstáculos, huevos, monedas y pies del corredor: 1 dibujo para todas.
   - contorno cálido en lo que hay que esquivar: la misma malla, apenas inflada y vista por dentro.
   - matas propias de cada lugar al borde del camino, solo cerca de la cámara: 1 dibujo.
   - polvo al correr, destello de monedas y motas en el aire: 1 dibujo (antes solo el polvo gastaba hasta 20).
   - ajuste automático: si el teléfono baja de 54 FPS por 4 s apaga ESTOS adornos por pasos. Nunca toca resolución, texturas ni modelos.
   La luz y las sombras del paisaje vienen horneadas en los colores: comun/blender/hornea_luz.py. */
(()=>{
/* p = posición del mundo (0 a 4) · cont = contorno · polvo y mota en luz lineal · mata = [hojas, alto, ancho, caída, color al pie, color en la punta, flores, corazón, pétalo] */
const MUNDOS={
 /* pavesas de lava · añañuca naranja, la flor del desierto florido de Atacama */
 drM5:{p:0,cont:0xff9430,polvo:[.62,.47,.31],mota:[1,.42,.08],som:"44,24,40",mata:[9,.34,.045,.16,[.05,.10,.02],[.30,.42,.07],3,[1,.62,.08],[1,.17,.015]]},
 /* arena dorada · pata de guanaco fucsia, del desierto florido */
 drM3:{p:1,cont:0xfff0b8,polvo:[.74,.49,.25],mota:[1,.72,.30],som:"70,34,22",mata:[7,.24,.05,.20,[.10,.12,.04],[.34,.40,.14],4,[1,.75,.15],[.86,.05,.34]]},
 /* polen de las araucarias · helechos sin flores: hace 148 millones de años aún no había */
 drM4:{p:2,cont:0xff9430,polvo:[.42,.41,.45],mota:[.72,.80,.26],som:"26,24,40",mata:[13,.30,.07,.34,[.02,.07,.03],[.16,.36,.10],0]},
 /* gotas de mar · pasto de duna con flores amarillas */
 drM6:{p:3,cont:0xff9430,polvo:[.66,.57,.44],mota:[.50,.80,1],som:"34,30,46",mata:[11,.40,.035,.20,[.07,.12,.05],[.42,.48,.20],3,[1,.80,.30],[1,.62,.04]]},
 /* hojas de lenga que vuelan · coirón dorado con flores violeta */
 drM7:{p:4,cont:0xff9a38,polvo:[.52,.45,.37],mota:[1,.34,.08],som:"38,26,40",mata:[13,.36,.03,.18,[.16,.11,.03],[.70,.50,.16],2,[1,.85,.40],[.34,.13,.72]]}};
const HG=new WeakMap,NS=110,MATAS=70,LARGO=64,LEJOS=48,NP=150,PIEL=["log","boulder","stump","vine","anky"],azar=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
for(const id in MUNDOS)if(window[id])detalle(window[id],MUNDOS[id]);
function detalle(M,C){
const D=M.det={nivel:2};let T=null,root=null,SO=null,MA=null,FX=null,O=null,HM=null,V2=null;
const mats=[];let iR=0;const rn=()=>azar(++iR%9973);/* azar propio: no mueve la serie del juego ni la del duelo */
/* sombra de cada cosa: ancho y fondo en metros (Hornitos); en los demás mundos los obstáculos la toman del tamaño de su modelo */
const SOM={log:[5,3.1],boulder:[4.3,4.1],stump:[3.8,3.8],vine:[5.6,2.9],anky:[4,3.6],egg:[1.4,1.2],coin:[1.4,1]};
function lienzo(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,"rgba("+C.som+",.78)");g.addColorStop(.5,"rgba("+C.som+",.7)");g.addColorStop(.78,"rgba("+C.som+",.26)");g.addColorStop(1,"rgba("+C.som+",0)");x.fillStyle=g;x.fillRect(0,0,64,64);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
/* mata: hojas en abanico y, si el mundo las tiene, flores de 5 pétalos */
function mata(){const[nh,alto,w,cae,pie,punta,nf,cz,pe]=C.mata,p=[],c=[],hoja=(a,l,w,inc)=>{const s=Math.sin(a),k=Math.cos(a),x=s*inc,z=k*inc;p.push(-k*w,0,s*w,k*w,0,-s*w,x,l,z);c.push(...pie,...pie,...punta)};
 for(let i=0;i<nh;i++)hoja(i*2.4,alto+.2*azar(i),w,cae+.16*azar(i+9));
 for(let i=0;i<nf;i++){const a=i*2.1+.4,x=Math.sin(a)*.13,z=Math.cos(a)*.13,y=alto+.12+.12*azar(i+30);p.push(x-.012,0,z,x+.012,0,z,x,y,z);c.push(.08,.16,.03,.08,.16,.03,.2,.3,.05);
  for(let q=0;q<5;q++){const b=q*1.2566,d=b+.55,r=.115;p.push(x,y-.03,z,x+Math.sin(b)*r,y+.05,z+Math.cos(b)*r,x+Math.sin(d)*r,y+.05,z+Math.cos(d)*r);c.push(...cz,...pe,...pe)}}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(c,3));
 const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute("normal",new T.BufferAttribute(n,3));return g}
D.build=(t,r)=>{T=t;root=r;O=new T.Object3D;
 /* 24-dic: el contorno de cada obstáculo se calcula al cargar el mundo; antes se calculaba la primera vez que salía, en plena carrera */
 for(const k of["log","boulder","stump","vine","fosil"])window.drKitPieza&&window.drKitPieza("o"+C.p+"_"+k,g=>{const a=g.children.find(x=>x.isMesh);if(!a)return;inflada(a.geometry,(k==="fosil"?.018:.05)/a.scale.x,C.p&&k==="vine"?a.scale.x:0);if(!C.p)return;/* sombra = planta del modelo y 60 cm por lado */
  a.geometry.computeBoundingBox();const b=a.geometry.boundingBox;SOM[k==="fosil"?"anky":k]=[(b.max.x-b.min.x)*a.scale.x+1.2,(b.max.z-b.min.z)*a.scale.z+1.2]});
 const im=(g,m,n,o)=>{const x=new T.InstancedMesh(g,m,n);x.frustumCulled=false;x.count=0;x.renderOrder=o;root.add(x);return x};
 SO=im(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:lienzo(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),NS,2);
 MA=im(mata(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),MATAS,0);
 for(let i=0;i<MATAS;i++){const l=i%2?1:-1;mats.push({x:l*(5.95+azar(i)*2),z:i/MATAS*LARGO-8,s:1.5+azar(i+200)*.9,r:azar(i+400)*6.28})}
 /* partículas: aP = posición, aQ = [tamaño en m, opacidad, tipo: 0 polvo, 1 destello, 2 mota] */
 const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(new Float32Array(NP*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute("aQ",new T.BufferAttribute(new Float32Array(NP*3),3).setUsage(T.DynamicDrawUsage));g.setDrawRange(0,0);
 FX=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uE:{value:600},uL:{value:1},uP:{value:new T.Vector3(...C.polvo)},uM:{value:new T.Vector3(...C.mota)}},
  vertexShader:"attribute vec3 aQ;uniform float uE;varying vec2 vQ;void main(){vec3 transformed=position;\n#include <project_vertex>\ngl_PointSize=clamp(aQ.x*uE/max(1.,-mvPosition.z),1.,220.);vQ=aQ.yz;if(aQ.z<.5)gl_Position.z=-.99*gl_Position.w;}",
  fragmentShader:"uniform float uL;uniform vec3 uP,uM;varying vec2 vQ;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);if(vQ.y<.5){float a=(1.-smoothstep(.1,1.,d))*vQ.x;gl_FragColor=vec4(uP*uL*a,a);}else if(vQ.y<1.5){vec2 q=abs(p);float s=max(0.,1.-d)*(.035/(q.x+.035)+.035/(q.y+.035))*vQ.x;gl_FragColor=vec4(vec3(1.,.93,.66)*s,0.);}else{float a=(1.-smoothstep(0.,1.,d));a*=a*vQ.x;gl_FragColor=vec4(uM*a,a*.35);}}"}));
 FX.frustumCulled=false;FX.renderOrder=6;root.add(FX);
 /* contorno: la malla se infla en el teléfono; a lo lejos engorda para no parpadear */
 HM=new T.MeshBasicMaterial({color:C.cont,side:T.BackSide});HM.onBeforeCompile=function(sh,r){T.Material.prototype.onBeforeCompile.call(this,sh,r);
  sh.vertexShader=sh.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/,"attribute vec3 aN;\nvoid main() {").replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed+=aN*clamp(-(modelViewMatrix*vec4(position,1.)).z/15.,.8,2.4);");
  /* fuera de Hornitos el contorno se hunde 1,6 m detrás de su obstáculo (solo en profundidad): así rodea la silueta y no pinta por dentro las escamas, hojas y piedras apiladas */
  if(C.p)sh.vertexShader=sh.vertexShader.replace(/\}\s*$/,"{float zq=mvPosition.z-1.6;gl_Position.z=(projectionMatrix[2][2]*zq+projectionMatrix[3][2])/-zq*gl_Position.w;}\n}")};HM.customProgramCacheKey=()=>"drContorno"+(C.p?1:0)};
/* normales unidas por punto (sin unirlas, el contorno se abre en las aristas); su largo ya es el grosor del contorno */
function inflada(geo,ancho,esc){let g=HG.get(geo);if(g)return g;const P=geo.attributes.position,N=geo.attributes.normal,m=new Map,ks=[],n=P.count,a=new Float32Array(n*3);
 for(let i=0;i<n;i++){const k=Math.round(P.getX(i)*2e3)+","+Math.round(P.getY(i)*2e3)+","+Math.round(P.getZ(i)*2e3);ks.push(k);let v=m.get(k);if(!v)m.set(k,v=[0,0,0]);v[0]+=N.getX(i);v[1]+=N.getY(i);v[2]+=N.getZ(i)}
 for(let i=0;i<n;i++){const v=m.get(ks[i]),l=ancho/(Math.hypot(v[0],v[1],v[2])||1);a[i*3]=v[0]*l;a[i*3+1]=v[1]*l;a[i*3+2]=v[2]*l}
 g=new T.BufferGeometry;g.setAttribute("position",P);g.setAttribute("aN",new T.BufferAttribute(a,3));g.setIndex(esc?gruesos(geo,ks,esc):geo.index);g.boundingSphere=geo.boundingSphere;HG.set(geo,g);return g}
const PI=new WeakMap;/* piel de este mundo en cada obstáculo: un mismo obstáculo guarda la de varios mundos y solo una está a la vista */
/* arcos: lo delgado que cuelga (raíces, cristales, helechos) no lleva contorno, porque taparía el hueco. Se separa el modelo en piezas sueltas y se quitan las de menos de unos 12 cm de grosor (volumen / superficie) */
function gruesos(geo,ks,esc){const I=geo.index,P=geo.attributes.position,id=new Map,pa=[],raiz=a=>{while(pa[a]!==a)a=pa[a]=pa[pa[a]];return a},v=ks.map(k=>{let i=id.get(k);if(i===undefined){id.set(k,i=pa.length);pa.push(i)}return i});
 for(let i=0;i<I.count;i+=3){const a=raiz(v[I.getX(i)]);pa[raiz(v[I.getX(i+1)])]=a;pa[raiz(v[I.getX(i+2)])]=a}
 const V=new Map,a=new T.Vector3,b=new T.Vector3,c=new T.Vector3,o=new T.Vector3,out=[];for(let i=0;i<I.count;i+=3){const q=raiz(v[I.getX(i)]);let m=V.get(q);a.fromBufferAttribute(P,I.getX(i));if(!m)V.set(q,m={o:a.clone(),v:0,s:0});a.sub(m.o);b.fromBufferAttribute(P,I.getX(i+1)).sub(m.o);c.fromBufferAttribute(P,I.getX(i+2)).sub(m.o);
  m.v+=o.crossVectors(b,c).dot(a)/6;m.s+=o.crossVectors(b.sub(a),c.sub(a)).length()/2}
 for(let i=0;i<I.count;i+=3){const m=V.get(raiz(v[I.getX(i)]));if(Math.abs(m.v)*esc>.03*m.s)out.push(I.getX(i),I.getX(i+1),I.getX(i+2))}return out.length?new T.BufferAttribute(new(P.count<65536?Uint16Array:Uint32Array)(out),1):geo.index}
function contorno(o){let s=PI.get(o);if(!s||s.parent!==o.m||!s.visible){s=o.m.children.find(c=>c.userData.drSkin&&c.visible);if(!s)return;PI.set(o,s)}const v=s.userData.vars&&s.userData.vars[C.p];if(!v)return;
 let h=v.userData.cont;if(!h){const a=v.children.find(x=>x.isMesh);if(!a)return;h=new T.Mesh(inflada(a.geometry,(s.userData.drSkin==='fosil'?.018:.05)/a.scale.x,C.p&&s.userData.drSkin==='vine'?a.scale.x:0),HM);h.position.copy(a.position);h.quaternion.copy(a.quaternion);h.scale.copy(a.scale);v.add(h);v.userData.cont=h}
 h.visible=D.nivel>0&&o.m.position.z<75}
/* se llama justo antes de dibujar; g = juego, R = dibujante, c = cámara */
D.dibuja=(g,R,c)=>D.place(g,R.getDrawingBufferSize(V2||(V2=new T.Vector2())).y/(2*Math.tan(c.fov*Math.PI/360)));
D.place=(g,escala)=>{const t=performance.now()/1000,B=window.drBossAPI,tam=window.DR_OBJ_BOOST||1;let k=0,n=0;
 const som=(x,z,w,l)=>{if(k>=NS)return;O.position.set(x,.055,z);O.rotation.set(0,0,0);O.scale.set(w,1,l);O.updateMatrix();SO.setMatrixAt(k++,O.matrix)};
 const pos=FX.geometry.attributes.position,q=FX.geometry.attributes.aQ,pt=(x,y,z,s,a,tp)=>{if(n>=NP)return;pos.setXYZ(n,x,y,z);q.setXYZ(n++,s,a,tp)};
 for(const d of polvo)if(d.v>0){const a=1-d.v;pt(d.x,d.y,d.z,d.s*(1+a*2.4),.34*Math.min(1,d.v*1.6),0)}
 if(B&&g.state==="play"){const e=1/(1+B.py()*.55),b=g.spI?1.35:1;som(B.px(),.05,1.5*e*b,1.25*e*b*b)}
 for(const key in SOM){const S=SOM[key],piel=PIEL.includes(key);for(const o of g.pools[key]||[]){const m=o.m;if(!o.on||!m.visible)continue;const p=m.position;if(p.z<-7||p.z>90)continue;
  if(piel){som(p.x+.12,p.z-.4,S[0]*tam,S[1]*tam);contorno(o);
   if(D.nivel>1&&key!=="anky"&&p.z<42)for(let i=0;i<4;i++){const f=o._mota||(o._mota=1+rn()*50),a=(t*(.38+.1*i)+azar(f+i))%1,x=(azar(f+i*3)-.5)*S[0]*.6;pt(p.x+x+Math.sin(a*6+i)*.14,(key==="vine"?2.6:.7)+a*2.1,p.z+(azar(f+i*7)-.5)*.8,.17*(1-a*.5),(1-a)*Math.min(1,a*8),2)}}
  else{const e=1/(1+Math.max(0,p.y-.8)*.4);som(p.x+.08,p.z+.1,S[0]*e,S[1]*e);
   if(D.nivel>0&&p.z<40){const f=o._mota||(o._mota=1+rn()*50),a=(t*.55+azar(f))%1;if(a<.3)pt(p.x-.24,p.y+(key==="egg"?.45:.35),p.z-.35,1.15,Math.sin(a/.3*Math.PI),1)}}}}
 SO.count=k;SO.instanceMatrix.needsUpdate=true;FX.geometry.setDrawRange(0,n);FX.visible=n>0;pos.needsUpdate=q.needsUpdate=true;FX.material.uniforms.uE.value=escala;{const c=g.sc.background;if(c&&c.isColor)FX.material.uniforms.uL.value=Math.max(.22,Math.min(1,(c.r+c.g+c.b)/2))}/* de noche el polvo también se oscurece */
 const dlw=window.drDLW||0;k=0;if(D.nivel>1)for(const m of mats){const x=m.x+(m.x>0?dlw:-dlw);const e=Math.min(1,(LEJOS-m.z)/9)*m.s;if(e<=0||m.z<-7)continue;O.position.set(x,D.suelo(x,m.z)-.02,m.z);O.rotation.set(0,m.r,0);O.scale.setScalar(e);O.updateMatrix();MA.setMatrixAt(k++,O.matrix)}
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
}
})();
