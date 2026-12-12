/* Inicio 3D en vivo, versión "capas pintadas + vida 3D".
   La imagen de referencia del usuario se usa como arte, separada en capas con profundidad (cielo/volcán, selva y
   acantilados, lago, pasto y rocas, palmeras altas). Encima, en vivo: lago con ondas y reflejos, cascadas con
   flujo y neblina, nubes que avanzan, humo y brillo del volcán, luciérnagas y Alan (el GLB del juego, en 3D real).
   window.DR_DIO(THREE) → {render(R,W,H),update(t,dt,W,H),dispose(),ready()} */
window.DR_DIO=function(T){
"use strict";
const UR=window.DR_UIREF||{},RW=756,RH=1344;
const disp=[],keep=o=>(disp.push(o),o);
const ld=new T.TextureLoader();
const tex=(k,srgb)=>{const t=ld.load(UR[k]);if(srgb){t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8}else{t.colorSpace=T.NoColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter}t.magFilter=T.LinearFilter;return keep(t)};
const tBg=tex("bg3",true),tLay=tex("lay",false),tMsk=tex("masks2",false);
const U={uT:{value:0},uMap:{value:tBg},uLay:{value:tLay},uMsk:{value:tMsk},uSc:{value:new T.Vector2(1,1)},uOf:{value:new T.Vector2(0,0)},uSway:{value:new T.Vector2(0,0)},uAsp:{value:.5625}};
const GL="float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return vn(p)*.5+vn(p*2.03)*.27+vn(p*4.1)*.15+vn(p*8.3)*.08;}";
const VS="varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
/* uv de la referencia para el píxel (cubre la pantalla, como las piezas del menú); más allá de los bordes se refleja */
const COMMON="uniform float uT,uAsp;uniform sampler2D uMap,uLay,uMsk;uniform vec2 uSc,uOf,uSway;varying vec2 vUv;"+GL+
 "vec2 ruv(float k){vec2 u=vUv*uSc+uOf+uSway*k;return u;}"+
 "vec3 bgc(vec2 u){vec2 m=vec2(1.-abs(1.-mod(u.x,2.)),clamp(u.y,0.,1.));vec3 c=texture2D(uMap,m).rgb;if(u.x<0.||u.x>1.)c*=.8;return c;}"+
 "vec4 lay(vec2 u){return texture2D(uLay,vec2(clamp(u.x,0.,1.),clamp(u.y,0.,1.)));}"+
 "vec2 msk(vec2 u){return texture2D(uMsk,vec2(clamp(u.x,0.,1.),clamp(u.y,0.,1.))).rg;}"+
 "vec3 outc(vec3 c){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\nreturn c;}";
const mk=(fs,opt)=>keep(new T.ShaderMaterial(Object.assign({uniforms:U,vertexShader:VS,fragmentShader:COMMON+fs,depthTest:false,depthWrite:false,transparent:true},opt||{})));
const quad=(m,ro)=>{const q=new T.Mesh(keep(new T.PlaneGeometry(2,2)),m);q.frustumCulled=false;q.renderOrder=ro;return q};
const sceneA=new T.Scene(),sceneB=new T.Scene(),camN=new T.OrthographicCamera(-1,1,1,-1,0,10);camN.position.z=1;

/* capa 0: cielo, volcán y montañas lejanas (la imagen completa, casi fija) */
sceneA.add(quad(mk("void main(){vec2 u=ruv(.15);vec3 c=bgc(u);outc(c);}",{transparent:false}),0));

/* nubes que avanzan y humo del volcán, sobre el cielo (detrás de la selva) */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(.15);vec3 c=bgc(u);vec4 L=lay(ruv(.5));float sky=(1.-L.r)*(1.-L.g)*smoothstep(.70,.84,u.y);"+
 "vec2 q=vec2(u.x*3.2*uAsp*1.8,u.y*2.4);float cl=fb(q*1.6+vec2(-uT*.035,0.))*.9+fb(q*3.1+vec2(-uT*.06,3.))*.35;float cm=smoothstep(.55,.95,cl)*smoothstep(.72,.9,u.y)*.55;"+
 "c=mix(c,vec3(1.,.93,.82),cm*sky);"+
 /* humo: columna que sube desde el cráter (ref. 88,135) y se va hacia la izquierda */
 "vec2 q2=vec2((u.x-.116)*756.,(u.y-.9)*1344.);float h=q2.y;float pl=0.;if(h>-6.&&h<300.){float cx=-.30*h+sin(h*.035-uT*.8)*5.;float w=9.+h*.26;float d=abs(q2.x-cx)/w;float n=fb(vec2(q2.x*.045,h*.035-uT*.55));pl=smoothstep(1.05,.25,d+(1.-n)*.55)*pow(clamp(1.-h/300.,0.,1.),.75)*smoothstep(-6.,12.,h);}"+
 "vec3 sm=mix(vec3(.62,.54,.48),vec3(.93,.86,.78),clamp(h/220.,0.,1.));c=mix(c,sm,pl*.7*sky);"+
 /* brillo de lava en el cráter */
 "float g=exp(-length(vec2(q2.x,(q2.y+4.)*1.3))*.07)*(.75+.25*sin(uT*2.3+fb(vec2(uT*.4,1.))*6.));c+=vec3(1.,.5,.15)*g*.55;"+
 "outc(c);}",{transparent:false}),1));

/* capa 1: selva y acantilados (profundidad media) + flujo de las cascadas */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(.5);vec4 L=lay(u);float a=L.r;if(a<.003)discard;vec3 c=bgc(u);vec2 M=msk(u);float fall=M.g;"+
 "float st=fb(vec2(u.x*230.,u.y*26.-uT*3.4))*.8+fb(vec2(u.x*520.,u.y*70.-uT*5.))*.4;"+
 "c+=fall*smoothstep(.45,.95,st)*.42;c*=1.-fall*.05*smoothstep(.2,.6,fb(vec2(u.x*90.,u.y*14.-uT*2.)));"+
 "float ray=smoothstep(.55,1.,u.y)*(.5+.5*sin((u.x*1.3-u.y*.9)*28.+uT*.35));c+=vec3(1.,.86,.6)*ray*.045;"+
 "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),2));

/* lago: ondas, reflejo de la orilla y destellos del sol */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(.5);float a=msk(u).r;if(a<.003)discard;"+
 "float e=.002;vec2 p=u*vec2(40.*uAsp*1.8,40.);float hA=fb(p*vec2(1.,3.)+vec2(uT*.4,uT*.25))+fb(p*vec2(2.1,6.)-vec2(uT*.3,-uT*.4))*.6;"+
 "float hx=fb((p+vec2(.4,0.))*vec2(1.,3.)+vec2(uT*.4,uT*.25))+fb((p+vec2(.4,0.))*vec2(2.1,6.)-vec2(uT*.3,-uT*.4))*.6,hz=fb((p+vec2(0.,.4))*vec2(1.,3.)+vec2(uT*.4,uT*.25))+fb((p+vec2(0.,.4))*vec2(2.1,6.)-vec2(uT*.3,-uT*.4))*.6;"+
 "vec2 n=vec2(hA-hx,hA-hz);float yy=u.y;float depth=smoothstep(.40,.28,yy);"+
 "vec3 c=bgc(u+n*.012*(.4+depth));"+
 /* reflejo de la orilla (espejo en la línea y≈.487) */
 "float v0=.487;vec2 ur=vec2(u.x+n.x*.03,2.*v0-u.y+n.y*.02);vec3 rf=bgc(ur);float rm=smoothstep(.30,.48,u.y)*.35;c=mix(c,rf,rm*smoothstep(.0,.05,.49-u.y+.02)*.8);"+
 "vec3 tn=vec3(.18,.62,.62);c=mix(c,c*vec3(.92,1.02,1.02)+tn*.04,.5);"+
 "float sp=smoothstep(.80,.97,fb(p*vec2(3.,9.)+n*6.+uT*vec2(.3,.1)));c+=sp*.28*vec3(1.,.95,.8);"+
 "float fo=smoothstep(.0,.03,.5-abs(u.x-.12))*smoothstep(.505,.49,u.y);c=mix(c,vec3(.95,.98,1.),fo*.18*fb(vec2(u.x*60.,uT*.8+u.y*30.)));"+
 "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),3));

/* capa 2: pasto, rocas y helechos (primer plano; Alan se para sobre ellos) */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(1.);float a=lay(u).g;if(a<.003)discard;vec3 c=bgc(u);"+
 /* el pasto se mece con el viento: pequeñas ondas de luz */
 "float w=fb(vec2(u.x*20.+uT*.6,u.y*60.))*.5+.5;c*=.97+.07*w*smoothstep(.52,.2,u.y);"+
 "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),4));

/* capa 3: palmeras altas, en la parte de arriba y más cerca de la cámara; se mecen */
sceneA.add(quad(mk(
 "void main(){vec2 u0=ruv(1.35);float sw=sin(uT*.8+u0.x*5.)*.0016*smoothstep(.55,1.,u0.y)+sin(uT*1.7+u0.y*9.)*.0006*smoothstep(.7,1.,u0.y);vec2 u=u0+vec2(sw,0.);float a=lay(u).b;if(a<.003)discard;vec3 c=bgc(u);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),5));

/* ---------------- partículas: luciérnagas, polen y neblina de las cascadas ---------------- */
const NP=70,pg=keep(new T.BufferGeometry()),pp=new Float32Array(NP*3),ph=new Float32Array(NP);
for(let i=0;i<NP;i++){pp[i*3]=Math.random()*2-1;pp[i*3+1]=Math.random()*1.5-.85;ph[i]=Math.random()*6.3}
pg.setAttribute("position",new T.BufferAttribute(pp,3));pg.setAttribute("ph",new T.BufferAttribute(ph,1));
const PU={uT:U.uT,uPx:{value:3}};
const pm=keep(new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:PU,
 vertexShader:"attribute float ph;uniform float uT,uPx;varying float vA;void main(){vec3 q=position;q.x+=sin(uT*.35+ph)*.06;q.y+=sin(uT*.27+ph*1.7)*.05;vA=.4+.6*sin(uT*1.6+ph*3.);gl_Position=vec4(q.xy,0.,1.);gl_PointSize=uPx*(1.+.7*sin(ph));}",
 fragmentShader:"varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vec3(1.,.95,.55)*a*a*vA,a*vA);}"}));
const pts=new T.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=20;sceneB.add(pts);
/* neblina: bolitas blandas subiendo al pie de las dos cascadas (posiciones en la referencia) */
const FALLS=[[92,672],[502,662]],NM=36,mg=keep(new T.BufferGeometry()),mp=new Float32Array(NM*3),mh=new Float32Array(NM);
for(let i=0;i<NM;i++){const f=FALLS[i%2];mp[i*3]=f[0];mp[i*3+1]=f[1];mp[i*3+2]=i%2?-1:1;mh[i]=Math.random()}
mg.setAttribute("position",new T.BufferAttribute(mp,3));mg.setAttribute("ph",new T.BufferAttribute(mh,1));
const MU={uT:U.uT,uSc:U.uSc,uOf:U.uOf,uSway:U.uSway,uS:{value:1}};
const mm=keep(new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:MU,
 vertexShader:"attribute float ph;uniform float uT,uS;uniform vec2 uSc,uOf,uSway;varying float vA;"+GL+
 "void main(){float l=fract(uT*.22+ph);vec2 r=vec2(position.x/756.,1.-position.y/1344.);r+=vec2(sin(ph*40.)*.03*l+(ph-.5)*.06,l*.045);r+=uSway*.5;vec2 s=(r-uOf)/uSc;gl_Position=vec4(s*2.-1.,0.,1.);gl_PointSize=uS*(26.+l*70.)*(.7+ph*.6);vA=sin(l*3.1416)*.5;}",
 fragmentShader:"varying float vA;"+GL+"void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float n=fb(p*4.+vA*9.);float a=smoothstep(1.,.15,d)*(.5+.5*n)*vA;gl_FragColor=vec4(vec3(.95,.98,1.),a);}"}));
const mist=new T.Points(mg,mm);mist.frustumCulled=false;mist.renderOrder=19;sceneB.add(mist);

/* ---------------- Alan: el GLB del juego en 3D real, sobre el pasto ---------------- */
const sceneC=new T.Scene(),camPx=new T.OrthographicCamera(0,1,1,0,-50,50);
const hemi=new T.HemisphereLight(0xfff0d8,0x5f7a34,1.15),sun=new T.DirectionalLight(0xffe2b0,2.4),rim=new T.DirectionalLight(0xffd0a0,.9),fill=new T.DirectionalLight(0x9fc4ff,.35);
sun.position.set(-2,2.6,3);rim.position.set(3,1.5,-2);fill.position.set(2,.5,3);sceneC.add(hemi,sun,rim,fill);
const alan=new T.Group();sceneC.add(alan);let mixer=null,acts=null,ah=1,ready=0,cyc=0;
const LD=window.GLTFLoaderLocal||window.DR_GLTFLoader;
{const e=document.getElementById("drChi_alan");if(e&&LD){try{const s=atob(e.textContent.trim()),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
 new LD().parse(a.buffer,"",g=>{const o=g.scene;o.traverse(c=>{if(c.isMesh){c.frustumCulled=false}});const b=new T.Box3().setFromObject(o);ah=Math.max(b.getSize(new T.Vector3()).y,.01);o.position.y=-b.min.y;
  const holder=new T.Group();holder.add(o);alan.add(holder);
  mixer=new T.AnimationMixer(o);const A=n=>{const c=g.animations.find(a=>a.name===n);return c?mixer.clipAction(c):null};
  const ch=A("cheer"),rs=A("jump_down");acts={ch,rs};if(rs){rs.play();rs.time=3.6;rs.timeScale=0;rs.setEffectiveWeight(0)}if(ch){ch.play();ch.timeScale=.85}ready|=2},e=>console.warn("DIO alan",e))}catch(e){console.warn("DIO alan",e)}}}
/* sombra de contacto */
const shc=document.createElement("canvas");shc.width=shc.height=64;{const x=shc.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(10,25,0,.5)");g.addColorStop(1,"rgba(10,25,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64)}
const shT=keep(new T.CanvasTexture(shc)),shadow=new T.Mesh(keep(new T.PlaneGeometry(1,1)),keep(new T.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false})));shadow.renderOrder=-1;sceneC.add(shadow);
function animAlan(dt,t){if(!mixer||!acts)return;cyc+=dt;const L=acts.ch?acts.ch.getClip().duration/acts.ch.timeScale:12,P=L+4.5,c=cyc%P;
 const rest=c>L-.6?Math.min(1,(c-(L-.6))/.6)*(c<P-.6?1:Math.max(0,(P-c)/.6)):0;
 if(acts.ch){acts.ch.setEffectiveWeight(1-rest);if(c<dt*1.5)acts.ch.time=0}if(acts.rs)acts.rs.setEffectiveWeight(rest);mixer.update(dt)}

/* ---------------- ciclo ---------------- */
let sx=1,sy=1,lastW=0,lastH=0,dprv=1;
function update(t,dt,W,H){U.uT.value=t;
 const ar=W/H,ia=RW/RH;sx=ar/ia;sy=1;U.uSc.value.set(sx,sy);U.uOf.value.set((1-sx)/2,0);U.uAsp.value=ar;
 const sw=.0045;U.uSway.value.set(Math.sin(t*.31)*sw,Math.sin(t*.23)*sw*.35);
 animAlan(dt,t);
 /* Alan: pies en (372,990) de la referencia; 500 px de referencia por cada unidad de alto del modelo */
 const s=H/RH,ox=(W-RW*s)/2,k=500*s/ah;
 camPx.left=0;camPx.right=W;camPx.top=H;camPx.bottom=0;camPx.updateProjectionMatrix();
 const px=-U.uSway.value.x*1.0*W/sx,py=-U.uSway.value.y*1.0*H/sy;
 alan.scale.setScalar(k);alan.position.set(ox+372*s+px,H-990*s+py,0);alan.rotation.y=Math.sin(t*.25)*.1;
 shadow.scale.set(150*s,48*s,1);shadow.position.set(ox+372*s+px,H-992*s+py,-1);
 PU.uPx.value=3*(window.devicePixelRatio||1);MU.uS.value=s*(window.devicePixelRatio||1);
 lastW=W;lastH=H}
function render(R,W,H){const ac=R.autoClear;R.autoClear=false;R.clear();R.render(sceneA,camN);R.clearDepth();
 const tm=R.toneMapping;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.render(sceneC,camPx);R.toneMapping=tm;R.render(sceneB,camN);R.autoClear=ac}
function dispose(){for(const d of disp){try{d.dispose()}catch(e){}}sceneC.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const m=o.material;for(const k in m)if(m[k]&&m[k].isTexture)m[k].dispose();m.dispose&&m.dispose()}})}
return{update,render,dispose,ready:()=>ready|1,alan};
};
