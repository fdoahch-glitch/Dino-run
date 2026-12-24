/* ===== CIELOS (23-dic) =====
   Un cielo propio para cada mundo: degradado, nubes de algodón que avanzan despacio, atardecer, noche con estrellas y tormenta.
   Es una sola malla y una sola textura (cielo/nubes.py). Se dibuja al fondo, después del suelo y los cerros, así que solo
   pinta los píxeles donde se ve cielo. El juego lo llama una vez por cuadro con paso() (patch.py, paso 50b).
   La bruma toma el color del horizonte para que el paisaje lejano se funda con el cielo. */
(()=>{
/* por posición del mundo: colores de día [horizonte, medio, alto], bruma, luz y sombra de nube, cantidad de nubes (0..1) y noche */
const P=[
 {n:"Hornitos",   d:["#ffdcb0","#7ccdf0","#2f8fe0"],b:"#cfdcd2",nl:"#fffaf0",ns:"#e2b9a4",c:.8, k:["#5a5f9e","#2c3a80","#121c52"]},
 {n:"Atacama",    d:["#ffe6bd","#6fc3f2","#1f78d6"],b:"#f1dcb8",nl:"#ffffff",ns:"#dcc4b4",c:.35,k:["#6a5590","#2a2f78","#0c1446"]},
 {n:"Toqui",      d:["#d9f4ee","#69cdf0","#2b93e2"],b:"#b9d9df",nl:"#ffffff",ns:"#a9c4dc",c:1,  k:["#3f6f98","#1f3f7c","#0e1d4e"]},
 {n:"Loma Koken", d:["#ffe3d6","#86cdf2","#3a8fdc"],b:"#d9e6ec",nl:"#fffdfa",ns:"#c3b9d6",c:.9, k:["#4c6aa4","#25397f","#101a50"]},
 {n:"Cerro Guido",d:["#ffd6cc","#a5b8f2","#5a7fe0"],b:"#d8d6ee",nl:"#fff6f4",ns:"#c4a6d2",c:.8, k:["#6a5aa6","#33357f","#151a50"]}];
const TARDE={h:"#ff9a52",m:"#e58aa0",nl:"#ffd9a8",ns:"#b56a86"},LLUVIA={h:"#8f9ba3",m:"#59656e",z:"#39434c",nl:"#98a2a9",ns:"#4a545c"},LLUVIAN={h:"#4a5c86",m:"#2c3b66",z:"#18223f",nl:"#66759c",ns:"#2b3557"};/* de día y de noche */
const C=window.drCielo={P,malla:null,forzar:null};
let T=null,U=null,t0=0,av=0;
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255),mix=(a,b,k)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*k);
for(const p of P){for(const k of["d","k"])p[k]=p[k].map(hex);for(const k of["b","nl","ns"])p[k]=hex(p[k])}
for(const o of[TARDE,LLUVIA,LLUVIAN])for(const k in o)o[k]=hex(o[k]);
function crear(g,lin){T=g.T;
 const pos=[],uv=[],ix=[],N=64,M=20,E0=-.35,E1=Math.PI/2;
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const a=(i/N-.5)*2*Math.PI,e=E0+(E1-E0)*j/M;pos.push(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));uv.push(i/N*4,e/(Math.PI/4))}
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const G=new T.BufferGeometry;G.setAttribute("position",new T.Float32BufferAttribute(pos,3));G.setAttribute("uv",new T.Float32BufferAttribute(uv,2));G.setIndex(ix);
 const tx=new T.Texture;tx.wrapS=T.RepeatWrapping;tx.wrapT=T.ClampToEdgeWrapping;tx.colorSpace=T.NoColorSpace;
 const im=new Image;im.onload=()=>{tx.image=im;tx.needsUpdate=true;U.uOk.value=1};im.src=window.DR_NUBES;
 const V=()=>({value:new T.Vector3});
 U={uLin:lin,uTx:{value:tx},uOk:{value:0},uH:V(),uM:V(),uZ:V(),uL:V(),uS:V(),uSol:V(),uSc:V(),uX:{value:0},uC:{value:1},uE:{value:0},uR:{value:0}};
 const m=new T.Mesh(G,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:U,side:T.DoubleSide,depthWrite:false,fog:false,
  vertexShader:"out vec3 vD;out vec2 vU;void main(){vD=position;vU=uv;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position=p.xyww;}",
  fragmentShader:`layout(location=0) out highp vec4 fragColor;
uniform sampler2D uTx;uniform float uLin,uOk,uX,uC,uE,uR;uniform vec3 uH,uM,uZ,uL,uS,uSol,uSc;in vec3 vD;in vec2 vU;
vec3 lin(vec3 c){c=clamp(c,0.,1.);return mix(c,mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c)),uLin);}
void main(){vec3 d=normalize(vD);float e=max(d.y,0.);
 vec3 c=mix(uH,uM,smoothstep(0.,.17,e));c=mix(c,uZ,smoothstep(.12,.50,e));
 float s=max(dot(d,uSol),0.);float g=pow(s,10.)*.28+pow(s,90.)*.45;c=mix(c,uSc,g*(1.-uR));
 vec2 u=vec2(vU.x+uX,vU.y);vec3 n=texture(uTx,u).rgb;float w=max(fwidth(n.r),.004);
 c+=n.b*uE*uOk;
 float a=smoothstep(.5-w,.5+w,n.r)*uC;float l=n.g;
 if(uR>.01){vec3 q=texture(uTx,vec2(vU.x*.62+uX*1.7+.31,vU.y*.8+.04)).rgb;float b=smoothstep(.46,.54,q.r)*uR;l=mix(l,q.g,b*(1.-a));a=max(a,b);}
 a*=uOk*smoothstep(.015,.10,e);
 vec3 k=mix(uS,uL,smoothstep(.45,.95,l));k=mix(k,uSc,pow(s,14.)*.35*(1.-uR));
 k=mix(uH,k,smoothstep(0.,.22,e)*.45+.5);
 c=mix(c,k,a*.96);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
 fragColor=vec4(lin(c),1.);}`}));
 m.name="drCielo";m.frustumCulled=false;m.renderOrder=5;C.malla=m;g.sc.add(m)}
/* bg y br = colores de fondo y de bruma del juego (se escriben aquí); nk 0 día..1 noche; wk lluvia 0..1; fl relámpago */
C.paso=(bg,br,nk,wk,fl,sol,luna,lin)=>{const g=window.drGet&&window.drGet();if(!g)return;if(!C.malla)crear(g,lin);
 if(C.malla.parent!==g.sc)g.sc.add(C.malla);
 const f=C.forzar;if(f){if(f.nk!=null)nk=f.nk;if(f.wk!=null)wk=f.wk}
 const w0=g.WIN===4?(window.drPos===4?4:3):g.WIN===3?0:g.WIN===1?1:2,p=P[w0],ta=4*nk*(1-nk),n2=nk*nk*(3-2*nk);
 let H=mix(p.d[0],p.k[0],n2),M=mix(p.d[1],p.k[1],n2),Z=mix(p.d[2],p.k[2],n2),L=mix(p.nl,[.50,.55,.78],n2),S=mix(p.ns,[.20,.23,.46],n2),B=mix(p.b,mix(p.k[0],p.k[1],.4),n2);
 H=mix(H,TARDE.h,ta*.85);M=mix(M,TARDE.m,ta*.6);L=mix(L,TARDE.nl,ta*.7);S=mix(S,TARDE.ns,ta*.7);B=mix(B,TARDE.h,ta*.4);
 const os=k=>mix(LLUVIA[k],LLUVIAN[k],n2),w=wk*.94;
 H=mix(H,os("h"),w);M=mix(M,os("m"),w);Z=mix(Z,os("z"),w);L=mix(L,os("nl"),w);S=mix(S,os("ns"),w);B=mix(B,os("h"),w);
 if(fl>0){const k=Math.min(.6,fl*4),W=[1,1,1];H=mix(H,W,k);M=mix(M,W,k);Z=mix(Z,W,k*.8);L=mix(L,W,k);S=mix(S,W,k*.7);B=mix(B,W,k)}
 const s=(u,c)=>U[u].value.set(c[0],c[1],c[2]);s("uH",H);s("uM",M);s("uZ",Z);s("uL",L);s("uS",S);
 const as=nk<.5||!luna?sol:luna;U.uSol.value.copy(as.position).normalize();s("uSc",nk<.5?mix([1,.96,.80],TARDE.nl,ta):[.72,.80,1]);
 if(sol){sol.scale.setScalar(Math.max(.001,1-wk));const c=mix([1,.93,.62],[1,.50,.22],Math.min(1,ta*1.2));sol.material.color.setRGB(c[0],c[1],c[2],T.SRGBColorSpace)}
 const now=performance.now();if(t0)av=(av+Math.min(.1,(now-t0)/1000)*.0022)%100;t0=now;U.uX.value=av+w0*.217;/* cada mundo mira otro pedazo de cielo */
 U.uC.value=p.c*(1-.35*n2);U.uE.value=n2*n2*n2*(1-wk)*.95;U.uR.value=wk;
 bg.setRGB(H[0],H[1],H[2],T.SRGBColorSpace);br.setRGB(B[0],B[1],B[2],T.SRGBColorSpace)};
})();
