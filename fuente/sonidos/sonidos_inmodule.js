/* ===== SONIDOS GRABADOS (28-dic, pedido del dueño) — dentro del módulo del juego =====
   Reemplaza los pitidos por los efectos de sonidos/*.ogg (hechos con sonidos/hacer.py a partir de grabaciones CC0; ver sonidos/LEEME.md).
   Se bajan de a uno cuando el inicio ya está a la vista. Mientras un sonido no esté listo, o si falta el archivo, suena el pitido de siempre.
   drSon.toca(nombre,{v: volumen, p: tono (1 = normal), t: segundos de espera, fijo: sin variar el tono}, contexto) → false si no pudo.
   PITO traduce cada pitido antiguo (beep) a su sonido: así no hubo que tocar el código de choques, jefes ni T-Rex. */
(()=>{const N="salto salto2 caida moneda huevo fruta choque premio agacha chapoteo escudo roca rompe fosil rugido grunido mordida logro baile d_tripo d_meshy d_atacamatitan d_gonkoken d_stego j_lava j_arbol j_agua j_roca j_ptero".split(" "),BUF={},ULT={},SAL=new WeakMap;
 const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}};
 /* volumen parejo: si suenan varios a la vez, el compresor evita que se rompa el sonido */
 const salida=(c,d)=>{let s=SAL.get(c);if(!s){s=c.createDynamicsCompressor();s.threshold.value=-10;s.knee.value=8;s.ratio.value=6;s.attack.value=.003;s.release.value=.16;s.connect(d);SAL.set(c,s)}return s};
 const D=window.drSon={N,BUF,n:{},toca(k,o,ctx){o=o||{};const b=BUF[k];if(!b)return false;if(!SND.on)return true;try{const c=ctx||A(),n=performance.now();if(!o.t&&n-(ULT[k]||-99)<45)return true;ULT[k]=n;D.n[k]=(D.n[k]|0)+1;
   const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=(o.p||1)*(o.fijo?1:.96+Math.random()*.08);g.gain.value=o.v==null?1:o.v;s.connect(g);g.connect(salida(c,ctx?c.destination:mg));s.start(c.currentTime+(o.t||0));return{corta(){try{const q=c.currentTime;g.gain.cancelScheduledValues(q);g.gain.setValueAtTime(g.gain.value,q);g.gain.linearRampToValueAtTime(0,q+.25);s.stop(q+.3)}catch(e){}}}}catch(e){return false}}};
 const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const baja=async()=>{if(!OC)return;const oc=new OC(1,1,44100);for(const k of N){try{const r=await fetch("sonidos/"+k+".ogg");if(!r.ok)continue;BUF[k]=await oc.decodeAudioData(await r.arrayBuffer())}catch(e){console.warn("sonido",k,e)}await new Promise(f=>setTimeout(f,40))}D.listo=true};
 {const t=setInterval(()=>{if(document.getElementById("drBoot"))return;clearInterval(t);baja()},400)}
 /* pitido antiguo → sonido. null: ya suena en sensacion_inmodule.js cuando se corre solo; en duelo suena el de la derecha */
 const S=(k,v,p)=>()=>D.toca(k,{v,p}),C=(k,v,p)=>()=>BUF[k]&&solo()?true:D.toca(k,{v,p});
 const PITO={"80|0.5|sawtooth":S("rugido"),"90|0.5|sawtooth":S("rugido"),"70|0.8|sawtooth":S("rugido"),"90|0.6|sawtooth":S("grunido"),"160|0.4|sawtooth":S("grunido",.8,1.5),"160|0.25|sawtooth":S("grunido",.8,1.3),"120|0.4|sawtooth":S("mordida"),
  "110|0.35|sawtooth":S("choque"),"400|0.2|square":S("escudo"),"90|0.3|square":S("roca"),"80|0.25|square":S("roca"),"70|0.3|square":S("roca"),"80|0.4|square":S("roca"),"95|0.12|square":S("roca",.55,1.25),"95|0.3|sawtooth":S("rompe"),"300|0.2|square":S("rompe"),
  "880|0.08|":C("huevo"),"940|0.06|":C("huevo"),"1250|0.05|":C("moneda"),"520|0.1|":C("fruta"),"300|0.2|triangle":C("fosil"),"1000|0.2|":C("premio"),"700|0.25|":C("premio"),"900|0.1|":C("salto2"),
  "660|0.25|":S("premio",.75,1.12),"1200|0.25|triangle":S("logro"),"1250|0.15|":S("logro",.7),"1320|0.2|":S("logro"),"1400|0.25|":()=>!!BUF.logro};
 for(const f of[523,659,784,1047])PITO[f+"|0.16|triangle"]=()=>!!(window.drBaila&&window.drBaila.on);/* el récord ya trae su música */
 const _b=beep;beep=function(f,d,t){const q=PITO[f+"|"+d+"|"+(t||"")]||(t==="square"&&d===.12&&f>=150&&f<=230?PITO["300|0.2|square"]:null);if(q&&q())return;return _b(f,d,t)};
 /* rugido de cada guardián al entrar (jefes/entrada_inmodule.js) */
 window.drRugido=n=>{const k=/lava/i.test(n)?"j_lava":/pter/i.test(n)?"j_ptero":/rbol/i.test(n)?"j_arbol":/agua/i.test(n)?"j_agua":/roca/i.test(n)?"j_roca":"rugido";return D.toca(k)?true:false};
})();
