/* ===== RUGIDOS DE LOS DINOSAURIOS Y MÚSICA DEL BAILE (28-dic, pedido del dueño) — dentro del módulo del juego =====
   Grabaciones CC0 mezcladas con sonidos/hacer.py (ver sonidos/LEEME.md). Solo reemplazan los pitidos del T-Rex y del raptor y ponen voz a los dinosaurios que bailan:
   el dueño quiso que saltos, monedas, golpes y premios sigan sonando como siempre.
   Se bajan de a uno cuando el inicio ya está a la vista. Mientras un sonido no esté listo, o si falta el archivo, suena el pitido de siempre.
   drSon.toca(nombre,{v: volumen, p: tono (1 = normal), fijo: sin variar el tono}, contexto) → false si no pudo. */
(()=>{const N="rugido grunido d_tripo d_meshy d_atacamatitan d_gonkoken d_stego baile".split(" "),BUF={},ULT={},SAL=new WeakMap;
 /* volumen parejo: si suenan varios a la vez, el compresor evita que se rompa el sonido */
 const salida=(c,d)=>{let s=SAL.get(c);if(!s){s=c.createDynamicsCompressor();s.threshold.value=-10;s.knee.value=8;s.ratio.value=6;s.attack.value=.003;s.release.value=.16;s.connect(d);SAL.set(c,s)}return s};
 const D=window.drSon={N,BUF,n:{},toca(k,o,ctx){o=o||{};const b=BUF[k];if(!b)return false;if(!SND.on)return true;try{const c=ctx||A(),n=performance.now();if(n-(ULT[k]||-99)<45)return true;ULT[k]=n;D.n[k]=(D.n[k]|0)+1;
   const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=(o.p||1)*(o.fijo?1:.96+Math.random()*.08);g.gain.value=o.v==null?1:o.v;s.connect(g);g.connect(salida(c,ctx?c.destination:mg));s.start();return{corta(){try{const q=c.currentTime;g.gain.cancelScheduledValues(q);g.gain.setValueAtTime(g.gain.value,q);g.gain.linearRampToValueAtTime(0,q+.25);s.stop(q+.3)}catch(e){}}}}catch(e){return false}}};
 const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const baja=async()=>{if(!OC)return;const oc=new OC(1,1,44100);for(const k of N){try{const r=await fetch("sonidos/"+k+".ogg");if(!r.ok)continue;BUF[k]=await oc.decodeAudioData(await r.arrayBuffer())}catch(e){console.warn("sonido",k,e)}await new Promise(f=>setTimeout(f,40))}D.listo=true};
 {const t=setInterval(()=>{if(document.getElementById("drBoot"))return;clearInterval(t);baja()},400)}
 /* pitidos del T-Rex y del raptor (tono|duración|onda) → su rugido o gruñido. El resto de los sonidos del juego no se toca */
 const PITO={"80|0.5|sawtooth":["rugido"],"90|0.5|sawtooth":["rugido"],"70|0.8|sawtooth":["rugido"],"90|0.6|sawtooth":["grunido"],"160|0.4|sawtooth":["grunido",.8,1.5],"160|0.25|sawtooth":["grunido",.8,1.3]};
 const ARP=[523,659,784,1047],_b=beep;beep=function(f,d,t){if(t==="triangle"&&d===.16&&ARP.includes(f)&&window.drBaila&&window.drBaila.on)return;/* el récord ya trae la música del baile */
  const q=PITO[f+"|"+d+"|"+t];if(q&&D.toca(q[0],{v:q[1],p:q[2]}))return;return _b(f,d,t)};
 /* entrada de un jefe (jefes/entrada_inmodule.js): solo ruge así si es un dinosaurio; los guardianes siguen con su sonido */
 window.drRugido=n=>/tirano|t-?rex/i.test(n)&&!!D.toca("rugido");
})();
