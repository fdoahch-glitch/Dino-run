/* ===== SENSACIÓN AL JUGAR (22-dic, propuesta aprobada, etapa 1: sin archivos de sonido) — dentro del módulo del juego =====
   Todo lo que se oye se genera con código (osciladores y ruido filtrado). La música y los sonidos reales vienen en la etapa final.
   Solo en carreras de un jugador (window.drCarreraSolo). Partículas: usa el mismo sistema liviano de chispas de poderes_inmodule.js (un solo dibujo).
   - Salto: ¡fuuum! + polvo + estirar a Alan; aterrizaje: golpe sordo + nube + achatar + cámara que baja un poco.
   - Choque: pausa de 0,09 s, sacudida, destello rojo de bordes, corazón roto y vibración fuerte.
   - Fruta, monedas y huevos: sonido que sube de tono en cadena; premios (huevo dorado, fósil, corazón): fanfarria corta.
   - Poder a punto de acabar: tic-tac los últimos 2 s. Cada mundo levanta su propio polvo al pisar (ceniza, arena, hojas, salpicadura, tierra). */
(()=>{const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}},POS=()=>window.drPos|0,R=Math.random;
 const X=()=>window.drFx2||{};
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 /* ---------- sonido generado: golpes y roces (ruido filtrado + tonos que bajan o suben) ---------- */
 let nb=null;const ruidoBuf=c=>{if(nb&&nb.sampleRate===c.sampleRate)return nb;const n=c.sampleRate|0,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.4+(R()*2-1)*.6;d[i]=v}return nb=b};
 /* roce o golpe de aire: f0→f1 (Hz), dur (s), vol */
 const aire=(f0,f1,dur,vol,q)=>{try{const c=A(),n=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=ruidoBuf(c);s.loop=true;f.type="bandpass";f.Q.value=q||1.2;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),n+dur);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+Math.min(.04,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,n+dur);s.connect(f);f.connect(g);g.connect(mg);s.start(n,R()*.5);s.stop(n+dur+.02)}catch(e){}};
 /* golpe grave: tono que cae */
 const golpe=(f0,f1,dur,vol,ty)=>{try{const c=A(),n=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=ty||"sine";o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),n+dur);g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.0001,n+dur);o.connect(g);g.connect(mg);o.start(n);o.stop(n+dur+.02)}catch(e){}};
 const nota=(f,dur,vol,ty,t0)=>{try{const c=A(),n=c.currentTime+(t0||0),o=c.createOscillator(),g=c.createGain();o.type=ty||"triangle";o.frequency.value=f;g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+.012);g.gain.exponentialRampToValueAtTime(.0001,n+dur);o.connect(g);g.connect(mg);o.start(n);o.stop(n+dur+.02)}catch(e){}};
 window.drSfx={aire,golpe,nota};/* los usan los mundos y los jefes */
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
 let sq=0,sqT=0,camDip=0,camUp=0,paro=0,paroF=.05,t0=performance.now(),wasAir=false,topAir=0,cadena=0,cadT=0,tic=0,lastLane=-1;
 const hoy=()=>performance.now()/1000;

 /* despegue (salto, doble salto) */
 const _act=act;act=function(a){const py0=py,j0=jumps,l0=lane,d0=duckT;_act(a);if(state!=="play"||!solo())return;
  if((a==="u"||a==="t")&&(jumps>j0||(py0<=.01&&vy>0))){const doble=jumps===2&&j0===1;sq=-.16;sqT=.16;camUp=.5;aire(doble?700:420,doble?1500:1100,.18,.045,1.6);if(!doble){polvo(px,.2,7,2.4)}else{const F=X();if(F.estalla)F.estalla(px,.9,0,"#ffffff",8,3)}vib(doble?14:9)}
  else if(a==="d"&&duckT>d0){aire(900,300,.2,.05,.9);polvo(px,.1,6,3);vib(7)}
  else if((a==="l"||a==="r")&&lane!==l0){aire(500,900,.1,.025,1.4);polvo(px,.15,4,2.2);vib(6)}};

 /* choque */
 const _hurt=hurt;hurt=function(o){const L=lives,sh=shield,iv=inv;_hurt(o);if(!solo()||state==="ready")return;
  if(lives<L){paro=.09;paroF=.05;shake=Math.max(shake,.55);destello();corRoto();golpe(180,38,.32,.22,"sine");aire(2200,200,.35,.12,.8);golpe(520,90,.2,.06,"sawtooth");vib([90,30,70]);sq=.2;sqT=.2;
   const F=X();if(F.estalla){F.estalla(px,1,.2,"#ff5a3a",18,6);F.estalla(px,.9,.2,"#fff0c0",8,4)}}
  else if(sh&&!shield&&inv>iv){shake=Math.max(shake,.25);golpe(900,300,.2,.1,"triangle");aire(3000,800,.25,.09,2);vib(35);const F=X();if(F.estalla)F.estalla(px,1.1,.3,"#8fd6ff",20,5)}};

 /* recoger: tonos que suben en cadena; premios con fanfarria */
 const _col=collect;collect=function(o){const k=(o&&o.k)||"egg";_col(o);if(!solo())return;
  if(k==="coin"||k==="egg"||k==="acoin"||k==="legg"||k==="food"){const t=hoy();cadena=t-cadT<.9?Math.min(cadena+1,PENTA.length-1):0;cadT=t;const f=(k==="food"?523:k==="egg"||k==="legg"?659:784)*Math.pow(2,PENTA[cadena]/12);nota(f,.14,.05,"triangle");if(cadena>=3)nota(f*2,.1,.025,"sine",.03);
   const F=X();if(F.estalla&&k!=="acoin"&&k!=="legg")F.estalla(o.x,(o.y||0)+.9,.3,k==="food"?"#ff9ab0":k==="egg"?"#ffe9c0":"#ffd84b",5,2.2)}
  else if(k==="gegg"||k==="fossil"||k==="relic"||k==="bone"||k==="gbone"){[0,4,7,12].forEach((s,i)=>nota(523*Math.pow(2,s/12),.22,.07,"triangle",i*.07));nota(1046,.5,.04,"sine",.3);vib([14,40,22]);const F=X();if(F.estalla)F.estalla(o.x,1.1,.3,k==="relic"?"#ff9ab0":"#fff0a0",16,4.5)}};

 /* cada cuadro */
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft(dt);if(state!=="play"||paused||!solo())return;try{
  const ahora=performance.now(),real=Math.min(.1,(ahora-t0)/1000);t0=ahora;
  if(paro>0){paro-=real;window.drTS=Math.min(window.drTS||1,paroF)}
  const air=py>.15;if(air&&py>topAir)topAir=py;
  if(wasAir&&py<=.03&&!air){const f=Math.min(1,topAir/2.2);if(topAir>.35){sq=.1+.16*f;sqT=.2;camDip=.14+.16*f;golpe(130,48,.15,.1+.06*f,"sine");aire(300,120,.16,.05+.03*f,.8);polvo(px,.1,6+Math.round(8*f),2.6+f*2);vib(8+Math.round(10*f))}topAir=0}
  wasAir=air;
  /* poder a punto de acabar: tic-tac los últimos 2 s */
  if(window.drPodEstado){const e=window.drPodEstado();if(e&&e.L){let m=9;for(const p of e.L)if(p.k!=="shield"&&p.s>0&&p.s<m)m=p.s;if(m<=2){tic+=real;if(tic>=.5){tic=0;nota(m<=1?1318:988,.06,.045,"square")}}else tic=0}}
 }catch(e){if(!window._drSenErr){window._drSenErr=1;console.warn("sensacion",e)}}};

 /* estirar/achatar a Alan y cámara que baja al caer: después de que el juego coloca al corredor */
 const _fc=window.drFxCam;window.drFxCam=function(dt){_fc&&_fc(dt);try{
  if(state!=="play"||!solo()){sq=0;camDip=camUp=0;return}
  if(sqT>0){sqT-=dt;const s=sq*Math.max(0,sqT)/(Math.abs(sq)>.15?.2:.16),g=dino.g,k=(window.drKP||window.drK||1)*(window.drSF?window.drSF():1);if(Math.abs(s)>.004){g.scale.y=k*(1+s);g.scale.x=g.scale.z=k*(1-s*.5)}}else sq=0;
  if(camDip>0){camDip=Math.max(0,camDip-dt*.9);cam.position.y-=camDip*Math.min(1,camDip*8)}
  if(camUp>0){camUp=Math.max(0,camUp-dt*1.6);cam.position.y+=camUp*.06}
 }catch(e){}};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();sq=sqT=camDip=camUp=paro=cadena=tic=0;wasAir=false;topAir=0};
 window.drSen={aire,golpe,nota,polvo,corRoto,destello,sacude:k=>{shake=Math.max(shake,k)},pausa:(t,f)=>{paro=Math.max(paro,t);paroF=f==null?.05:f},estado:()=>({sq,paro,cadena})};
})();
