/* ===== SENSACIÓN AL JUGAR (22-dic, propuesta aprobada, etapa 1: sin archivos de sonido) — dentro del módulo del juego =====
   Todo lo que se oye se genera con código (osciladores y ruido filtrado). La música y los sonidos reales vienen en la etapa final.
   Solo en carreras de un jugador (window.drCarreraSolo). Partículas: usa el mismo sistema liviano de chispas de poderes_inmodule.js (un solo dibujo).
   - Salto: ¡fuuum! + polvo + estirar a Alan; aterrizaje: golpe sordo + nube + achatar + cámara que baja un poco.
   - Choque: pausa de 0,09 s, sacudida, destello rojo de bordes, corazón roto y vibración fuerte.
   - Fruta, monedas y huevos: sonido que sube de tono en cadena; premios (huevo dorado, fósil, corazón): fanfarria corta.
   - 23-dic: vibración distinta por acción (VIB), cámara con resortes que acompaña saltos, caídas, cambios de carril y golpes, estela
     de cada moneda y huevo hasta su contador, chispazo en el punto del choque y salto guardado (deslizar justo antes de caer ya no se pierde).
   - Poder a punto de acabar: tic-tac los últimos 2 s. Cada mundo levanta su propio polvo al pisar (ceniza, arena, hojas, salpicadura, tierra). */
(()=>{const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}},POS=()=>window.drPos|0,R=Math.random;
 const X=()=>window.drFx2||{};
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};/* pasa por vibra.js: opción de apagado y prioridad */
 const VIB={carril:16,salto:24,doble:[18,28,30],agacha:20,moneda:15,premio:[25,45,45],golpe:[130,45,90],escudo:[60,35,35],porPoco:[18,30,18],rompe:35,fin:[200,60,260]};
 /* ---------- sonido generado: golpes y roces (ruido filtrado + tonos que bajan o suben) ---------- */
 let nb=null;const ruidoBuf=c=>{if(nb&&nb.sampleRate===c.sampleRate)return nb;const n=c.sampleRate|0,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.4+(R()*2-1)*.6;d[i]=v}return nb=b};
 /* roce o golpe de aire: f0→f1 (Hz), dur (s), vol */
 const aire=(f0,f1,dur,vol,q)=>{try{const c=A(),n=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=ruidoBuf(c);s.loop=true;f.type="bandpass";f.Q.value=q||1.2;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),n+dur);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+Math.min(.04,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,n+dur);s.connect(f);f.connect(g);g.connect(mg);s.start(n,R()*.5);s.stop(n+dur+.02)}catch(e){}};
 /* golpe grave: tono que cae */
 const golpe=(f0,f1,dur,vol,ty)=>{try{const c=A(),n=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=ty||"sine";o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),n+dur);g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.0001,n+dur);o.connect(g);g.connect(mg);o.start(n);o.stop(n+dur+.02)}catch(e){}};
 const nota=(f,dur,vol,ty,t0)=>{try{const c=A(),n=c.currentTime+(t0||0),o=c.createOscillator(),g=c.createGain();o.type=ty||"triangle";o.frequency.value=f;g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+.012);g.gain.exponentialRampToValueAtTime(.0001,n+dur);o.connect(g);g.connect(mg);o.start(n);o.stop(n+dur+.02)}catch(e){}};
 window.drSfx={aire,golpe,nota};/* los usan los mundos y los jefes */
 const son=(k,v,p,fijo)=>!!(window.drSon&&window.drSon.toca(k,{v,p,fijo}));/* sonido grabado (sonidos/); si aún no carga, el generado */
 const PENTA=[0,2,4,7,9,12,14,16,19,21];/* escala de cinco notas: nunca desafina */

 /* ---------- polvo de cada mundo (posición 0 Hornitos · 1 Atacama · 2 Toqui · 3 Loma Koken · 4 Cerro Guido) ---------- */
 const POLVO=["#bdaa98","#ecc98a","#a9c278","#c4ecff","#d2c4a6"];
 const polvo=(x,z,n,f)=>{const F=X();if(!F.chispa)return;const c=POLVO[POS()]||"#d8c8a8";for(let i=0;i<n;i++){const a=(R()-.5)*3.2,v=(f||2.2)*(.4+R());F.chispa(x+(R()-.5)*.6,.12,z+(R()-.5)*.5,Math.sin(a)*v,.8+R()*1.4,Math.abs(Math.cos(a))*v*.4+.4,c,.35+R()*.3)}};

 /* ---------- capas de pantalla: destello rojo de bordes y corazón roto ---------- */
 const css=document.createElement("style");css.textContent="#drGolpeFx{position:fixed;inset:0;z-index:55;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,40,20,0) 48%,rgba(210,10,10,.55) 100%);transition:opacity .38s ease-out}#drGolpeFx.on{opacity:1;transition:none}"+
 "#drCorRoto{position:fixed;left:50%;top:24%;z-index:56;pointer-events:none;font-size:68px;line-height:1;transform:translate(-50%,0) scale(.4);opacity:0;filter:drop-shadow(0 4px 6px #0008)}#drCorRoto.on{animation:drCorRoto 1.05s ease-out forwards}@keyframes drCorRoto{0%{opacity:0;transform:translate(-50%,10px) scale(.3)}18%{opacity:1;transform:translate(-50%,0) scale(1.25)}35%{transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}";
 document.head.appendChild(css);
 const fx=document.createElement("div");fx.id="drGolpeFx";document.body.appendChild(fx);
 const cor=document.createElement("div");cor.id="drCorRoto";cor.textContent="💔";document.body.appendChild(cor);
 const destello=()=>{fx.classList.add("on");void fx.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>fx.classList.remove("on")))};
 const corRoto=()=>{cor.classList.remove("on");void cor.offsetWidth;cor.classList.add("on")};

 /* ---------- estado ---------- */
 let sq=0,sqT=0,salG=0,vibM=0,paro=0,paroF=.05,t0=performance.now(),wasAir=false,topAir=0,cadena=0,cadT=0,tic=0,lastLane=-1;
 const hoy=()=>performance.now()/1000;

 /* ---------- cámara con resortes: siempre vuelve sola a su sitio y se mueve igual a 60, 90 o 120 cuadros ----------
    alt = altura (acompaña el salto y se hunde al caer) · incl = inclinación al cambiar de carril · fondo = retroceso al chocar.
    Se apaga con "Movimiento de cámara" en Configuración. */
 const resorte=w=>({x:0,v:0,w}),alt=resorte(11),incl=resorte(9),fondo=resorte(10);
 const mueve=(s,meta,dt)=>{const d=s.x-meta,e=Math.exp(-s.w*dt),q=(s.v+s.w*d)*dt;s.v=(s.v-s.w*q)*e;s.x=meta+(d+q)*e};
 const quieta=()=>{for(const s of[alt,incl,fondo])s.x=s.v=0};
 let camT=performance.now();
 /* sacudida: temblor suave de ondas en vez de un salto al azar por cuadro; sigue vivo durante la pausa del golpe */
 window.drTiembla=(eje,k)=>{if(!k)return 0;const t=performance.now()/1000;return k*(eje?Math.sin(t*67+1.3)*.6+Math.sin(t*101)*.4:Math.sin(t*59)*.6+Math.sin(t*89+.7)*.4)};

 /* ---------- chispazo del choque: una estrella que se abre en el punto exacto del golpe ---------- */
 const estT=(()=>{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");g.translate(64,64);const pico=(n,a,b,col)=>{g.beginPath();for(let i=0;i<n*2;i++){const r=i%2?b:a*(i%4?1:.78),q=i/n*Math.PI;g[i?"lineTo":"moveTo"](Math.sin(q)*r,-Math.cos(q)*r)}g.closePath();g.fillStyle=col;g.fill()};pico(10,62,30,"#ff7a1a");pico(10,50,24,"#ffd84b");pico(10,34,17,"#ffffff");const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 const estr=[0,1].map(()=>{const m=new T.Sprite(new T.SpriteMaterial({map:estT,transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));m.visible=false;m.renderOrder=20;m.t=0;sc.add(m);return m});let estI=0;
 const chispazo=(x,y,z,tam)=>{const m=estr[estI=(estI+1)%2];m.t=.26;m.tam=tam||2.6;m.position.set(x,y,z);m.material.rotation=R()*6.28;m.scale.setScalar(.01);m.visible=true};
 const chispazos=dt=>{for(const m of estr){if(!m.visible)continue;m.t-=dt;if(m.t<=0){m.visible=false;continue}const k=1-m.t/.26;m.scale.setScalar(m.tam*(.45+.55*Math.min(1,k*3.2)));m.material.opacity=k<.45?1:1-(k-.45)/.55}};

 /* ---------- estela de monedas y huevos: del punto donde se recogen hasta su contador ----------
    Hasta 12 a la vez, 11 puntos cada una, en un solo dibujo. Los puntos se calculan delante de la cámara, sin crear objetos al jugar. */
 const NC=12,NP=11,cP=new Float32Array(NC*NP*3),cC=new Float32Array(NC*NP*3),cS=new Float32Array(NC*NP);
 const cg=new T.BufferGeometry;cg.setAttribute("position",new T.BufferAttribute(cP,3));cg.setAttribute("color",new T.BufferAttribute(cC,3));cg.setAttribute("tam",new T.BufferAttribute(cS,1));
 const cm=new T.ShaderMaterial({uniforms:{alto:{value:800}},transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false,blending:T.AdditiveBlending,
  vertexShader:"attribute vec3 color;attribute float tam;varying vec3 vC;uniform float alto;void main(){vC=color;gl_Position=projectionMatrix*vec4(position,1.);gl_PointSize=tam*alto*projectionMatrix[1][1]*.5/max(.1,-position.z);}",
  fragmentShader:"varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-r);gl_FragColor=vec4(vC*(a*a+smoothstep(.45,.2,r)*.8),1.);}"});
 const estela=new T.Points(cg,cm);estela.frustumCulled=false;estela.renderOrder=21;sc.add(estela);let listo=false,vivos=0;
 estela.onBeforeRender=r=>{const t=r.getRenderTarget();cm.uniforms.alto.value=t?t.height:r.domElement.height};estela.onAfterRender=()=>{listo=true};/* se dibuja vacía una vez al cargar: así la primera moneda no da un tirón */
 const COM=Array.from({length:NC},()=>({on:false,t:0,d:.5,a:new T.Vector3,m:new T.Vector3,b:new T.Vector3,c:new T.Color}));let comI=0;
 /* lugar del contador en la pantalla (-1..1); se mide una vez por carrera */
 let cont={};addEventListener("resize",()=>{cont={}});
 const lugar=k=>{let q=cont[k];if(q)return q;q={x:k==="coin"?.7:.3,y:.82};const e=document.getElementById(k==="coin"?"j-hmo":"j-hhu"),r=e&&e.getBoundingClientRect();
  if(r&&r.width>0){q.x=(r.left+r.width/2)/innerWidth*2-1;q.y=1-(r.top+r.height/2)/innerHeight*2;cont[k]=q}return q};
 const lanza=(o,k,col)=>{const c=COM[comI=(comI+1)%NC],q=lugar(k),D=5,h=Math.tan(cam.fov*Math.PI/360)*D;cam.updateMatrixWorld();
  c.a.set(o.x,(o.y||0)+.35,o.z).applyMatrix4(cam.matrixWorldInverse);if(c.a.z>-1)c.a.z=-1;c.b.set(q.x*h*cam.aspect,q.y*h,-D);
  c.m.lerpVectors(c.a,c.b,.35);c.m.x+=(c.a.x<=c.b.x?-1:1)*(.9+R()*.7);c.m.y-=.5;c.c.set(col);c.t=0;c.d=.46+R()*.08;c.on=true;vivos++};
 const estelas=dt=>{estela.visible=vivos>0||!listo;if(!vivos)return;let n=0;
  for(let i=0;i<NC;i++){const c=COM[i];if(c.on){c.t+=dt;if(c.t>c.d+.2)c.on=false;else n++}
   for(let j=0;j<NP;j++){const p=i*NP+j,u=(c.t-j*.018)/c.d;if(!c.on||u<=0||u>=1){cS[p]=0;continue}
    const e=u*u*(1.6-.6*u),a=(1-e)*(1-e),b=2*e*(1-e),d=e*e,f=1-j/NP;cP[p*3]=c.a.x*a+c.m.x*b+c.b.x*d;cP[p*3+1]=c.a.y*a+c.m.y*b+c.b.y*d;cP[p*3+2]=c.a.z*a+c.m.z*b+c.b.z*d;
    cS[p]=(j?.34*f+.05:.46)*(1+(c.a.z*-.05));cC[p*3]=c.c.r*f;cC[p*3+1]=c.c.g*f;cC[p*3+2]=c.c.b*f}}
  vivos=n;for(const k in cg.attributes)cg.attributes[k].needsUpdate=true};
 const sinEstelas=()=>{for(const c of COM)c.on=false;cS.fill(0);cg.attributes.tam.needsUpdate=true;vivos=0;for(const m of estr)m.visible=false};

 /* despegue (salto, doble salto) */
 const _act=act;act=function(a){const py0=py,j0=jumps,l0=lane,d0=duckT;_act(a);if(state!=="play"||!solo())return;
  if((a==="u"||a==="t")&&(jumps>j0||(py0<=.01&&vy>0))){const doble=jumps===2&&j0===1;salG=0;sq=-.16;sqT=.16;alt.v+=doble?2.2:1.6;son(doble?"salto2":"salto",.8)||aire(doble?700:420,doble?1500:1100,.18,.045,1.6);if(!doble){polvo(px,.2,7,2.4)}else{const F=X();if(F.estalla)F.estalla(px,.9,0,"#ffffff",8,3)}vib(doble?VIB.doble:VIB.salto)}
  else if(a==="u"||a==="t")salG=hoy()+.15;/* todavía en el aire: el salto se guarda 0,15 s y sale al tocar el suelo */
  else{salG=0;if(a==="d"&&duckT>d0){son("agacha",.9)||aire(900,300,.2,.05,.9);polvo(px,.1,6,3);alt.v-=2.2;vib(VIB.agacha)}
   else if((a==="l"||a==="r")&&lane!==l0){aire(500,900,.1,.025,1.4);polvo(px,.15,4,2.2);incl.v+=a==="l"?.55:-.55;vib(VIB.carril)}}};

 /* choque */
 const _hurt=hurt;hurt=function(o,q){const L=lives,sh=shield,iv=inv;_hurt(o,q);if(!solo()||state==="ready")return;
  const ox=o?o.x:px,lado=o?Math.sign(px-o.x)*Math.min(1,Math.abs(px-o.x)):0,oy=o&&o.y0>0?1.9:Math.min(1.3,.5+py);/* punto de contacto: entre Alan y lo que golpeó */
  if(lives<L){paro=.12;paroF=.05;shake=Math.max(shake,.55);destello();corRoto();if(!(window.drSon&&window.drSon.BUF.choque)){golpe(180,38,.32,.22,"sine");aire(2200,200,.35,.12,.8);golpe(520,90,.2,.06,"sawtooth")}vib(lives<=0?VIB.fin:VIB.golpe);sq=.2;sqT=.2;salG=0;
   fondo.v-=9;incl.v+=lado*.9;chispazo((px+ox)/2,oy,.6,2.7);
   const F=X();if(F.estalla){F.estalla((px+ox)/2,oy,.4,"#ff5a3a",18,6);F.estalla(px,.9,.2,"#fff0c0",8,4)}}
  else if(sh&&!shield&&inv>iv){paro=Math.max(paro,.06);paroF=.05;shake=Math.max(shake,.25);if(!(window.drSon&&window.drSon.BUF.escudo)){golpe(900,300,.2,.1,"triangle");aire(3000,800,.25,.09,2)}vib(VIB.escudo);fondo.v-=4;chispazo((px+ox)/2,oy,.6,2.4);const F=X();if(F.estalla)F.estalla(px,1.1,.3,"#8fd6ff",20,5)}};

 /* recoger: tonos que suben en cadena; premios con fanfarria */
 const _col=collect;collect=function(o){const k=(o&&o.k)||"egg";_col(o);if(!solo()||!o)return;
  if(k==="coin"||k==="acoin"){lanza(o,"coin","#ffc21f")}else if(k==="egg"||k==="legg"||k==="gegg")lanza(o,"egg",k==="egg"?"#ffdf9a":"#ffb01f");
  if(k==="coin"||k==="egg"||k==="acoin"||k==="legg"||k==="food"){const t=hoy();cadena=t-cadT<.9?Math.min(cadena+1,PENTA.length-1):0;cadT=t;const f=(k==="food"?523:k==="egg"||k==="legg"?659:784)*Math.pow(2,PENTA[cadena]/12);son(k==="food"?"fruta":k==="egg"||k==="legg"?"huevo":"moneda",.75,Math.pow(2,PENTA[cadena]/12),true)||nota(f,.14,.05,"triangle");if(cadena>=3)nota(f*2,.1,.025,"sine",.03);const tm=performance.now();if(tm-vibM>110){vibM=tm;vib(VIB.moneda)}
   const F=X();if(F.estalla&&k!=="acoin"&&k!=="legg")F.estalla(o.x,(o.y||0)+.9,.3,k==="food"?"#ff9ab0":k==="egg"?"#ffe9c0":"#ffd84b",5,2.2)}
  else if(k==="gegg"||k==="fossil"||k==="relic"||k==="bone"||k==="gbone"){if(!son(k==="fossil"||k==="bone"||k==="gbone"?"fosil":"premio",.9,1,true)){[0,4,7,12].forEach((s,i)=>nota(523*Math.pow(2,s/12),.22,.07,"triangle",i*.07));nota(1046,.5,.04,"sine",.3)}vib(VIB.premio);const F=X();if(F.estalla)F.estalla(o.x,1.1,.3,k==="relic"?"#ff9ab0":"#fff0a0",16,4.5)}};

 /* cada cuadro */
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft(dt);if(state!=="play"||paused||!solo())return;try{
  const ahora=performance.now(),real=Math.min(.1,(ahora-t0)/1000);t0=ahora;
  if(paro>0){paro-=real;window.drTS=Math.min(window.drTS||1,paroF)}
  const air=py>.15;if(air&&py>topAir)topAir=py;
  /* "en el aire" dura hasta tocar el suelo: antes, si un cuadro caía entre 0,03 y 0,15 m, el aterrizaje no se sentía */
  if(air)wasAir=true;if(wasAir&&py<=.01){wasAir=false;const f=Math.min(1,topAir/2.2);if(topAir>.35){sq=.1+.16*f;sqT=.2;alt.v-=7+7*f;POS()===3&&son("chapoteo",.5+.4*f);if(!son("caida",.45+.45*f)){golpe(130,48,.15,.1+.06*f,"sine");aire(300,120,.16,.05+.03*f,.8)}polvo(px,.1,6+Math.round(8*f),2.6+f*2);vib(20+Math.round(22*f))}topAir=0;if(salG>hoy()){salG=0;act("u")}}
  /* imán: lo que viene volando hacia Alan deja una cola dorada */
  if(mag>0){const F=X();if(F.chispa&&R()<real*50){const P=pools[R()<.6?"coin":"egg"],n=P.length,i0=R()*n|0;for(let i=0;i<n;i++){const o=P[(i0+i)%n];if(o.on&&o.z<22&&o.z>1&&Math.abs(o.x-px)>.25){F.chispa(o.x,o.y+.2,o.z+.3,0,.8,2,"#ffc93a",.4);break}}}}
  /* poder a punto de acabar: tic-tac los últimos 2 s */
  if(window.drPodEstado){const e=window.drPodEstado();if(e&&e.L){let m=9;for(const p of e.L)if(p.k!=="shield"&&p.s>0&&p.s<m)m=p.s;if(m<=2){tic+=real;if(tic>=.5){tic=0;nota(m<=1?1318:988,.06,.045,"square")}}else tic=0}}
 }catch(e){if(!window._drSenErr){window._drSenErr=1;console.warn("sensacion",e)}}};

 /* estirar/achatar a Alan, estelas y cámara: después de que el juego coloca al corredor y la cámara */
 const _fc=window.drFxCam;window.drFxCam=function(dt){_fc&&_fc(dt);try{
  const ah=performance.now(),real=Math.min(.05,Math.max(0,(ah-camT)/1000));camT=ah;
  if(!paused){estelas(real);chispazos(real)}
  if(state==="ready"||!solo()){sq=0;quieta();return}
  if(sqT>0&&state==="play"){sqT-=dt;const s=sq*Math.max(0,sqT)/(Math.abs(sq)>.15?.2:.16),g=dino.g,k=(window.drKP||window.drK||1)*(window.drSF?window.drSF():1);if(Math.abs(s)>.004){g.scale.y=k*(1+s);g.scale.x=g.scale.z=k*(1-s*.5)}}else sq=0;
  if(!dr2Cfg.shake){quieta();return}
  const vuela=window.drPrueba&&window.drPrueba.vuelo()>0;/* las alas ya suben la cámara por su cuenta */
  mueve(alt,state==="play"&&!vuela?Math.min(py,3)*.34:0,real);mueve(incl,0,real);mueve(fondo,0,real);
  cam.position.y+=alt.x;cam.position.z+=fondo.x;if(Math.abs(incl.x)>1e-4)cam.rotateZ(incl.x);
 }catch(e){if(!window._drCamErr){window._drCamErr=1;console.warn("camara",e)}}};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();sq=sqT=salG=paro=cadena=tic=0;quieta();sinEstelas();cont={};wasAir=false;topAir=0};
 /* para los demás módulos. impacto: golpe que TÚ das a un jefe o atacante (x,y,z = punto de contacto; fuerza 1 normal, 2 el golpe final) */
 window.drSen={aire,golpe,nota,polvo,corRoto,destello,chispazo,sacude:k=>{shake=Math.max(shake,k)},pausa:(t,f)=>{paro=Math.max(paro,t);paroF=f==null?.05:f},
  impacto(x,y,z,color,fuerza){const f=fuerza||1;chispazo(x,y,z,2.6*f);const F=X();if(F.estalla)F.estalla(x,y,z,color||"#ffd84b",12*f,5);paro=Math.max(paro,.04*f);paroF=.05;shake=Math.max(shake,.2*f);vib(f>1?VIB.golpe:VIB.rompe)},
  rompe(x,z){chispazo(x,1,z,2.2);shake=Math.max(shake,.12);vib(VIB.rompe)},
  porPoco(){window.drReac&&window.drReac.porPoco();vib(VIB.porPoco);aire(1400,500,.22,.06,1);incl.v+=lane<1?.35:lane>1?-.35:0;polvo(px,.1,6,3)},
  estado:()=>({sq,paro,cadena,alt:alt.x,incl:incl.x,fondo:fondo.x,estelas:vivos,salG,shake})};
})();
