/* Diorama 3D vivo del inicio (modo "3D en vivo"): volcán con humo y lava, lago con agua animada, cascadas reales,
   nubes que avanzan, palmeras y araucarias al viento, luciérnagas y Alan modelado a partir de la imagen de referencia,
   con animación de espera (respira, mira, parpadea, saluda). Todo procedural: no usa imágenes ni modelos externos.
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
{const W=96,D=66,sx=170,sz=110,g=keep(new T.PlaneGeometry(W,D,sx,sz));g.rotateX(-Math.PI/2);g.translate(0,0,-D/2+5);
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,z>4.99?0:H(x,z))}
 g.computeVertexNormals();const nr=g.attributes.normal,col=new Float32Array(p.count*3),c=new T.Color();
 const grass=new T.Color(0x7fae3c),grass2=new T.Color(0x5e8f2a),rock=new T.Color(0xa86f45),rock2=new T.Color(0x7c5134),sand=new T.Color(0xc7a46e),wet=new T.Color(0x5d4a35);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=nr.getY(i),n=fbm(x*.3,z*.3);
  c.copy(grass).lerp(grass2,n);const steep=1-sm(.55,.82,ny);
  const rk=rock.clone().lerp(rock2,fbm(x*.8+y*1.3,z*.4+y*1.1));rk.offsetHSL(0,0,(Math.sin(y*6+n*5)*.04));c.lerp(rk,steep);
  if(y<WL+.35&&y>WL-.6)c.lerp(sand,(1-steep)*.6);if(y<WL-.1)c.lerp(wet,sm(WL-.1,WL-.9,y));
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 g.setAttribute("color",new T.BufferAttribute(col,3));
 const m=M(0xffffff,{vertexColors:true,roughness:.95});m.onBeforeCompile=sh=>{sh.vertexShader="varying vec3 vWp;varying vec3 vWn;\n"+sh.vertexShader.replace("#include <worldpos_vertex>","#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vWn=normal;");
  sh.fragmentShader="varying vec3 vWp;varying vec3 vWn;\n"+GLSLN+"\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nfloat stp=1.-smoothstep(.5,.85,vWn.y);float strata=fb(vec2((vWp.x+vWp.z)*.35,vWp.y*3.5))*.9+fb(vec2((vWp.x-vWp.z)*1.5,vWp.y*9.))*.4;vec3 rk=mix(vec3(.34,.19,.10),vec3(.66,.40,.23),smoothstep(.3,.9,strata));float crev=fb(vec2((vWp.x+vWp.z*.7)*2.6,vWp.y*.9));rk*=mix(.55,1.05,smoothstep(.25,.55,crev));float moss=smoothstep(.55,.75,fb(vWp.xz*.6+vWp.y*.8))*smoothstep(.3,.6,vWn.y+.25);rk=mix(rk,vec3(.30,.46,.16),moss*.7);rk*=.8+.35*fb(vWp.xz*2.+vWp.y);diffuseColor.rgb=mix(diffuseColor.rgb,rk,stp*.85);float gn=fb(vWp.xz*1.3);diffuseColor.rgb*=mix(1.,.85+.3*gn,1.-stp);")};
 m.customProgramCacheKey=()=>"terr";const t=new T.Mesh(g,m);t.receiveShadow=true;scene.add(t)}
/* corte del diorama: tierra con raíces bajo la orilla (como la referencia) */
{const cv=document.createElement("canvas");cv.width=512;cv.height=256;const x=cv.getContext("2d");
 const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,"#4a2e1a");gr.addColorStop(1,"#2e1c10");x.fillStyle=gr;x.fillRect(0,0,512,256);
 for(let i=0;i<900;i++){x.fillStyle="rgba("+(60+R(0,40)|0)+","+(38+R(0,25)|0)+","+(20+R(0,15)|0)+","+R(.2,.6)+")";const r=R(1,5);x.beginPath();x.ellipse(R(0,512),R(0,256),r,r*R(.4,1),R(0,3),0,7);x.fill()}
 x.strokeStyle="rgba(25,14,6,.75)";x.lineCap="round";for(let i=0;i<26;i++){x.lineWidth=R(1.5,4);x.beginPath();let px=R(0,512),py=R(10,240);x.moveTo(px,py);for(let k=0;k<5;k++){px+=R(-40,40);py+=R(-6,14);x.lineTo(px,py)}x.stroke()}
 x.fillStyle="#3f6e22";x.beginPath();x.moveTo(0,0);for(let i=0;i<=64;i++)x.lineTo(i*8,10+Math.sin(i*1.7)*4+R(0,6));x.lineTo(512,0);x.fill();
 const tx=keep(new T.CanvasTexture(cv));tx.colorSpace=T.SRGBColorSpace;tx.wrapS=T.RepeatWrapping;tx.repeat.set(4,1);tx.anisotropy=8;
 const f=new T.Mesh(keep(new T.PlaneGeometry(60,6)),M(0xffffff,{map:tx,roughness:1}));f.position.set(0,-3,5);scene.add(f)}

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
const VOL=new T.Vector3(-17,-2,-88),VH=24;
softQuads(40,(i,a,c)=>{a[i*4]=VOL.x;a[i*4+1]=VH-.8;a[i*4+2]=VOL.z;a[i*4+3]=i/40;c[i*4]=R(0,6.3);c[i*4+1]=R(.8,1.2)},
 "void main(){float l=fract(uT*.025+aP.w);vec3 ctr=aP.xyz+vec3(l*l*26.+sin(aQ.x+l*4.)*2.,l*30.,sin(aQ.x)*2.*l);float sz=(3.+l*20.)*aQ.y;"+BILL+"vA=smoothstep(0.,.08,l)*smoothstep(1.,.55,l);vC=mix(vec3(.55,.50,.48),vec3(.93,.86,.80),smoothstep(0.,.5,l));}",
 "void main(){float d=length(vUv-.5)*2.;float n=fb(vUv*2.5+vC.r*3.);float a=smoothstep(1.,.25,d+n*.35-.1)*vA*.8;vec3 c=vC*(.8+.3*n);c=mix(c,fogColor,.35);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}");
/* chispas y brillo de lava */
softQuads(18,(i,a,c)=>{a[i*4]=VOL.x+R(-.6,.6);a[i*4+1]=VH-.4;a[i*4+2]=VOL.z;a[i*4+3]=R(0,1);c[i*4]=R(-1,1);c[i*4+1]=R(.7,1.3)},
 "void main(){float l=fract(uT*.4*aQ.y+aP.w);vec3 ctr=aP.xyz+vec3(aQ.x*l*3.,l*5.-l*l*6.,0.);float sz=.6+.5*(1.-l);"+BILL+"vA=1.-l;vC=vec3(1.,.55,.15);}",
 "void main(){float d=length(vUv-.5)*2.;gl_FragColor=vec4(vC*vA*smoothstep(1.,0.,d)*1.6,1.);}",T.AdditiveBlending);
/* luciérnagas y polen cerca de la cámara */
softQuads(60,(i,a,c)=>{a[i*4]=R(-6,6);a[i*4+1]=R(.2,3.2);a[i*4+2]=R(-8,4.5);a[i*4+3]=R(0,6.3);c[i*4]=R(.5,1.5)},
 "void main(){vec3 ctr=aP.xyz+vec3(sin(uT*.4*aQ.x+aP.w)*.6,sin(uT*.3+aP.w*1.7)*.4,cos(uT*.35+aP.w)*.5);float sz=.07*aQ.x;"+BILL+"vA=.5+.5*sin(uT*1.8*aQ.x+aP.w*3.);vC=vec3(1.,.93,.5);}",
 "void main(){float d=length(vUv-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(vC*a*a*vA*1.4,1.);}",T.AdditiveBlending);

/* ---------------- volcán y montañas ---------------- */
{const prof=[];for(let i=0;i<=24;i++){const t=i/24;prof.push(new T.Vector2(mix(26,2.6,Math.pow(t,.8)),t*VH))}prof.push(new T.Vector2(1.6,VH-1.2));
 const g=keep(new T.LatheGeometry(prof,48));const p=g.attributes.position,col=new Float32Array(p.count*3),c=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+(fbm(a*3,y*.2)-.5)*.35*(1-y/VH*.5);p.setX(i,x*k);p.setZ(i,z*k);p.setY(i,y+(fbm(a*5,1)-.5)*1.2*(y/VH));
  c.set(0x8a5a40).lerp(new T.Color(0x5a3a2a),y/VH);const lava=Math.max(0,Math.sin(a*3+1.3))>.93&&y>VH*.55?1:0;if(lava)c.set(0xff7a20);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 g.computeVertexNormals();g.setAttribute("color",new T.BufferAttribute(col,3));
 const m=M(0xffffff,{vertexColors:true,roughness:1});m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader="varying vec3 vCl;\n"+s.vertexShader.replace("#include <color_vertex>","#include <color_vertex>\nvCl=color;");s.fragmentShader="uniform float uT;varying vec3 vCl;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\nfloat lv=step(.9,vCl.r)*step(vCl.b,.3);totalEmissiveRadiance+=vec3(1.,.4,.08)*lv*(1.6+.6*sin(uT*2.+vCl.g*30.));")};
 const v=new T.Mesh(g,m);v.position.copy(VOL);scene.add(v);
 const cr=new T.Mesh(keep(new T.CircleGeometry(2.2,24)),keep(new T.MeshBasicMaterial({color:0xffa040,fog:false})));cr.rotation.x=-Math.PI/2;cr.position.set(VOL.x,VH-.9,VOL.z);scene.add(cr);
 const gl=softQuads(1,(i,a,c)=>{a[0]=VOL.x;a[1]=VH+.5;a[2]=VOL.z;},"void main(){vec3 ctr=aP.xyz;float sz=14.;"+BILL+"vA=.55+.15*sin(uT*2.3);vC=vec3(1.,.5,.15);}","void main(){float d=length(vUv-.5)*2.;gl_FragColor=vec4(vC*vA*pow(max(0.,1.-d),2.),1.);}",T.AdditiveBlending)}
function mountain(x,z,r,h,c){const g=keep(new T.ConeGeometry(r,h,28,8,true));const p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),a=Math.atan2(Z,X);const k=1+(fbm(a*2+x,Y*.1)-.5)*.5;p.setX(i,X*k);p.setZ(i,Z*k);if(Y>h/2-.01)p.setY(i,Y-h*.06)}g.computeVertexNormals();const m=new T.Mesh(g,M(c,{roughness:1,flatShading:false}));m.position.set(x,h/2-1,z);scene.add(m)}
mountain(40,-110,30,30,0xc49a7a);mountain(70,-130,36,40,0xc8a385);mountain(-70,-125,30,26,0xc8a080);mountain(10,-140,40,26,0xcfae90);

/* ---------------- vegetación ---------------- */
const leafMat=windy(M(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.75}),.025,1.6,.0);
function frond(L,w,droop,cA,cB){/* hoja de palmera/helecho: nervio + folíolos */
 const pos=[],col=[],ca=new T.Color(cA),cb=new T.Color(cB),N=16;const P=t=>new T.Vector3(0,Math.sin(t*1.4)*L*.25-droop*t*t*L,t*L);
 for(let k=1;k<N;k++){const t=k/N,p=P(t),d=P(Math.min(1,t+.02)).sub(P(Math.max(0,t-.02))).normalize();const sd=new T.Vector3(1,0,0);const ll=w*Math.sin(t*Math.PI)*(.6+.4*(1-t));
  for(const s of[-1,1]){const tip=p.clone().addScaledVector(sd,s*ll).add(new T.Vector3(0,-ll*.45,ll*.25));const a=p.clone().addScaledVector(d,-L/N*.55),b=p.clone().addScaledVector(d,L/N*.55);
   pos.push(a.x,a.y,a.z,tip.x,tip.y,tip.z,b.x,b.y,b.z);const c1=ca.clone().lerp(cb,t),c2=ca.clone().lerp(cb,.4+t*.6).offsetHSL(0,0,.06);col.push(c1.r,c1.g,c1.b,c2.r,c2.g,c2.b,c1.r,c1.g,c1.b)}}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}
function merge(gs){let n=0;for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),C=new Float32Array(n*3),Nn=new Float32Array(n*3);let o=0;for(const g of gs){const gg=g.index?g.toNonIndexed():g;P.set(gg.attributes.position.array,o*3);Nn.set(gg.attributes.normal.array,o*3);if(gg.attributes.color)C.set(gg.attributes.color.array,o*3);o+=gg.attributes.position.count}
 const r=keep(new T.BufferGeometry());r.setAttribute("position",new T.BufferAttribute(P,3));r.setAttribute("normal",new T.BufferAttribute(Nn,3));r.setAttribute("color",new T.BufferAttribute(C,3));return r}
function colorize(g,c){const n=(g.index?g.toNonIndexed():g);const a=new Float32Array(n.attributes.position.count*3);const cc=new T.Color(c);for(let i=0;i<a.length;i+=3){const k=1+(rnd()-.5)*.12;a[i]=cc.r*k;a[i+1]=cc.g*k;a[i+2]=cc.b*k}n.setAttribute("color",new T.BufferAttribute(a,3));return n}
const sways=[];
function palm(x,z,hgt,lean,yaw){const y0=H(x,z)-.1,root=new T.Group();root.position.set(x,y0,z);root.rotation.y=yaw;scene.add(root);
 const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new T.Vector3(Math.sin(t*1.4)*lean,t*hgt,0))}const cur=new T.CatmullRomCurve3(pts);
 const tg=new T.TubeGeometry(cur,16,.16,8,false);const tp=tg.attributes.position,tc=new Float32Array(tp.count*3);for(let i=0;i<tp.count;i++){const y=tp.getY(i),t=y/hgt;const s=1.25-t*.5;const cx=Math.sin(t*1.4)*lean;tp.setX(i,cx+(tp.getX(i)-cx)*s);tp.setZ(i,tp.getZ(i)*s);const b=(Math.sin(y*9)>.2?1:.82)*(.9+rnd()*.1);tc[i*3]=.55*b;tc[i*3+1]=.40*b;tc[i*3+2]=.26*b}
 tg.setAttribute("color",new T.BufferAttribute(tc,3));tg.computeVertexNormals();
 const tr=new T.Mesh(tg,trunkMat);tr.castShadow=true;root.add(tr);
 const crown=new T.Group();crown.position.copy(pts[8]);root.add(crown);const fr=[];
 for(let k=0;k<11;k++){const g=frond(R(2.4,3.1)*hgt/7,R(.75,.95)*hgt/7,R(.25,.45),0x4f8a28,0x9ccc4a);const a=k/11*Math.PI*2+R(-.2,.2);g.rotateX(-R(.05,.5));g.rotateY(a);fr.push(g)}
 const cm=new T.Mesh(merge(fr),leafMat);cm.castShadow=true;crown.add(cm);
 const co=new T.Mesh(keep(new T.SphereGeometry(.28,8,6)),M(0x6b4a2a));crown.add(co);sways.push({o:crown,p:R(0,6),a:.05});return root}
const trunkMat=M(0xffffff,{vertexColors:true,roughness:.95});
function arauc(x,z,hgt){const y0=H(x,z)-.1,root=new T.Group();root.position.set(x,y0,z);scene.add(root);
 const tr=new T.Mesh(keep(new T.CylinderGeometry(.09,.2,hgt,7)),M(0x6a4a30));tr.position.y=hgt/2;root.add(tr);
 const gs=[];const tiers=4;for(let t=0;t<tiers;t++){const yy=hgt*(.62+t*.11),rr=(1-t/tiers)*hgt*.32+.4;for(let k=0;k<7;k++){const a=k/7*Math.PI*2+t*.5;const br=new T.CylinderGeometry(.03,.05,rr,4);br.rotateZ(Math.PI/2);br.translate(rr/2,0,0);br.rotateY(a);br.translate(0,yy,0);gs.push(colorize(br,0x5a3e28));
  for(let q=0;q<3;q++){const cl=new T.IcosahedronGeometry(rr*R(.18,.26),1);cl.scale(1.4,.6,1.4);const rq=rr*(.55+q*.22);cl.translate(Math.cos(a)*rq,yy+.05+q*.03,-Math.sin(a)*rq);gs.push(colorize(cl,[0x4a7f30,0x3f7228,0x56893a][q]))}}}
 const cap=new T.IcosahedronGeometry(hgt*.15,1);cap.scale(1.5,.45,1.5);cap.translate(0,hgt*1.0,0);gs.push(colorize(cap,0x4a7f30));
 for(const g of gs)g.computeVertexNormals();const m=new T.Mesh(merge(gs),M(0xffffff,{vertexColors:true,flatShading:true,roughness:.8}));m.castShadow=true;root.add(m);sways.push({o:root,p:R(0,6),a:.012});}
/* selva de fondo: matas redondas instanciadas */
{const g=keep(new T.IcosahedronGeometry(1,1));const n=320,im=new T.InstancedMesh(g,M(0xffffff,{roughness:.9,flatShading:true}),n);const m4=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color();let k=0;
 for(let i=0;i<3000&&k<n;i++){const x=R(-40,40),z=R(-50,4);const y=H(x,z);if(y<1.8)continue;if(z>-14&&Math.abs(x)<9)continue;const s=R(.7,1.6)*(z>-18?.7:1);
  m4.compose(new T.Vector3(x,y+s*.3,z),q.setFromEuler(new T.Euler(0,R(0,6),0)),new T.Vector3(s*R(1,1.5),s*R(.7,1),s*R(1,1.4)));im.setMatrixAt(k,m4);im.setColorAt(k,c.setHSL(R(.24,.31),R(.45,.7),R(.18,.32)));k++}
 im.count=k;scene.add(im)}
/* palmeras, araucarias */
palm(4.2,.6,8.2,1.8,Math.PI*1.15);palm(-5.6,-6.2,6.3,-1.2,.3);palm(7.5,-4.2,7.6,1,Math.PI*.9);palm(-2.4,-21.5,5.2,.6,.4);palm(.6,-22,5.8,-.8,2);palm(3.9,-11.4,3.4,.6,1.5);palm(3.1,-10.8,2.6,-.5,3.5);
arauc(-6.2,-12.5,6.4);arauc(-5.4,-15.4,5.2);arauc(-7.6,-8.5,7.2);arauc(8.5,-19,6.6);arauc(-3,-27,6.2);arauc(10,-13,7);
/* helechos y hierba alta (instanciados) */
{const fg=[];for(let k=0;k<9;k++){const g=frond(R(.7,1.0),R(.22,.3),R(.3,.6),0x3e7a22,0x8cc443);g.rotateX(-R(.2,.7));g.rotateY(k/9*Math.PI*2);fg.push(g)}
 const fern=merge(fg);const n=46,im=new T.InstancedMesh(fern,windy(M(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.8}),.18,2.2,0),n);const m4=new T.Matrix4(),q=new T.Quaternion();let k=0;
 const spots=[[-2.4,3.9,1.5],[2.6,3.6,1.7],[-3.3,1.6,1.2],[3.4,1.9,1.5],[1.6,-1.4,.9],[-1.7,-1.6,.8],[3.4,-11,1],[4.2,-10.8,.9],[2.9,-11.6,.8],[-4.9,-8.5,1],[-4.6,-12,1]];
 for(const s of spots){m4.compose(new T.Vector3(s[0],H(s[0],s[1]),s[1]),q.setFromEuler(new T.Euler(0,R(0,6),0)),new T.Vector3(s[2],s[2],s[2]));im.setMatrixAt(k++,m4)}
 for(;k<n;){const x=R(-14,14),z=R(-26,-15);const y=H(x,z);if(y<2)continue;const s=R(1,1.8);m4.compose(new T.Vector3(x,y,z),q.setFromEuler(new T.Euler(0,R(0,6),0)),new T.Vector3(s,s,s));im.setMatrixAt(k++,m4)}
 im.castShadow=true;scene.add(im)}
{/* césped: hojitas instanciadas en la orilla */const b=keep(new T.BufferGeometry());b.setAttribute("position",new T.Float32BufferAttribute([-.02,0,0,.02,0,0,0,.13,.01],3));b.setAttribute("color",new T.Float32BufferAttribute([.36,.58,.18,.36,.58,.18,.56,.78,.30],3));b.computeVertexNormals();
 const n=2600,im=new T.InstancedMesh(b,windy(M(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.9}),1.6,2.4,0),n);const m4=new T.Matrix4(),q=new T.Quaternion();let k=0;
 for(let i=0;i<9000&&k<n;i++){const x=R(-7,7),z=R(-3,5);const y=H(x,z);if(y<WL+.15)continue;const s=R(.6,1.4);m4.compose(new T.Vector3(x,y-.02,z),q.setFromEuler(new T.Euler(R(-.3,.3),R(0,6),R(-.3,.3))),new T.Vector3(s,s*R(.7,1.3),s));im.setMatrixAt(k++,m4)}
 im.count=k;scene.add(im);
 /* flores */const fgm=keep(new T.SphereGeometry(.035,6,4));const fn=90,fl=new T.InstancedMesh(fgm,M(0xffffff,{roughness:.6}),fn);const pal=[0xffffff,0xffd23a,0xff8a3a,0xff6aa0];const c=new T.Color();k=0;
 for(let i=0;i<500&&k<fn;i++){const x=R(-6,6),z=R(-1.5,4.8);const y=H(x,z);if(Math.abs(x)<.6&&Math.abs(z-3.1)<.6)continue;m4.compose(new T.Vector3(x,y+R(.06,.16),z),q,new T.Vector3(1,.6,1));fl.setMatrixAt(k,m4);fl.setColorAt(k,c.set(pal[k%4]));k++}fl.count=k;scene.add(fl)}
/* rocas */
function rock(x,z,s,sq,c){const g=keep(new T.IcosahedronGeometry(1,2));const p=g.attributes.position;const o=R(0,9);for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);const k=.78+fbm(v.x*1.3+o,v.y*1.3+v.z)*.45;v.multiplyScalar(k);p.setXYZ(i,v.x,v.y*sq,v.z)}g.computeVertexNormals();
 const m=new T.Mesh(g,M(c||0x9a8f80,{roughness:.95,flatShading:true}));m.position.set(x,H(x,z)+s*sq*.35,z);m.scale.setScalar(s);m.rotation.y=R(0,6);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
const amm=rock(-2.7,2.3,.85,.7,0x8f8577);rock(-1.6,3.9,.55,.6,0x8a8174);rock(2.5,1.3,.3,.6);rock(3.1,1.6,.22,.6);rock(3.6,-10.6,1.0,.55,0x8a6a50);rock(4.6,-11.4,.75,.6,0x7f604a);rock(2.7,-11.6,.65,.6,0x8a6a50);rock(-4.6,-9.0,.6,.6,0x7a5b45);
{/* espiral de amonita en la roca grande */const pts=[];for(let i=0;i<=60;i++){const a=i/60*Math.PI*5,r=.03+a*.03;pts.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,0))}
 const g=keep(new T.TubeGeometry(new T.CatmullRomCurve3(pts),80,.018,5,false));const s=new T.Mesh(g,M(0xd8c8a8,{roughness:.7}));s.position.set(-2.55,H(-2.7,2.3)+.42,2.9);s.rotation.y=.35;scene.add(s)}

/* ---------------- nubes que avanzan ---------------- */
const clouds=[];{const cm=M(0xffffff,{roughness:1,emissive:0xffe6c8,emissiveIntensity:.35});cm.fog=true;const g=keep(new T.IcosahedronGeometry(1,3));
 for(let i=0;i<9;i++){const c=new T.Group();const n=6+(i%4);for(let k=0;k<n;k++){const s=R(2.2,4.2)*(1-Math.abs(k-n/2)/n*.8);const b=new T.Mesh(g,cm);b.scale.set(s*1.3,s*.8,s);b.position.set((k-n/2)*2.6+R(-.8,.8),R(-.5,1.2)+s*.2,R(-1.5,1.5));c.add(b)}
  c.position.set(R(-90,90),R(26,46),R(-120,-80));c.userData.v=R(.5,1.2);scene.add(c);clouds.push(c)}}
/* pterosaurios no: el usuario pidió solo a Alan (sin dinos) */

/* ---------------- ALAN (modelado a partir de la imagen de referencia) ---------------- */
const alan=new T.Group();alan.position.set(0,0,2.9);scene.add(alan);
const SK=M(0xf3c09a,{roughness:.6}),SHIRT=M(0xcdb68c,{roughness:.85}),SHIRT2=M(0xb8a074,{roughness:.85}),PANTS=M(0x6e6b3e,{roughness:.9}),BOOT=M(0x6e4a2c,{roughness:.7}),SOLE=M(0x3a2a1c),HAIR=M(0x4a2a18,{roughness:.7}),HAT=M(0xcdb88a,{roughness:.75}),BAND=M(0x9a8458),LEATH=M(0x7a5232,{roughness:.6}),WHITE=M(0xffffff,{roughness:.3}),IRIS=M(0x5a3a1c,{roughness:.3}),BLACK=M(0x111111,{roughness:.3}),MOUTH=M(0x8a2a24,{roughness:.6}),METAL=M(0xc8b070,{roughness:.35,metalness:.6}),GREEN=M(0x4a7a52,{roughness:.5});
const shine=keep(new T.MeshBasicMaterial({color:0xffffff}));
const sh=o=>{o.traverse(c=>{if(c.isMesh){c.castShadow=true}});return o};
const cap=(r,l,m,s)=>{const g=keep(new T.CapsuleGeometry(r,l,6,14));const o=new T.Mesh(g,m);if(s)o.scale.set(...s);return o};
const sph=(r,m,s,ws,hs)=>{const o=new T.Mesh(keep(new T.SphereGeometry(r,ws||24,hs||16)),m);if(s)o.scale.set(...s);return o};
const box=(w,h,d,m,rad)=>{const g=keep(new T.BoxGeometry(w,h,d,2,2,2));if(rad){const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();p.setXYZ(i,v.x*(1-rad*.25)+n.x*rad*.06,v.y,v.z*(1-rad*.25)+n.z*rad*.06)}g.computeVertexNormals()}return new T.Mesh(g,m)};
const J=(par,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);g.userData.j=1;par.add(g);return g};
/* esqueleto simple */
const hips=J(alan,0,.53,0),spine=J(hips,0,.02,0),neck=J(spine,0,.33,0),head=J(neck,0,.17,.01);
const legL=J(hips,.075,0,0),legR=J(hips,-.075,0,0),kneeL=J(legL,0,-.23,0),kneeR=J(legR,0,-.23,0);
const shL=J(spine,.165,.29,0),shR=J(spine,-.165,.29,0),elL=J(shL,0,-.17,0),elR=J(shR,0,-.17,0);
/* piernas, pantalón cargo y botas */
for(const[lg,kn,s]of[[legL,kneeL,1],[legR,kneeR,-1]]){const th=cap(.068,.17,PANTS);th.position.y=-.11;lg.add(th);const pk=box(.018,.075,.075,PANTS,1);pk.position.set(s*.066,-.13,.0);lg.add(pk);const fl=box(.02,.02,.08,PANTS);fl.position.set(s*.068,-.088,.0);lg.add(fl);
 const sn=cap(.062,.15,PANTS);sn.position.y=-.1;kn.add(sn);const cf=new T.Mesh(keep(new T.CylinderGeometry(.072,.072,.05,16)),PANTS);cf.position.y=-.19;kn.add(cf);
 const bt=J(kn,0,-.23,0);const b1=cap(.066,.06,BOOT,[1,1,1]);b1.position.set(0,.03,0);bt.add(b1);const b2=sph(.07,BOOT,[1,.62,1.5]);b2.position.set(0,-.01,.045);bt.add(b2);const so=sph(.068,SOLE,[.9,.25,1.45]);so.position.set(0,-.045,.04);bt.add(so);
 const lace=box(.05,.05,.02,LEATH);lace.position.set(0,.03,.065);lace.rotation.x=-.3;bt.add(lace)}
/* torso: camisa caqui con bolsillos, cinturón y mochila */
{const tg=keep(new T.CapsuleGeometry(.15,.16,8,18));const t=new T.Mesh(tg,SHIRT);t.scale.set(1,1,.78);t.position.y=.16;spine.add(t);
 const bl=new T.Mesh(keep(new T.CylinderGeometry(.157,.157,.04,24)),LEATH);bl.scale.z=.8;bl.position.y=.035;spine.add(bl);const bk=box(.05,.035,.012,METAL);bk.position.set(0,.035,.126);spine.add(bk);
 const hp=new T.Mesh(keep(new T.SphereGeometry(.15,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2)),PANTS);hp.scale.set(1,.55,.78);hp.position.y=.0;spine.add(hp);
 const fz=(x,y)=>.117*Math.sqrt(Math.max(0,1-(x/.15)**2));
 for(const s of[1,-1]){const px=s*.062,z0=fz(px,0);const pk=box(.07,.065,.01,SHIRT2,1);pk.position.set(px,.2,z0+.002);pk.rotation.y=s*.42;spine.add(pk);const fl=box(.075,.022,.014,SHIRT2,1);fl.position.set(px,.238,z0+.005);fl.rotation.y=s*.42;spine.add(fl);const bt=sph(.008,METAL);bt.position.set(px*1.02,.233,z0+.013);spine.add(bt);
  const st=box(.034,.27,.012,LEATH);const sx=s*.098;st.position.set(sx,.17,fz(sx,0)+.004);st.rotation.y=s*.6;spine.add(st);}
 const bd=new T.Mesh(keep(new T.CylinderGeometry(.018,.018,.008,16)),GREEN);bd.rotation.x=Math.PI/2;bd.position.set(.07,.16,.13);spine.add(bd);
 const tsh=box(.06,.04,.01,M(0xf5f0e6));tsh.position.set(0,.29,.105);spine.add(tsh);
 const pack=box(.25,.27,.12,M(0x8e7650,{roughness:.85}),1);pack.position.set(0,.18,-.16);spine.add(pack);const pf=box(.18,.1,.05,M(0x7e6646),1);pf.position.set(0,.1,-.235);spine.add(pf);
 for(const s of[1,-1]){const sp=box(.04,.1,.06,M(0x7e6646),1);sp.position.set(s*.135,.14,-.16);spine.add(sp)}
 for(const s of[1,-1]){const sl=sph(.068,SHIRT,[1,.9,1]);sl.position.set(s*.165,.29,0);spine.add(sl)}
 const nk=cap(.045,.03,SK);nk.position.y=.33;spine.add(nk)}
/* brazos: manga corta, antebrazo y mano */
for(const[sh_,el_,s]of[[shL,elL,1],[shR,elR,-1]]){const ua=cap(.05,.1,SK);ua.position.y=-.09;sh_.add(ua);const sv=new T.Mesh(keep(new T.CylinderGeometry(.066,.06,.09,16)),SHIRT);sv.position.y=-.04;sh_.add(sv);const cuff=new T.Mesh(keep(new T.TorusGeometry(.062,.012,6,16)),SHIRT2);cuff.rotation.x=Math.PI/2;cuff.position.y=-.085;sh_.add(cuff);
 const fa=cap(.042,.1,SK);fa.position.y=-.075;el_.add(fa);const hd=J(el_,0,-.165,0);const pal=sph(.048,SK,[1,1.1,.75]);hd.add(pal);const th=cap(.016,.03,SK);th.position.set(s*-.035,.005,.025);th.rotation.z=s*.6;hd.add(th);
 for(let f=0;f<4;f++){const fi=cap(.013,.03,SK);fi.position.set((f-1.5)*.02,-.05,.01);hd.add(fi)}el_.userData.hand=hd}
/* cabeza: cara redonda, ojos grandes, sonrisa abierta, pelo castaño, casco de explorador */
const HR_=.175;const surf=(x,y,o)=>new T.Vector3(x,y,Math.sqrt(Math.max(0,HR_*HR_-x*x-y*y))*.95+(o||0));
const lids=[];{const hd=sph(HR_,SK,[1,.96,.95],32,24);head.add(hd);
 const jaw=sph(.13,SK,[1.05,.8,.9]);jaw.position.set(0,-.07,.02);head.add(jaw);
 for(const s of[1,-1]){const ear=sph(.04,SK,[.5,1,.8]);ear.position.set(s*.17,-.01,0);head.add(ear);
  const ep=surf(s*.066,.005,-.012);const eye=new T.Group();eye.position.copy(ep);head.add(eye);const w=sph(.047,WHITE,[1,1.12,.6]);eye.add(w);const ir=sph(.032,IRIS,[1,1.08,.5]);ir.position.z=.02;eye.add(ir);const pu=sph(.018,BLACK,[1,1.05,.5]);pu.position.z=.031;eye.add(pu);
  const hl=sph(.009,shine);hl.position.set(-.01,.014,.04);eye.add(hl);const hl2=sph(.0045,shine);hl2.position.set(.01,-.01,.04);eye.add(hl2);
  const lid=sph(.05,SK,[1,1.12,.65],20,10);lid.position.z=.003;lid.scale.y=.01;lid.userData.keep=1;eye.add(lid);lids.push(lid);
  const br=cap(.008,.04,HAIR);br.rotation.z=Math.PI/2+s*.18;const bp=surf(s*.066,.07,.004);br.position.copy(bp);head.add(br);
  const ck=sph(.03,M(0xf29a88,{roughness:.6,transparent:true,opacity:.55}),[1,.7,.4]);ck.position.copy(surf(s*.1,-.06,.0));head.add(ck)}
 const ns=sph(.022,SK,[1.1,.85,1]);ns.position.copy(surf(0,-.025,.006));head.add(ns);
 /* boca abierta: media luna oscura con dientes y lengua */
 const mo=new T.Group();mo.position.copy(surf(0,-.085,.0));mo.rotation.x=-.42;head.add(mo);const mg=keep(new T.CircleGeometry(.05,24,Math.PI,Math.PI));const m1=new T.Mesh(mg,MOUTH);m1.scale.set(1,.8,1);mo.add(m1);
 const tooth=new T.Mesh(keep(new T.PlaneGeometry(.07,.014)),WHITE);tooth.position.set(0,-.008,.001);mo.add(tooth);const tg=new T.Mesh(keep(new T.CircleGeometry(.025,16,Math.PI,Math.PI)),M(0xe06a6a));tg.position.set(0,-.03,.001);tg.scale.y=.6;mo.add(tg);
 const lip=new T.Mesh(keep(new T.TorusGeometry(.05,.006,6,24,Math.PI)),M(0xd88a78));lip.rotation.z=Math.PI;lip.scale.y=.8;lip.position.z=.001;mo.add(lip);
 /* pelo */const hr=new T.Mesh(keep(new T.SphereGeometry(HR_*1.06,28,16,0,Math.PI*2,0,Math.PI*.55)),HAIR);hr.rotation.x=-.35;hr.position.set(0,.012,-.012);head.add(hr);
 for(let i=0;i<6;i++){const a=(i-2.5)*.22;const lk=sph(.05,HAIR,[1,.55,.5]);lk.position.set(Math.sin(a)*.15,.085-Math.abs(i-2.5)*.008,Math.cos(a)*.12);lk.rotation.set(-.6,a,(i-2.5)*.25);head.add(lk)}
 for(const s of[1,-1]){const sb=sph(.04,HAIR,[.5,1,.8]);sb.position.set(s*.155,.03,-.03);head.add(sb)}
 /* casco */const hat=new T.Group();hat.position.set(0,.09,-.01);hat.rotation.x=-.12;head.add(hat);
 const dome=new T.Mesh(keep(new T.SphereGeometry(.2,32,16,0,Math.PI*2,0,Math.PI/2)),HAT);dome.scale.set(1,.85,1.05);hat.add(dome);
 const bp=[];for(let i=0;i<=8;i++){const t=i/8;bp.push(new T.Vector2(.19+t*.13,-Math.pow(t,1.6)*.05))}for(let i=8;i>=0;i--){const t=i/8;bp.push(new T.Vector2(.19+t*.13,-Math.pow(t,1.6)*.05-.012))}
 const brim=new T.Mesh(keep(new T.LatheGeometry(bp,40)),HAT);brim.scale.z=1.08;brim.position.y=.005;hat.add(brim);
 const band=new T.Mesh(keep(new T.CylinderGeometry(.198,.201,.04,32,1,true)),BAND);band.scale.z=1.05;band.position.y=.025;hat.add(band);
 const top=sph(.018,BAND);top.position.y=.17;hat.add(top);
 for(let i=0;i<4;i++){const sm_=new T.Mesh(keep(new T.TorusGeometry(.2*Math.cos((i+1)*.3),.0025,4,32)),SHIRT2);sm_.rotation.x=Math.PI/2;sm_.scale.y=1.05;sm_.position.y=Math.sin((i+1)*.3)*.17;hat.add(sm_)}}
alan.userData.j=1;alan.scale.setScalar(2.1);bake(alan);sh(alan);
/* une las piezas de cada articulación por material: ~150 mallas → ~35 (menos llamadas de dibujo) */
function bake(root){root.updateMatrixWorld(true);const js=[];root.traverse(o=>{if(o.userData.j)js.push(o)});const m4=new T.Matrix4();
 for(const j of js){const inv=j.matrixWorld.clone().invert(),bk=new Map();
  const walk=o=>{for(const c of[...o.children]){if(c.userData.j)continue;if(c.isMesh&&!c.userData.keep){let g=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=="position"&&k!=="normal")g.deleteAttribute(k);g.applyMatrix4(m4.multiplyMatrices(inv,c.matrixWorld));if(!bk.has(c.material))bk.set(c.material,[]);bk.get(c.material).push(g);c.removeFromParent()}walk(c)}};walk(j);
  for(const[mt,gs]of bk){let n=0;for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;for(const g of gs){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose()}
   const g=keep(new T.BufferGeometry());g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("normal",new T.BufferAttribute(N,3));const me=new T.Mesh(g,mt);j.add(me)}}}
/* sombra de contacto suave */
{const cv=document.createElement("canvas");cv.width=cv.height=64;const x=cv.getContext("2d");const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(0,0,0,.45)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
 const t=keep(new T.CanvasTexture(cv));const s=new T.Mesh(keep(new T.PlaneGeometry(.75,.6)),keep(new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})));s.rotation.x=-Math.PI/2;s.position.set(0,H(0,2.9)+.01,2.9);s.scale.setScalar(1.5);scene.add(s)}
alan.position.y=H(0,2.9);

/* pose base y animación de espera */
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
function animAlan(t){
 const br=Math.sin(t*2.1);spine.scale.set(1+br*.008,1+br*.012,1+br*.008);
 const sway=Math.sin(t*.7);hips.position.x=sway*.012;hips.rotation.z=sway*.025;spine.rotation.z=-sway*.035;hips.position.y=.53+Math.abs(br)*.002;
 legL.rotation.z=-.03-sway*.02;legR.rotation.z=.03-sway*.02;legL.rotation.x=legR.rotation.x=0;kneeL.rotation.x=kneeR.rotation.x=0;
 /* ciclo de 10 s: mira alrededor, saluda con la mano derecha, se acomoda el casco con ambas manos (como en la imagen) */
 const c=t%10;const wave=ease((c-3.2)/.5)*(1-ease((c-5.9)/.5));const hatA=ease((c-7.2)/.5)*(1-ease((c-8.9)/.5));
 head.rotation.y=Math.sin(t*.45)*.22*(1-wave)+wave*.12;head.rotation.x=Math.sin(t*.6)*.04-.04+hatA*.08;head.rotation.z=Math.sin(t*.37)*.05+wave*.08;
 /* brazos relajados */
 let lz=.22,lx=-.05,lel=-.25,rz=-.22,rx=-.05,rel=-.25;
 /* saludo (brazo derecho del niño = lado -x) */
 rz=mix(rz,-2.6,wave);rx=mix(rx,-.1,wave);rel=mix(rel,-.35+Math.sin(t*9)*.38,wave);
 /* manos al casco */
 lz=mix(lz,2.55,hatA);lx=mix(lx,-.35,hatA);lel=mix(lel,-1.9,hatA);if(hatA>wave){rz=mix(rz,-2.55,hatA);rx=mix(rx,-.35,hatA);rel=mix(rel,-1.9,hatA)}
 shL.rotation.set(lx,0,lz);shR.rotation.set(rx,0,rz);elL.rotation.set(0,0,0);elR.rotation.set(0,0,0);elL.rotation.x=0;elL.rotation.z=lel*-.0;elR.rotation.z=0;
 elL.rotation.set(-.3*(1-hatA),0,0);elR.rotation.set(-.3*(1-hatA)*(1-wave),0,0);
 if(hatA>0){elL.rotation.z=lel*hatA*.0;elL.rotation.x=-.3+lel*hatA*.0;elL.rotation.set(0,0,.9*hatA);elR.rotation.set(0,0,-.9*hatA)}
 if(wave>0&&hatA===0){elR.rotation.set(0,0,rel*wave*-1.2);}
 /* parpadeo */const bl=(t%3.7)<.12?1:0;for(const l of lids)l.scale.y=bl?1.12:.01}

/* ---------------- encuadre ---------------- */
const look=new T.Vector3();
function update(t,dt,W,Hh){U.uT.value=t;
 for(const c of clouds){c.position.x+=c.userData.v*dt;if(c.position.x>110)c.position.x=-110}
 for(const s of sways){s.o.rotation.z=Math.sin(t*.9+s.p)*s.a;s.o.rotation.x=Math.cos(t*.7+s.p)*s.a*.6}
 animAlan(t);
 const ar=W/Hh;camera.aspect=ar;
 /* en vertical se aleja para que Alan quede en la misma zona que en la referencia */
 const k=Math.min(1,ar/.5625);camera.fov=ar<1?44:34;
 const d=ar<1?7.4/Math.min(1,k*1.05):7;
 camera.position.set(Math.sin(t*.13)*.25,3.9+Math.sin(t*.17)*.06,alan.position.z+d);look.set(Math.sin(t*.13)*.1,-.1,alan.position.z-9);camera.lookAt(look);
 camera.updateProjectionMatrix()}
function dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});for(const d of disp){try{d.dispose()}catch(e){}}}
return{scene,camera,update,dispose,alan};
};
