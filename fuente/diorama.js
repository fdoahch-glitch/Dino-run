/* Inicio 3D en vivo, versión "capas pintadas + vida 3D" (13-dic: Alan arreglado, héroe elegible, agua que cae, rendimiento).
   La imagen de referencia del usuario se usa como arte, separada en capas con profundidad (cielo/volcán, selva y
   acantilados, lago, pasto y rocas, palmeras altas). Encima, en vivo: lago con ondas y reflejos, cascadas con
   agua que cae (rayas, gotas y espuma), nubes, humo y brillo del volcán, luciérnagas y el héroe (Alan solo, o Alan sobre
   un dino) en 3D real. El ruido sale de una textura (una lectura en vez de decenas de operaciones por píxel) y cada
   capa calcula lo caro solo donde se ve.
   window.DR_DIO(THREE) → {render(R,W,H),update(t,dt,W,H),dispose(),ready(),setHero(n),hero(),play(cb),reset()} */
window.DR_DIO=function(T){
"use strict";
const UR=window.DR_UIREF||{},RW=756,RH=1344;
const disp=[],keep=o=>(disp.push(o),o);
const ld=new T.TextureLoader();
const tex=(k,srgb)=>{const t=ld.load(UR[k]);if(srgb){t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8}else{t.colorSpace=T.NoColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter}t.magFilter=T.LinearFilter;return keep(t)};
const tBg=tex("bg3",true),tLay=tex("lay",false),tMsk=tex("masks2",false);
/* textura de ruido (4 canales independientes, se repite): reemplaza al ruido por cuentas */
const NZ=(()=>{const n=128,d=new Uint8Array(n*n*4);let s=1234567;for(let i=0;i<d.length;i++){s=(s*1664525+1013904223)>>>0;d[i]=s>>>24}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.colorSpace=T.NoColorSpace;t.generateMipmaps=false;t.needsUpdate=true;return keep(t)})();
const FALLS_PX=[[25,130,428,680],[460,532,400,656],[669,737,412,656]];/* x0,x1,y0,y1 de cada cascada en la referencia */
const EYE=[249,841];/* ojo del dinito detrás de la roca */
const U={uT:{value:0},uMap:{value:tBg},uLay:{value:tLay},uMsk:{value:tMsk},uNz:{value:NZ},uSc:{value:new T.Vector2(1,1)},uOf:{value:new T.Vector2(0,0)},uSway:{value:new T.Vector2(0,0)},uAsp:{value:.5625}};
const GL="float nz1(vec2 p){return texture2D(uNz,p*.0078125).r;}float vn(vec2 p){return texture2D(uNz,p*.0078125).g;}"+
 "float fb2(vec2 p){return texture2D(uNz,p*.0078125).r*.62+texture2D(uNz,p*.01586+.31).g*.38;}float fb(vec2 p){return texture2D(uNz,p*.0078125).r*.5+texture2D(uNz,p*.01586+.31).g*.27+texture2D(uNz,p*.03203+.67).b*.15+texture2D(uNz,p*.06484+.13).a*.08;}";
const VS="varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
const COMMON="precision highp float;uniform float uT,uAsp;uniform sampler2D uMap,uLay,uMsk,uNz;uniform vec2 uSc,uOf,uSway;varying vec2 vUv;"+GL+
 "vec2 ruv(float k){return vUv*uSc+uOf+uSway*k;}"+
 "vec3 bgc(vec2 u){vec2 m=vec2(1.-abs(1.-mod(u.x,2.)),clamp(u.y,0.,1.));vec3 c=texture2D(uMap,m).rgb;if(u.x<0.||u.x>1.)c*=.8;return c;}"+
 "vec4 lay(vec2 u){return texture2D(uLay,vec2(clamp(u.x,0.,1.),clamp(u.y,0.,1.)));}"+
 "vec2 msk(vec2 u){return texture2D(uMsk,vec2(clamp(u.x,0.,1.),clamp(u.y,0.,1.))).rg;}"+
 "vec3 outc(vec3 c){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\nreturn c;}";
const mk=(fs,opt)=>keep(new T.ShaderMaterial(Object.assign({uniforms:U,vertexShader:VS,fragmentShader:COMMON+fs,depthTest:false,depthWrite:false,transparent:true},opt||{})));
const quad=(m,ro)=>{const q=new T.Mesh(keep(new T.PlaneGeometry(2,2)),m);q.frustumCulled=false;q.renderOrder=ro;return q};
const sceneA=new T.Scene(),sceneB=new T.Scene(),camN=new T.OrthographicCamera(-1,1,1,-1,0,10);camN.position.z=1;

/* capa 0: cielo, volcán y montañas lejanas + nubes + humo + brillo de lava (una sola pasada) */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(.15);vec3 c=bgc(u);"+
 "if(u.y>.66){vec4 L=lay(ruv(.5));float sky=(1.-L.r)*(1.-L.g)*smoothstep(.70,.84,u.y);"+
 " if(sky>.01){vec2 q=vec2(u.x*5.76*uAsp,u.y*2.4);float cl=fb(q*1.6+vec2(-uT*.035,0.))*.9+fb(q*3.1+vec2(-uT*.06,3.))*.35;float cm=smoothstep(.55,.95,cl)*smoothstep(.72,.9,u.y)*.55;c=mix(c,vec3(1.,.93,.82),cm*sky);"+
 /* humo: columna que sube desde el cráter (ref. 88,135) y se va hacia la izquierda */
 "  vec2 q2=vec2((u.x-.116)*756.,(u.y-.9)*1344.);float h=q2.y;if(h>-6.&&h<300.&&abs(q2.x)<140.){float cx=-.30*h+sin(h*.035-uT*.8)*5.;float w=9.+h*.26;float d=abs(q2.x-cx)/w;float n=fb(vec2(q2.x*.045,h*.035-uT*.55));float pl=smoothstep(1.05,.25,d+(1.-n)*.55)*pow(clamp(1.-h/300.,0.,1.),.75)*smoothstep(-6.,12.,h);"+
 "   vec3 sm=mix(vec3(.62,.54,.48),vec3(.93,.86,.78),clamp(h/220.,0.,1.));c=mix(c,sm,pl*.7*sky);}"+
 "  if(length(q2)<130.){float g=exp(-length(vec2(q2.x,(q2.y+4.)*1.3))*.07)*(.75+.25*sin(uT*2.3+vn(vec2(uT*.4,1.))*6.));c+=vec3(1.,.5,.15)*g*.55;}}}"+
 "outc(c);}",{transparent:false}),0));

/* capa 1: selva y acantilados (profundidad media) + cascadas con agua que cae */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(.5);vec4 L=lay(u);float a=L.r;if(a<.003)discard;vec2 M=msk(u);float fall=M.g;"+
 "if(fall>.02){"+
 /* el agua se mece de lado a lado y cae: rayas finas a tres velocidades, tramos más oscuros y espuma al pie */
 "  vec2 fp=vec2(u.x*756.,(1.-u.y)*1344.);u.x+=sin(fp.y*.045-uT*3.1)*.0011*fall;"+
 "}"+
 "vec3 c=bgc(u);"+
 "if(fall>.02){vec2 fp=vec2(u.x*756.,(1.-u.y)*1344.);"+
 "  float s1=texture2D(uNz,vec2(fp.x*.060,fp.y*.0052-uT*.62)).r,s2=texture2D(uNz,vec2(fp.x*.105+.3,fp.y*.0082-uT*1.05)).g,s3=texture2D(uNz,vec2(fp.x*.19+.6,fp.y*.0125-uT*1.8)).b;"+
 "  float st=s1*.5+s2*.35+s3*.25;float br=smoothstep(.42,.9,st),dk=smoothstep(.62,.18,s1*.6+s2*.4);"+
 "  c=mix(c,c*vec3(.80,.90,.98),fall*dk*.55);c=mix(c,vec3(.93,.985,1.),fall*br*.62);"+
 "  c+=fall*smoothstep(.8,1.,s3)*.22;"+
 /* espuma que hierve al pie de cada cascada */
 "  for(int i=0;i<3;i++){vec4 F=i==0?vec4(25.,130.,628.,690.):(i==1?vec4(460.,532.,604.,664.):vec4(669.,737.,604.,664.));if(fp.x>F.x-14.&&fp.x<F.y+14.&&fp.y>F.z&&fp.y<F.w){"+
 "   float fo=smoothstep(F.z,F.z+22.,fp.y)*(1.-smoothstep(F.w-18.,F.w,fp.y));float bl=fb(vec2(fp.x*.5,fp.y*.5+uT*5.));c=mix(c,vec3(.97,.99,1.),fo*smoothstep(.3,.8,bl)*.6);}}}"+
 "float ray=smoothstep(.55,1.,u.y)*(.5+.5*sin((u.x*1.3-u.y*.9)*28.+uT*.35));c+=vec3(1.,.86,.6)*ray*.045;"+
 "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),2));

/* lago: ondas, reflejo de la orilla y destellos del sol */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(.5);float a=msk(u).r;if(a<.003)discard;"+
 "vec2 p=u*vec2(40.*uAsp*1.8,40.);vec2 q1=p*vec2(1.,3.)+vec2(uT*.4,uT*.25),q2=p*vec2(2.1,6.)-vec2(uT*.3,-uT*.4);"+
 "float hA=fb2(q1)+fb2(q2)*.6;float hx=fb2(q1+vec2(.4,0.))+fb2(q2+vec2(.4,0.))*.6,hz=fb2(q1+vec2(0.,.4))+fb2(q2+vec2(0.,.4))*.6;"+
 "vec2 n=vec2(hA-hx,hA-hz);float depth=smoothstep(.40,.28,u.y);"+
 "vec3 c=bgc(u+n*.012*(.4+depth));"+
 "float v0=.487;vec2 ur=vec2(u.x+n.x*.03,2.*v0-u.y+n.y*.02);vec3 rf=bgc(ur);float rm=smoothstep(.30,.48,u.y)*.35;c=mix(c,rf,rm*smoothstep(.0,.05,.49-u.y+.02)*.8);"+
 "vec3 tn=vec3(.18,.62,.62);c=mix(c,c*vec3(.92,1.02,1.02)+tn*.04,.5);"+
 "float sp=smoothstep(.80,.97,fb2(p*vec2(3.,9.)+n*6.+uT*vec2(.3,.1)));c+=sp*.28*vec3(1.,.95,.8);"+
 "float fo=smoothstep(.0,.03,.5-abs(u.x-.12))*smoothstep(.505,.49,u.y);c=mix(c,vec3(.95,.98,1.),fo*.18*fb(vec2(u.x*60.,uT*.8+u.y*30.)));"+
 "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),3));

/* capa 2: pasto, rocas y helechos (primer plano; el héroe se para sobre ellos). El dinito detrás de la roca parpadea. */
sceneA.add(quad(mk(
 "void main(){vec2 u=ruv(1.);float a=lay(u).g;if(a<.003)discard;vec3 c=bgc(u);"+
 "float w=fb(vec2(u.x*20.+uT*.6,u.y*60.))*.5+.5;c*=.97+.07*w*smoothstep(.52,.2,u.y);"+
 /* parpadeo: cada ~3,7 s el párpado baja y sube en 0,2 s */
 "vec2 px=vec2(u.x*756.,(1.-u.y)*1344.);vec2 d=(px-vec2("+EYE[0]+".,"+EYE[1]+".))/vec2(8.2,8.);float r=dot(d,d);"+
 "if(r<1.3){float ph=fract(uT/3.7+.31);float bl=smoothstep(0.,.02,ph)*(1.-smoothstep(.034,.058,ph));"+
 " if(bl>.01){vec3 skin=bgc(vec2("+(EYE[0]+3)/RW+","+(1-(EYE[1]-9)/RH)+"));float e=mix(1.,-.2,bl);float lid=smoothstep(e-.05,e+.05,-d.y);"+
 "  float ln=smoothstep(.2,0.,abs(-d.y-e))*.85;vec3 lc=mix(skin,vec3(.22,.13,.05),ln);c=mix(c,lc,lid*smoothstep(1.3,.8,r)*clamp(bl*1.6,0.,1.)+ln*smoothstep(1.2,.7,r)*bl*(1.-lid));}}"+
 "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),4));

/* capa 3: palmeras altas, en la parte de arriba y más cerca de la cámara; se mecen */
sceneA.add(quad(mk(
 "void main(){vec2 u0=ruv(1.35);float sw=sin(uT*.8+u0.x*5.)*.0016*smoothstep(.55,1.,u0.y)+sin(uT*1.7+u0.y*9.)*.0006*smoothstep(.7,1.,u0.y);vec2 u=u0+vec2(sw,0.);float a=lay(u).b;if(a<.003)discard;vec3 c=bgc(u);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"),5));

/* ---------------- partículas: luciérnagas, neblina y gotas de las cascadas ---------------- */
const NP=70,pg=keep(new T.BufferGeometry()),pp=new Float32Array(NP*3),ph=new Float32Array(NP);
for(let i=0;i<NP;i++){pp[i*3]=Math.random()*2-1;pp[i*3+1]=Math.random()*1.5-.85;ph[i]=Math.random()*6.3}
pg.setAttribute("position",new T.BufferAttribute(pp,3));pg.setAttribute("ph",new T.BufferAttribute(ph,1));
const PU={uT:U.uT,uPx:{value:3}};
const pm=keep(new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:PU,
 vertexShader:"attribute float ph;uniform float uT,uPx;varying float vA;void main(){vec3 q=position;q.x+=sin(uT*.35+ph)*.06;q.y+=sin(uT*.27+ph*1.7)*.05;vA=.4+.6*sin(uT*1.6+ph*3.);gl_Position=vec4(q.xy,0.,1.);gl_PointSize=uPx*(1.+.7*sin(ph));}",
 fragmentShader:"varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vec3(1.,.95,.55)*a*a*vA,a*vA);}"}));
const pts=new T.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=20;sceneB.add(pts);
const MU={uT:U.uT,uSc:U.uSc,uOf:U.uOf,uSway:U.uSway,uS:{value:1}};
const FALLS=[[92,672],[502,662],[704,660]],NM=40,mg=keep(new T.BufferGeometry()),mp=new Float32Array(NM*3),mh=new Float32Array(NM);
for(let i=0;i<NM;i++){const f=FALLS[i%3];mp[i*3]=f[0];mp[i*3+1]=f[1];mp[i*3+2]=i%2?-1:1;mh[i]=Math.random()}
mg.setAttribute("position",new T.BufferAttribute(mp,3));mg.setAttribute("ph",new T.BufferAttribute(mh,1));
const mm=keep(new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:MU,
 vertexShader:"attribute float ph;uniform float uT,uS;uniform vec2 uSc,uOf,uSway;varying float vA;"+
 "void main(){float l=fract(uT*.22+ph);vec2 r=vec2(position.x/756.,1.-position.y/1344.);r+=vec2(sin(ph*40.)*.03*l+(ph-.5)*.06,l*.045);r+=uSway*.5;vec2 s=(r-uOf)/uSc;gl_Position=vec4(s*2.-1.,0.,1.);gl_PointSize=uS*(26.+l*70.)*(.7+ph*.6);vA=sin(l*3.1416)*.5;}",
 fragmentShader:"varying float vA;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float n=.5+.5*sin(p.x*13.+vA*20.)*sin(p.y*11.+vA*9.);float a=smoothstep(1.,.15,d)*(.5+.5*n)*vA;gl_FragColor=vec4(vec3(.95,.98,1.),a);}"}));
const mist=new T.Points(mg,mm);mist.frustumCulled=false;mist.renderOrder=19;sceneA.add(mist);
/* gotas: caen por las tres cascadas con gravedad, se estiran y se pierden en la espuma */
const ND=96,dg=keep(new T.BufferGeometry()),dp=new Float32Array(ND*3),dh=new Float32Array(ND*2);
for(let i=0;i<ND;i++){dp[i*3]=i%3;dp[i*3+1]=Math.random();dp[i*3+2]=Math.random();dh[i*2]=Math.random();dh[i*2+1]=.6+Math.random()*.8}
dg.setAttribute("position",new T.BufferAttribute(dp,3));dg.setAttribute("sp",new T.BufferAttribute(dh,2));
const DU={uT:U.uT,uSc:U.uSc,uOf:U.uOf,uSway:U.uSway,uS:{value:1},uF:{value:FALLS_PX.map(f=>new T.Vector4(f[0],f[1],f[2],f[3]))}};
const dm=keep(new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:DU,
 vertexShader:"attribute vec2 sp;uniform float uT,uS;uniform vec2 uSc,uOf,uSway;uniform vec4 uF[3];varying float vA;"+
 "void main(){int k=int(position.x+.5);vec4 F=k==0?uF[0]:(k==1?uF[1]:uF[2]);float l=fract(uT*.34*sp.y+sp.x);float hh=F.w-F.z;"+
 "vec2 px=vec2(mix(F.x+8.,F.y-8.,position.y)+sin(uT*2.+sp.x*30.)*2.5,F.z+8.+l*l*(hh-14.));vec2 r=vec2(px.x/756.,1.-px.y/1344.)+uSway*.5;vec2 s=(r-uOf)/uSc;gl_Position=vec4(s*2.-1.,0.,1.);"+
 "gl_PointSize=uS*(2.6+sp.y*2.2);vA=smoothstep(0.,.06,l)*(1.-smoothstep(.86,1.,l))*.75;}",
 fragmentShader:"varying float vA;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(p*vec2(1.,.55)));gl_FragColor=vec4(vec3(.85,.96,1.)*a,a*vA);}"}));
const drops=new T.Points(dg,dm);drops.frustumCulled=false;drops.renderOrder=18;sceneA.add(drops);

/* ---------------- héroe: Alan solo (saluda y corre) o Alan sobre un dino ---------------- */
const sceneC=new T.Scene(),camPx=new T.OrthographicCamera(0,1,1,0,-2000,2000);
const hemi=new T.HemisphereLight(0xfff0d8,0x5f7a34,1.15),sun=new T.DirectionalLight(0xffe2b0,2.4),rim=new T.DirectionalLight(0xffd0a0,.9),fill=new T.DirectionalLight(0x9fc4ff,.35);
sun.position.set(-2,2.6,3);rim.position.set(3,1.5,-2);fill.position.set(2,.5,3);sceneC.add(hemi,sun,rim,fill);
const alan=new T.Group();sceneC.add(alan);
const LD=window.GLTFLoaderLocal||window.DR_GLTFLoader;
/* alto en px de la referencia y giro de cada héroe */
const HEROES={alan:{id:"drHero_alan",alt:"drChi_alan",h:540,ry:0,name:"Alan"},raptor:{id:"drHero_raptor",h:410,ry:.3,dx:-62,name:"Alan y el Velocirraptor"}};
const H={};/* cargados: {g(Group),ah,mixer,acts,fore,rz0,ready} */
function loadHero(n){if(H[n])return H[n];const d=HEROES[n],e=document.getElementById(d.id)||(d.alt&&document.getElementById(d.alt)),o={g:new T.Group,ah:1,ready:false};H[n]=o;o.g.visible=false;alan.add(o.g);if(!e||!LD)return o;
 try{const s=atob(e.textContent.trim()),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
  new LD().parse(a.buffer,"",g=>{const m=g.scene;m.traverse(c=>{if(c.isMesh)c.frustumCulled=false});const b=new T.Box3().setFromObject(m);o.ah=Math.max(b.getSize(new T.Vector3()).y,.01);m.position.y=-b.min.y;o.cx=-(b.min.x+b.max.x)/2;m.position.x=o.cx;o.cz=-(b.min.z+b.max.z)/2;m.position.z=o.cz;
   const holder=new T.Group;holder.add(m);o.g.add(holder);o.holder=holder;o.m=m;
   if(n==="alan"){const mx=new T.AnimationMixer(m);o.mixer=mx;const A=nm=>{const c=g.animations.find(x=>x.name===nm);return c?mx.clipAction(c):null};
    /* correr: se quita el avance propio del clip (si no, Alan se va y vuelve) */
    const rc=g.animations.find(x=>x.name==="run");if(rc){rc.tracks=rc.tracks.filter(t=>!(/\.position$/.test(t.name)&&!/pelvis|hip/i.test(t.name)));
     for(const t of rc.tracks){if(!/\.position$/.test(t.name))continue;const v=t.values,n3=v.length/3;if(n3<2)continue;const Dx=v[(n3-1)*3]-v[0],Dy=v[(n3-1)*3+1]-v[1],Dz=v[(n3-1)*3+2]-v[2],DL=Math.hypot(Dx,Dy,Dz);if(DL<.05)continue;
      const ux=Dx/DL,uy=Dy/DL,uz=Dz/DL,bn=m.getObjectByName(t.name.replace(/\.position$/,"")),r=bn?bn.position:{x:0,y:0,z:0};for(let q=0;q<n3;q++){const i=q*3,pr=(v[i]-r.x)*ux+(v[i+1]-r.y)*uy+(v[i+2]-r.z)*uz;v[i]-=pr*ux;v[i+1]-=pr*uy;v[i+2]-=pr*uz}}}
    /* saludo: la pose inicial del clip "cheer" (mano en alto, lejos de la cabeza) + el antebrazo que va y viene. No se usa el resto del clip: ahí las manos se cruzaban con el casco. */
    o.acts={ch:A("cheer"),rn:rc?mx.clipAction(rc):null};if(o.acts.ch){o.acts.ch.play();o.acts.ch.timeScale=0;o.acts.ch.time=0}
    if(o.acts.rn){o.acts.rn.play();o.acts.rn.setEffectiveWeight(0);o.acts.rn.timeScale=1.3}
    mx.update(0);o.fore=m.getObjectByName("R_Forearm");o.rz0=o.fore?o.fore.rotation.z:0;o.head=m.getObjectByName("Head");o.lids=[];if(o.head){const hp=[.0019,.6942,.0096];for(const sx of[1,-1]){const ld=new T.Mesh(new T.SphereGeometry(1,18,12),new T.MeshStandardMaterial({color:0xe8b090,emissive:0x4a2a1c,roughness:.7,metalness:0}));{let sk=null;m.traverse(c=>{if(c.isSkinnedMesh&&!sk)sk=c});const bi=sk?sk.skeleton.bones.indexOf(o.head):-1;const v3=new T.Vector3(sx*.0363,.7795,.098);if(bi>=0){v3.applyMatrix4(sk.bindMatrix).applyMatrix4(sk.skeleton.boneInverses[bi])}else v3.set(sx*.0363-hp[0],.7899-hp[1],.098-hp[2]);ld.position.copy(v3)}ld.scale.set(.0235,.0165,.0085);ld._y=.0165;ld.scale.y=.0001;o.head.add(ld);o.lids.push(ld)}}}
   if(n==="raptor")addHands(o,m);
   o.bn=idleBones(n,m);
   o.ready=true;if(cur===n&&!(mode==="run"&&n!=="alan"))o.g.visible=true},e=>console.warn("DIO hero",n,e))}catch(e){console.warn("DIO hero",n,e)}
 return o}
/* el jinete del GLB no trae manos: se le agregan (piel + dedos) al hueso del torso, en las puntas de los antebrazos */
function addHands(o,m){try{if(o.hg){for(const g of o.hg)g.parent&&g.parent.remove(g);o.hg=[]}const bone=m.getObjectByName("tripoSpine_3");if(!bone)return;m.updateMatrixWorld(true);
 const skin=new T.MeshStandardMaterial({color:0xe3a584,roughness:.62,metalness:0}),P=window.__hands||[[.133,.452,.09,0],[.133,.452,-.09,1]];
 for(const h of P){const g=new T.Group,w=new T.Vector3(h[0],h[1],h[2]).applyMatrix4(m.matrixWorld);bone.worldToLocal(w);g.position.copy(w);
  const palm=new T.Mesh(new T.SphereGeometry(.026*(window.__hs||.82),16,12),skin);palm.scale.set(1.1,.85,.8);g.add(palm);
  for(let i=0;i<4;i++){const f=new T.Mesh(new T.CapsuleGeometry(.0065,.022,4,8),skin);f.position.set(.012+i*.0,-.02,(i-1.5)*.011);f.rotation.z=.25;g.add(f)}
  const th=new T.Mesh(new T.CapsuleGeometry(.0075,.02,4,8),skin);th.position.set(-.02,-.008,h[3]?-.02:.02);th.rotation.x=1.1;g.add(th);
  bone.add(g);(o.hg=o.hg||[]).push(g)}}catch(e){console.warn("DIO manos",e)}}
/* animación de espera procedural sobre los huesos (los GLB de jinete no traen clips) */
function idleBones(n,m){const L=[],add=(nm,ax,amp,f,ph)=>{const b=m.getObjectByName(nm.replace(/:/g,""));if(b)L.push({b,ax,amp,f,ph:ph||0,base:b.rotation[ax]})};
 if(n==="alan"){add("Spine01","x",.018,2.1);add("Spine02","x",.02,2.1,.4);add("Head","y",.16,.55);add("Head","x",.05,.9,1)}
 else if(n==="chile"){add("Spine01","x",.03,2.2);add("Spine02","x",.035,2.2,.4);add("Head","y",.22,.6);add("Head","x",.07,1.1,1);add("L_Upperarm","z",.05,1.4);add("R_Upperarm","z",.05,1.4,2);add("Waist","z",.02,1.1)}
 else{for(let i=0;i<5;i++)add("tripo::Tail_"+i,"y",.12+.03*i,2.2,-i*.7);add("tripo::Spine_1","x",.025,2.0);add("tripo::Spine_2","x",.03,2.0,.5);add("tripo::Head_0","y",.18,.6);add("tripo::Head_1","x",.08,1.2,1);add("tripo::Head_2","y",.1,.6,.4)}
 return L}
/* 3D 2.0: logo DinoRun modelado en Blender (heroes/logo3d.glb) y Alan sobre el dinosaurio */
const logoG=new T.Group;sceneC.add(logoG);logoG.visible=false;let logoW=1,v2=false,v2prev=null;
/* el logo ORIGINAL (ui_ref/sign) con volumen: capas apiladas con borde oscuro + capa frontal brillante; se mueve en 3D */
{const u=window.drRefURL&&window.drRefURL("sign");if(u){new T.TextureLoader().load(u,tx=>{tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const ar=tx.image.height/tx.image.width,N=16,st=.0042;
 for(let i=N;i>=0;i--){const f=i===0,k=i/N,m=new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:f?.08:.5,toneMapped:false,depthWrite:true,color:f?0xffffff:new T.Color().setRGB(.34-.2*k,.2-.12*k,.08-.05*k)});
  const p=new T.Mesh(new T.PlaneGeometry(1,ar),m);p.position.z=-i*st;p.frustumCulled=false;logoG.add(p)}
 /* destello que cruza el letrero */
 const sh=new T.Mesh(new T.PlaneGeometry(1,ar),new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{t:{value:0},m:{value:tx}},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D m;uniform float t;varying vec2 v;void main(){float a=texture2D(m,v).a;float d=abs(v.x*.8+v.y*.25-t);float g=smoothstep(.09,0.,d)*.6;gl_FragColor=vec4(vec3(1.,.97,.8),g*a);}"}));
 sh.position.z=.004;sh.frustumCulled=false;logoG.add(sh);logoG.userData.sh=sh;logoW=1;logoG.userData.ok=1;logoG.visible=v2})}}
let cur="alan",mode="idle",tRun=0,runCb=null,runHero="alan";
try{const sv=localStorage.getItem("drHomeHero");if(sv&&HEROES[sv])cur=sv}catch(e){}
function showCur(){for(const k in H)H[k].g.visible=false;const n=(mode==="run")?"alan":cur;const o=loadHero(n);o.g.visible=o.ready}
loadHero("alan");loadHero(cur);
/* sombra de contacto */
const shc=document.createElement("canvas");shc.width=shc.height=64;{const x=shc.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(10,25,0,.5)");g.addColorStop(1,"rgba(10,25,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64)}
const shT=keep(new T.CanvasTexture(shc)),shadow=new T.Mesh(keep(new T.PlaneGeometry(1,1)),keep(new T.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false})));shadow.renderOrder=-1;sceneC.add(shadow);
function heroUpdate(dt,t){const n=(mode==="run")?"alan":cur,o=H[n];if(!o||!o.ready)return;
 if(n==="alan"&&o.mixer){const a=o.acts;
  if(mode==="idle"){const tg=0;o.rw=(o.rw||0)+(tg-(o.rw||0))*Math.min(1,dt*3.5);const rw=o.rw;
   if(a.ch)a.ch.setEffectiveWeight(1-rw);if(a.rn){a.rn.setEffectiveWeight(rw);a.rn.timeScale=1.55}o.mixer.update(dt);
   if(o.fore&&rw<.98)o.fore.rotation.z=o.fore.rotation.z*rw+(o.rz0+(-.5+.3*Math.sin(t*6.2)))*(1-rw);}
  else{const w=Math.min(1,tRun/.16);if(a.ch)a.ch.setEffectiveWeight(1-w);if(a.rn)a.rn.setEffectiveWeight(w);o.mixer.update(dt)}}
 if(o.lids&&o.lids.length){let bb;const ph=(t+.7)%3.6,bl=ph<.18?Math.sin(ph/.18*Math.PI):0,ph2=(t+2.1)%7.3,bl2=ph2<.16?Math.sin(ph2/.16*Math.PI):0;bb=Math.min(1,Math.max(bl,bl2)*1.4);bb=Math.max(bb,window.__lidMin||0);for(const q of o.lids){q.visible=mode!=="run";q.scale.y=Math.max(.0001,q._y*bb)}}
 if(o.bn&&mode==="idle"){const rw=o.rw||0;for(const q of o.bn){const sw=q.base+q.amp*Math.sin(t*q.f+q.ph);q.b.rotation[q.ax]=rw>0.001?q.b.rotation[q.ax]*rw+sw*(1-rw):sw}}
 if(o.holder){const br=1+Math.sin(t*2.1)*.006;o.holder.scale.set(1,br,1);
  if(n!=="alan"){o.holder.position.y=Math.sin(t*1.7)*.012;o.holder.rotation.z=Math.sin(t*1.1)*.018}}}
function setV2(on){on=!!on;if(on===v2)return;v2=on;logoG.visible=on&&!!logoG.userData.ok;if(on){v2prev=cur;cur="raptor";loadHero(cur)}else if(v2prev){cur=v2prev;v2prev=null}showCur()}
function setHero(n){if(!HEROES[n])return;cur=n;try{localStorage.setItem("drHomeHero",n)}catch(e){}loadHero(n);showCur()}
function next(){const ks=Object.keys(HEROES);setHero(ks[(ks.indexOf(cur)+1)%ks.length]);return cur}
/* "Jugar": solo Alan se da vuelta y corre hacia adelante en diagonal; al terminar se llama cb (empieza la carrera) */
function play(cb){if(mode==="run")return false;mode="run";tRun=0;runCb=cb||null;showCur();return true}
function reset(){mode="idle";tRun=0;runCb=null;showCur()}
showCur();

/* ---------------- ciclo ---------------- */
let sx=1,sy=1;
const RUNT=1.15;
function update(t,dt,W,H_){U.uT.value=t;const H$=H_;
 const ar=W/H$,ia=RW/RH;sx=ar/ia;sy=1;U.uSc.value.set(sx,sy);U.uOf.value.set((1-sx)/2,0);U.uAsp.value=ar;
 const sw=.0045;U.uSway.value.set(Math.sin(t*.31)*sw,Math.sin(t*.23)*sw*.35);
 if(mode==="run"){tRun+=dt;if(tRun>=RUNT&&runCb){const f=runCb;runCb=null;try{f()}catch(e){console.warn(e)}}}
 const n=(mode==="run")?"alan":cur;heroUpdate(dt,t);
 const o=H[n],d=HEROES[n];
 /* pies en (372,990) de la referencia; d.h px de referencia por cada unidad de alto del modelo */
 const s=H$/RH,ox=(W-RW*s)/2,k=o&&o.ready?d.h*s/o.ah:1;
 camPx.left=0;camPx.right=W;camPx.top=H$;camPx.bottom=0;camPx.updateProjectionMatrix();
 let px=-U.uSway.value.x*1.0*W/sx+(d.dx||0)*s,py=-U.uSway.value.y*1.0*H$/sy,sc=1,ry=d.ry+Math.sin(t*.25)*.1,hop=0;
 if(mode!=="run"&&n==="alan"&&o&&o.rw)ry+=Math.PI*.82*o.rw;
 if(mode==="run"){const p=Math.min(1,tRun/RUNT),e=p*p*(1.5-.5*p);px+=330*s*e;py-=130*s*e;sc=1+.4*e;ry=d.ry*(1-Math.min(1,tRun/.22))+1.3*Math.min(1,tRun/.22)}
 if(v2&&logoG.visible){const lw=540*s*(W<H$*.62?1.04:1);logoG.scale.setScalar(lw/logoW);logoG.position.set(ox+378*s,H$-292*s,10);const e1=mode==="run"?Math.min(1,tRun/.4):0;logoG.rotation.set(-.06+Math.sin(t*.7)*.04,Math.sin(t*.5)*.32,Math.sin(t*.43)*.012);logoG.position.y+=Math.sin(t*1.2)*5*s+e1*160*s;logoG.position.z=10;if(logoG.userData.sh)logoG.userData.sh.material.uniforms.t.value=((t*.35)%1.8)-.3}
 alan.scale.setScalar(k*sc);alan.position.set(ox+372*s+px,H$-990*s+py,0);alan.rotation.y=ry;
 const sh=sc*(n==="alan"?1:1.35);shadow.scale.set(150*s*sh,48*s*sh,1);shadow.position.set(ox+372*s+px,H$-992*s+py,-1);
 PU.uPx.value=3*(window.devicePixelRatio||1);MU.uS.value=s*(window.devicePixelRatio||1);DU.uS.value=s*(window.devicePixelRatio||1)}
let envOK=false;
function mkEnv(R){envOK=true;try{const pm=new T.PMREMGenerator(R),sc=new T.Scene,g=new T.SphereGeometry(10,32,16),c=[];const P=g.attributes.position,tp=new T.Color(0xa9d4ff),hz=new T.Color(0xfff2d6),bt=new T.Color(0x56822f),cc=new T.Color;
 for(let i=0;i<P.count;i++){const y=P.getY(i)/10;cc.copy(y>0?hz.clone().lerp(tp,Math.pow(y,.6)):hz.clone().lerp(bt,Math.min(1,-y*2)));c.push(cc.r,cc.g,cc.b)}
 g.setAttribute("color",new T.Float32BufferAttribute(c,3));sc.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 const sn=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:0xfff0c0}));sn.position.set(-5,6,6);sn.scale.setScalar(1);sn.lookAt(0,0,0);sn.material.color.multiplyScalar(6);sc.add(sn);
 const rt=pm.fromScene(sc,.03);sceneC.environment=rt.texture;sceneC.environmentIntensity=.85;pm.dispose();disp.push(rt);g.dispose()}catch(e){console.warn("DIO env",e)}}
function render(R,W,H_){if(!envOK)mkEnv(R);const ac=R.autoClear;R.autoClear=false;R.clear();R.render(sceneA,camN);R.clearDepth();
 const tm=R.toneMapping;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.render(sceneC,camPx);R.toneMapping=tm;R.render(sceneB,camN);R.autoClear=ac}
function dispose(){for(const d of disp){try{d.dispose()}catch(e){}}sceneC.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const m=o.material;for(const k in m)if(m[k]&&m[k].isTexture)m[k].dispose();m.dispose&&m.dispose()}})}
return{update,render,dispose,ready:()=>1,heroReady:()=>{const o=H[(mode==="run")?"alan":cur];return!!(o&&o.ready)},alan,setHero,next,hero:()=>cur,heroName:()=>HEROES[cur].name,play,reset,setV2,running:()=>mode==="run",HEROES,dbg:{reHands:(P,s)=>{window.__hands=P;window.__hs=s;const o=H.raptor;addHands(o,o.m)},sceneA,sceneB,sceneC}};
};
