/* ===== MÚSICA REAL (25-dic) — dentro del módulo del juego =====
   Temas en www/musica/*.ogg (Opus): inicio, uno por mundo (por posición, window.drPos) y uno para todos los jefes. Reemplazan a la melodía de
   osciladores, que queda solo de respaldo si un archivo no se puede leer. Pasan por "mus" y "mg": el botón de sonido, la pausa y salir de la app
   (vida_inmodule.js) siguen mandando sin cambios.
   - El tema se cruza con el anterior en 0,9 s. Mientras el nuevo se lee sigue sonando el que había: nunca hay un silencio de carga.
   - Bucle exacto: cada archivo trae @@BORDE@@ s de más a cada lado y se repite solo el trozo del medio (T.l segundos), sin corte.
   - Memoria: un tema abierto ocupa unos 23 MB, así que se guardan solo los dos últimos usados. */
(()=>{
 const TEMA=@@TEMAS@@,BORDE=@@BORDE@@,MUNDO=["hornitos","tolar","toqui","loma_koken","cerro_guido"],
  JEFES=["drJefeFinal","drTrexFinal","drGolemBoss","drArbolBoss","drColoso","drGolemAgua"],CRUCE=.9,MAX=2;
 const vieja=musicTick,buf=new Map,falla=new Map;let son=null,cargando="";
 const jefe=()=>(window.drEntrada&&window.drEntrada.on)||JEFES.some(k=>window[k]&&window[k].on);
 const quiero=()=>inMenu||state==="ready"?"inicio":jefe()?"jefe":MUNDO[window.drPos|0]||"hornitos";
 /* más baja en la carrera, para que se oigan monedas y avisos; y al perder */
 const vol=()=>inMenu||state==="ready"?.6:state==="play"?(jefe()?.55:.5):.3;
 const carga=async k=>{cargando=k;try{const r=await fetch("musica/"+k+".ogg");if(!r.ok)throw new Error("HTTP "+r.status);
   const b=await ac.decodeAudioData(await r.arrayBuffer());if(b.duration<TEMA[k]+BORDE)throw new Error("archivo corto "+b.duration);buf.set(k,b);falla.delete(k);
   for(const q of buf.keys()){if(buf.size<=MAX)break;if(q!==k&&!(son&&son.k===q))buf.delete(q)}
  }catch(e){console.warn("música",k,e);const f=falla.get(k)||{n:0};falla.set(k,{n:f.n+1,t:ac.currentTime+5*(f.n+1)})}finally{cargando=""}};
 const calla=(s,d)=>{const n=ac.currentTime;s.g.gain.cancelScheduledValues(n);s.g.gain.setValueAtTime(s.g.gain.value,n);s.g.gain.linearRampToValueAtTime(0,n+d);s.s.stop(n+d+.05)};
 const toca=k=>{const n=ac.currentTime,s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf.get(k);s.loop=true;s.loopStart=BORDE;s.loopEnd=BORDE+TEMA[k];
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(1,n+(son?CRUCE:.35));s.connect(g);g.connect(mus);s.onended=()=>g.disconnect();s.start(n,BORDE);
  if(son)calla(son,CRUCE);son={k,s,g};const b=buf.get(k);buf.delete(k);buf.set(k,b)};
 musicTick=function(){if(!ac||ac.state!=="running"||!SND.on||paused||document.hidden)return;
  const k=quiero();if(son&&son.k===k){mus.gain.setTargetAtTime(vol(),ac.currentTime,.4);return}
  if(buf.has(k)){toca(k);return}
  const f=falla.get(k);if(!cargando&&(!f||f.n<3&&ac.currentTime>f.t))carga(k);
  if(son){if(f&&f.n>2){calla(son,.4);son=null}}else if(f)vieja()};
 window.drMusica={estado:()=>({suena:son&&son.k,cargando,abiertos:[...buf.keys()],fallas:[...falla.keys()],quiero:quiero(),vol:mus?mus.gain.value:0}),nodo:()=>mus};
})();
