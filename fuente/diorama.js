/* Diorama 3D vivo del inicio (modo "3D en vivo").
   El paisaje (terreno, acantilados, volcán, montañas, palmeras, araucarias, selva, rocas, helechos, nubes) se arma en
   Blender con luz y sombras horneadas (fuente/blender/build.py → diorama.glb, en <script id="drDioGLB">).
   Encima, en vivo: cielo, agua del lago, cascadas con espuma y neblina, humo y chispas del volcán, lava que brilla,
   pasto y helechos al viento, palmeras que se mecen, nubes que avanzan, luciérnagas, y Alan (el GLB del juego,
   #drChi_alan) con su animación "cheer" alternada con una pose de descanso.
   window.DR_DIO(THREE) → {scene,camera,update(t,dt,W,H),dispose()} */
window.DR_DIO=function(T){
"use strict";
const scene=new T.Scene(),disp=[];const keep=o=>(disp.push(o),o);
const FOG=new T.Color(0xf3d6b0);scene.fog=new T.Fog(FOG,45,170);
const camera=new T.PerspectiveCamera(42,.5625,.1,400);
const U={uT:{value:0}};
const rnd=(()=>{let s=1234567;return()=>(s=(s*16807)%2147483647)/2147483647})();
const R=(a,b)=>a+(b-a)*rnd();
const hsh=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hsh(i,j)*(1-u)+hsh(i+1,j)*u)*(1-v)+(hsh(i,j+1)*(1-u)+hsh(i+1,j+1)*u)*v};
const fbm=(x,y)=>vn(x,y)*.5+vn(x*2.1,y*2.1)*.27+vn(x*4.3,y*4.3)*.15+vn(x*8.7,y*8.7)*.08;
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const M=(c,o)=>keep(new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:0},o||{})));
const GLSLN="float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return vn(p)*.5+vn(p*2.03)*.27+vn(p*4.1)*.15+vn(p*8.3)*.08;}";
/* viento: desplaza vértices de follaje según su altura sobre la base (atributo implícito por posición local) */
function windy(mat,amp,freq,base){mat.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader="uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>",
 "#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 wp0=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;\n#else\nvec3 wp0=vec3(0.);\n#endif\nfloat hh=max(0.,position.y-("+base.toFixed(3)+"));float ph=wp0.x*.37+wp0.z*.21;transformed.x+=sin(uT*"+freq.toFixed(3)+"+ph+position.z*.6)*hh*hh*"+amp.toFixed(4)+";transformed.z+=cos(uT*"+(freq*.8).toFixed(3)+"+ph*1.3)*hh*hh*"+(amp*.6).toFixed(4)+";")};mat.customProgramCacheKey=()=>"w"+amp+freq+base;return mat}

/* ---------------- cielo ---------------- */
{const g=keep(new T.SphereGeometry(300,32,16)),m=keep(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uT:U.uT},
 vertexShader:"varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9999;}",
 fragmentShader:"varying vec3 vP;void main(){float y=vP.y;vec3 hz=vec3(1.,.80,.55),mid=vec3(.99,.76,.55),top=vec3(.62,.72,.84);vec3 c=mix(hz,mid,smoothstep(0.,.12,y));c=mix(c,top,smoothstep(.12,.6,y));vec3 sd=normalize(vec3(-.55,.32,-1.));float s=max(0.,dot(vP,sd));c+=vec3(1.,.82,.55)*(pow(s,8.)*.35+pow(s,200.)*1.2);c=mix(c,vec3(.98,.86,.70),smoothstep(.05,-.05,y));gl_FragColor=vec4(c,1.);\n#if defined( TONE_MAPPING )\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif\n#include <colorspace_fragment>\n}"}));
 const sky=new T.Mesh(g,m);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky)}

/* ---------------- luces ---------------- */
const hemi=new T.HemisphereLight(0xfff1dc,0x5a6a32,.95);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe0b0,2.4);sun.position.set(-10,16,16);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
{const c=sun.shadow.camera;c.left=-5;c.right=5;c.top=5;c.bottom=-3;c.near=1;c.far=60;}sun.shadow.bias=-.0008;sun.shadow.normalBias=.02;sun.target.position.set(0,0,3);scene.add(sun,sun.target);
const rim=new T.DirectionalLight(0xffd6a0,1.1);rim.position.set(7,6,-10);scene.add(rim);

/* ---------------- terreno: orilla, lago tallado y acantilados ---------------- */
const WL=-.55;/* nivel del agua */
function H(x,z){
 const n=fbm(x*.12+3,z*.12+7);
 let top=2.6+n*1.4+Math.max(0,-z-26)*.08;/* meseta de la selva */
 const ex=(x-.6)/(6.4+fbm(z*.15,1)*1.6+Math.max(0,-z-8)*.3),ez=(z+11.5)/(9.4+fbm(x*.15,2)*1.4),e=Math.sqrt(ex*ex+ez*ez);
 const lake=1-sm(.82,1.0,e);/* borde abrupto = acantilado */
 let h=mix(top,-1.7+n*.4,lake);
 /* isla de la derecha */
 const di=Math.hypot((x-3.6)/1.9,(z+11.2)/1.5);h=Math.max(h,mix(-1.6,.05+n*.3,1-sm(.55,1.,di)));
 /* orilla delantera suave donde está Alan */
 const near=sm(-4.2,-2.2,z),shore=Math.min(0,(z+2.6)*.42)+fbm(x*.5,z*.5)*.12-.06;
 h=mix(h,Math.max(shore,-1.6),near*(1-sm(9,14,Math.abs(x))));
 if(z>3.6)h=mix(h,0,sm(3.6,4.4,z));
 return h}
/* ---------------- agua del lago ---------------- */
const FALLS=[[-5.0,-11.0],[1.8,-20.0],[4.4,-19.6]];/* bases de las cascadas (x,z) */
{const g=keep(new T.PlaneGeometry(60,30,1,1));g.rotateX(-Math.PI/2);g.translate(0,0,-4);
 const m=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT,uSun:{value:new T.Vector3(-.5,.35,-1).normalize()},uF:{value:FALLS.map(f=>new T.Vector2(f[0],f[1]))},fogColor:{value:FOG},fogNear:{value:45},fogFar:{value:170}},
  vertexShader:"varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
  fragmentShader:"uniform float uT;uniform vec3 uSun;uniform vec2 uF[3];uniform vec3 fogColor;uniform float fogNear,fogFar;varying vec3 vW;"+GLSLN+
  "void main(){vec2 p=vW.xz;float e=.15;vec2 q1=p*.9+vec2(uT*.18,uT*.11),q2=p*1.7-vec2(uT*.13,-uT*.2);float hA=fb(q1)+fb(q2)*.6;float hx=fb(q1+vec2(e,0.))+fb(q2+vec2(e,0.))*.6,hz=fb(q1+vec2(0.,e))+fb(q2+vec2(0.,e))*.6;"+
  "float foam=0.;for(int i=0;i<3;i++){float d=length(p-uF[i]);float r=sin(d*5.-uT*3.)*.5+.5;hA+=r*.3*exp(-d*.7);foam+=exp(-d*1.4)*(.55+.45*fb(p*3.+uT*vec2(.6,-.4)))+exp(-d*.6)*smoothstep(.6,.95,r)*.25;}"+
  "vec3 n=normalize(vec3((hA-hx)*2.2,1.,(hA-hz)*2.2));vec3 v=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(n,v),0.),5.)*.55+.04;"+
  "vec3 deep=vec3(.05,.38,.45),shal=vec3(.25,.70,.70),sky=vec3(.98,.86,.70);float sh=smoothstep(-2.,2.5,vW.z)*.5+fb(p*.25)*.4;vec3 c=mix(deep,shal,sh);c=mix(c,sky,fr);c=mix(c,vec3(.36,.26,.17),smoothstep(-13.,-18.,vW.z)*.45);c=mix(c,vec3(.26,.34,.16),smoothstep(-2.8,-6.,abs(vW.x-.6)*-1.)*.0);"+
  "vec3 hv=normalize(uSun+v);c+=vec3(1.,.9,.7)*pow(max(dot(n,hv),0.),220.)*2.5;float sp=smoothstep(.72,.9,fb(p*6.+n.xz*4.+uT*.3));c+=sp*.10;c=mix(c,vec3(.96,.98,1.),clamp(foam,0.,.9));"+
  "float d=length(vW-cameraPosition);c=mix(c,fogColor,smoothstep(fogNear,fogFar,d));gl_FragColor=vec4(c,.9);\n#if defined( TONE_MAPPING )\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif\n#include <colorspace_fragment>\n}"}));
 const w=new T.Mesh(g,m);w.position.set(0,WL,-10);w.renderOrder=2;scene.add(w)}

/* ---------------- cascadas ---------------- */
const fallMat=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uT:U.uT},
 vertexShader:"varying vec2 vUv;varying float vS;attribute float sp;void main(){vUv=uv;vS=sp;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:"uniform float uT;varying vec2 vUv;varying float vS;"+GLSLN+"void main(){float y=vUv.y;float sx=vUv.x;float st=fb(vec2(sx*14.+vS*7.,y*2.2+uT*2.6*(1.+vS*.2)))*.7+fb(vec2(sx*36.,y*5.+uT*4.))*.4;float edge=smoothstep(0.,.18,sx)*smoothstep(1.,.82,sx);vec3 c=mix(vec3(.55,.82,.88),vec3(1.),smoothstep(.35,.8,st));c=mix(c,vec3(1.),smoothstep(.25,0.,y)*.8);float a=edge*(.62+.38*smoothstep(.3,.7,st));a*=smoothstep(1.,.93,y);gl_FragColor=vec4(c,a);\n#if defined( TONE_MAPPING )\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif\n#include <colorspace_fragment>\n}"}));
function waterfall(x0,z0,wid,bulge,seed){/* lámina que cae pegada a la pared del acantilado, desde el borde hasta el agua */
 let zt=z0,top=WL;for(let k=0;k<80;k++){const hh=H(x0,zt-.1);if(hh<top-.02&&top>1)break;top=Math.max(top,hh);zt-=.1}
 const sy=24,sx=8,pos=[],uv=[],sp=[],idx=[];const hgt=top-WL;
 for(let j=0;j<=sy;j++){const v=j/sy,y=top-hgt*v;let zf=z0;while(H(x0,zf)<y&&zf>z0-12)zf-=.05;const out=bulge*Math.sqrt(v)+.18;
  for(let i=0;i<=sx;i++){const u=i/sx;pos.push(x0+(u-.5)*wid*(1+v*.3),y,zf+out);uv.push(u,1-v);sp.push(seed)}}
 for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){const a=j*(sx+1)+i,b=a+1,c=a+sx+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=keep(new T.BufferGeometry());g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("sp",new T.Float32BufferAttribute(sp,1));g.setIndex(idx);
 const m=new T.Mesh(g,fallMat);m.renderOrder=3;scene.add(m);
 /* lengua de agua sobre el borde */const lip=new T.Mesh(keep(new T.PlaneGeometry(wid*.95,.8)),fallMat);lip.rotation.x=-Math.PI/2+.25;let zf=z0;while(H(x0,zf)<top-.05&&zf>z0-12)zf-=.05;lip.position.set(x0,top+.03,zf-.35);scene.add(lip)}
for(const[f,w,b,sd]of[[0,1.2,.35,0],[1,1.1,.3,1],[2,.9,.3,2]]){const[x,z]=FALLS[f];waterfall(x,z,w,b,sd)}

/* ---------------- partículas: neblina de cascadas, humo del volcán (quads mirando a cámara) ---------------- */
function softQuads(n,init,vs,fs,blend){const g=keep(new T.InstancedBufferGeometry());const b=keep(new T.PlaneGeometry(1,1));g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.uv=b.attributes.uv;
 const a=new Float32Array(n*4),c=new Float32Array(n*4);for(let i=0;i<n;i++)init(i,a,c);g.setAttribute("aP",new T.InstancedBufferAttribute(a,4));g.setAttribute("aQ",new T.InstancedBufferAttribute(c,4));g.instanceCount=n;
 const m=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:blend||T.NormalBlending,uniforms:{uT:U.uT,fogColor:{value:FOG}},
  vertexShader:"uniform float uT;attribute vec4 aP,aQ;varying vec2 vUv;varying float vA;varying vec3 vC;"+vs,fragmentShader:"uniform vec3 fogColor;varying vec2 vUv;varying float vA;varying vec3 vC;"+GLSLN+fs}));
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;scene.add(o);return o}
const BILL="vec4 mv=viewMatrix*vec4(ctr,1.);mv.xy+=position.xy*sz;gl_Position=projectionMatrix*mv;vUv=uv;";
/* neblina y espuma al pie de cada cascada */
softQuads(54,(i,a,c)=>{const f=FALLS[i%3];a[i*4]=f[0]+R(-.6,.6);a[i*4+1]=WL+.05;a[i*4+2]=f[1]+R(-.2,.5);a[i*4+3]=R(0,10);c[i*4]=R(.5,1.1);c[i*4+1]=R(.8,1.3)},
 "void main(){float l=fract(uT*.35*aQ.y+aP.w);vec3 ctr=aP.xyz+vec3(sin(aP.w*3.)*l*.8,l*1.4,l*.6);float sz=aQ.x*(.6+l*1.6);"+BILL+"vA=sin(l*3.1416)*.55;vC=vec3(1.);}",
 "void main(){float d=length(vUv-.5)*2.;float n=fb(vUv*3.+vA*7.);float a=smoothstep(1.,.2,d)*(.55+.45*n)*vA;gl_FragColor=vec4(vC,a);}");
/* humo del volcán */
const VOL=new T.Vector3(-17,-2,-88),VH=24;/* igual que en build.py */
softQuads(40,(i,a,c)=>{a[i*4]=VOL.x;a[i*4+1]=VOL.y+VH-.8;a[i*4+2]=VOL.z;a[i*4+3]=i/40;c[i*4]=R(0,6.3);c[i*4+1]=R(.8,1.2)},
 "void main(){float l=fract(uT*.025+aP.w);vec3 ctr=aP.xyz+vec3(l*l*26.+sin(aQ.x+l*4.)*2.,l*30.,sin(aQ.x)*2.*l);float sz=(3.+l*20.)*aQ.y;"+BILL+"vA=smoothstep(0.,.08,l)*smoothstep(1.,.55,l);vC=mix(vec3(.55,.50,.48),vec3(.93,.86,.80),smoothstep(0.,.5,l));}",
 "void main(){float d=length(vUv-.5)*2.;float n=fb(vUv*2.5+vC.r*3.);float a=smoothstep(1.,.25,d+n*.35-.1)*vA*.8;vec3 c=vC*(.8+.3*n);c=mix(c,fogColor,.35);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}");
/* chispas y brillo de lava */
softQuads(18,(i,a,c)=>{a[i*4]=VOL.x+R(-.6,.6);a[i*4+1]=VOL.y+VH-.4;a[i*4+2]=VOL.z;a[i*4+3]=R(0,1);c[i*4]=R(-1,1);c[i*4+1]=R(.7,1.3)},
 "void main(){float l=fract(uT*.4*aQ.y+aP.w);vec3 ctr=aP.xyz+vec3(aQ.x*l*3.,l*5.-l*l*6.,0.);float sz=.6+.5*(1.-l);"+BILL+"vA=1.-l;vC=vec3(1.,.55,.15);}",
 "void main(){float d=length(vUv-.5)*2.;gl_FragColor=vec4(vC*vA*smoothstep(1.,0.,d)*1.6,1.);}",T.AdditiveBlending);
/* luciérnagas y polen cerca de la cámara */
softQuads(60,(i,a,c)=>{a[i*4]=R(-6,6);a[i*4+1]=R(.2,3.2);a[i*4+2]=R(-8,4.5);a[i*4+3]=R(0,6.3);c[i*4]=R(.5,1.5)},
 "void main(){vec3 ctr=aP.xyz+vec3(sin(uT*.4*aQ.x+aP.w)*.6,sin(uT*.3+aP.w*1.7)*.4,cos(uT*.35+aP.w)*.5);float sz=.07*aQ.x;"+BILL+"vA=.5+.5*sin(uT*1.8*aQ.x+aP.w*3.);vC=vec3(1.,.93,.5);}",
 "void main(){float d=length(vUv-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(vC*a*a*vA*1.4,1.);}",T.AdditiveBlending);

{/* césped: hojitas instanciadas en la orilla */const b=keep(new T.BufferGeometry());b.setAttribute("position",new T.Float32BufferAttribute([-.018,0,0,.018,0,0,0,.09,.01],3));b.setAttribute("color",new T.Float32BufferAttribute([.22,.36,.10,.22,.36,.10,.40,.55,.20],3));b.computeVertexNormals();
 const n=5000,im=new T.InstancedMesh(b,windy(keep(new T.MeshBasicMaterial({color:0x6f9a34,side:T.DoubleSide})),1.6,2.4,0),n);const m4=new T.Matrix4(),q=new T.Quaternion();let k=0;
 for(let i=0;i<15000&&k<n;i++){const x=R(-7,7),z=R(-3,5);const y=H(x,z);if(y<WL+.15)continue;const s=R(.6,1.4);m4.compose(new T.Vector3(x,y-.02,z),q.setFromEuler(new T.Euler(R(-.3,.3),R(0,6),R(-.3,.3))),new T.Vector3(s,s*R(.7,1.3),s));im.setMatrixAt(k++,m4)}
 im.count=k;scene.add(im);
 /* flores */const fgm=keep(new T.SphereGeometry(.035,6,4));const fn=90,fl=new T.InstancedMesh(fgm,M(0xffffff,{roughness:.6}),fn);const pal=[0xffffff,0xffd23a,0xff8a3a,0xff6aa0];const c=new T.Color();k=0;
 for(let i=0;i<500&&k<fn;i++){const x=R(-6,6),z=R(-1.5,4.8);const y=H(x,z);if(Math.abs(x)<.6&&Math.abs(z-3.1)<.6)continue;m4.compose(new T.Vector3(x,y+R(.06,.16),z),q,new T.Vector3(1,.6,1));fl.setMatrixAt(k,m4);fl.setColorAt(k,c.set(pal[k%4]));k++}fl.count=k;scene.add(fl)}
/* rocas */

/* ---------------- paisaje horneado en Blender ---------------- */
const b64=id=>{const e=document.getElementById(id);if(!e)return null;const s=atob(e.textContent.trim()),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer};
const LD=window.GLTFLoaderLocal||window.DR_GLTFLoader;const crowns=[],clouds=[],lavaM=[];let ready=0;
const fernMat=windy(keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),.10,2.2,0);
function setup(g){g.scene.traverse(o=>{if(!o.isMesh)return;const om=o.material,n=o.name||"",pn=(o.parent&&o.parent.name)||"";const nm=n+" "+pn;
  if(/lava/.test(nm)){const m=keep(new T.MeshBasicMaterial({color:0xff7a20,fog:false}));lavaM.push(m);o.material=m;return}
  if(/helecho/.test(nm)){o.material=fernMat;return}
  const m=keep(new T.MeshBasicMaterial({map:om.map||null,vertexColors:!!o.geometry.attributes.color,side:T.DoubleSide}));if(m.map){m.map.anisotropy=8;m.map.colorSpace=T.SRGBColorSpace}o.material=m;om.dispose&&om.dispose()});
 g.scene.traverse(o=>{const n=o.name||"";if(/^copa_/.test(n))crowns.push({o,p:R(0,6),r0:o.rotation.clone()});if(/^nube_/.test(n))clouds.push({o,v:R(.5,1.2)})});
 scene.add(g.scene);ready|=1}
{const buf=b64("drDioGLB");if(buf&&LD){try{new LD().parse(buf,"",setup,e=>console.warn("DIO glb",e))}catch(e){console.warn("DIO glb",e)}}}
/* brillo del cráter */
softQuads(1,(i,a,c)=>{a[0]=VOL.x;a[1]=VOL.y+VH+.5;a[2]=VOL.z;},"void main(){vec3 ctr=aP.xyz;float sz=16.;"+BILL+"vA=.55+.15*sin(uT*2.3);vC=vec3(1.,.5,.15);}","void main(){float d=length(vUv-.5)*2.;gl_FragColor=vec4(vC*vA*pow(max(0.,1.-d),2.),1.);}",T.AdditiveBlending);

/* ---------------- Alan: el GLB del juego ---------------- */
const AZ=2.9,alan=new T.Group();alan.position.set(0,H(0,AZ),AZ);scene.add(alan);let mixer=null,acts=null;
{const buf=b64("drChi_alan");if(buf&&LD){try{new LD().parse(buf,"",g=>{const o=g.scene;o.traverse(c=>{if(c.isMesh){c.castShadow=true;c.frustumCulled=false;if(c.material){c.material.side=T.FrontSide}}});
  const b=new T.Box3().setFromObject(o),sz=b.getSize(new T.Vector3());const s=2.55/Math.max(sz.y,.01);o.scale.setScalar(s);o.position.y=-b.min.y*s;alan.add(o);
  mixer=new T.AnimationMixer(o);const A=n=>{const c=g.animations.find(a=>a.name===n);return c?mixer.clipAction(c):null};
  const ch=A("cheer"),rs=A("jump_down");acts={ch,rs};if(rs){rs.play();rs.time=3.6;rs.timeScale=0;rs.setEffectiveWeight(0)}if(ch){ch.setLoop(T.LoopRepeat);ch.play();ch.timeScale=.85}ready|=2},e=>console.warn("DIO alan",e))}catch(e){console.warn("DIO alan",e)}}}
/* sombra real de Alan sobre el pasto (el paisaje no recibe luz en vivo) */
{const s=new T.Mesh(keep(new T.PlaneGeometry(4,4)),keep(new T.ShadowMaterial({opacity:.32})));s.rotation.x=-Math.PI/2;s.position.set(0,H(0,AZ)+.02,AZ);s.receiveShadow=true;scene.add(s)}
let cyc=0;
function animAlan(dt,t){if(!mixer||!acts)return;cyc+=dt;const L=acts.ch?acts.ch.getClip().duration/acts.ch.timeScale:12,P=L+4.5,c=cyc%P;
 /* ciclo: saluda (cheer completo) y descansa unos segundos */
 const rest=c>L-.6?Math.min(1,(c-(L-.6))/.6)*(c<P-.6?1:Math.max(0,(P-c)/.6)):0;
 if(acts.ch){acts.ch.setEffectiveWeight(1-rest);if(c<dt*1.5)acts.ch.time=0}if(acts.rs)acts.rs.setEffectiveWeight(rest);
 mixer.update(dt);alan.rotation.y=Math.sin(t*.25)*.12}

/* ---------------- encuadre ---------------- */
const look=new T.Vector3();
function update(t,dt,W,Hh){U.uT.value=t;
 for(const c of clouds){c.o.position.x+=c.v*dt;if(c.o.position.x>110)c.o.position.x=-110}
 for(const s of crowns){s.o.rotation.z=s.r0.z+Math.sin(t*.9+s.p)*.05;s.o.rotation.x=s.r0.x+Math.cos(t*.7+s.p)*.03}
 const lv=1.25+.25*Math.sin(t*2.);for(const m of lavaM)m.color.setRGB(1*lv,.42*lv,.1*lv);
 animAlan(dt,t);
 const ar=W/Hh;camera.aspect=ar;const k=Math.min(1,ar/.5625);camera.fov=ar<1?44:34;
 const d=ar<1?7.4/Math.min(1,k*1.05):7;
 camera.position.set(Math.sin(t*.13)*.25,3.9+Math.sin(t*.17)*.06,AZ+d);look.set(Math.sin(t*.13)*.1,-.1,AZ-9);camera.lookAt(look);
 camera.updateProjectionMatrix()}
function dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});for(const d of disp){try{d.dispose()}catch(e){}}}
return{scene,camera,update,dispose,alan,ready:()=>ready};
};
