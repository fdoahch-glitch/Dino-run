/* ===== NIVEL EXTREMO (21-dic) =====
   Bajo/Medio/Alto: resolución interna 1,5× (solo cambian MSAA y detalles). Calidad nunca baja de eso.
   Extremo: opcional (no es el nivel por defecto), para teléfonos potentes. Opciones guardadas en localStorage "drExt":
     resolución 1,5/1,75/2,0×, suavizado MSAA ×4/×8,
     sombras reales (experimental) y nitidez nativa (lienzo a la resolución real, tope 2×).
   Se elige en Ajustes (jurasico/pantallas2.js). ===== */
/* ===== DESBLOQUEAR FPS (28-dic) =====
   Interruptor de Ajustes > Avanzado, igual para todos los niveles de calidad. Apagado: 60 FPS y pantalla a 60 Hz.
   Encendido: sin tope, y la app pide la frecuencia más alta de ESA pantalla. Las apps instaladas antes de esta opción no tienen
   pedirHzMax: solo aceptan 90 o 120, así que se les pide la mayor de las dos que la pantalla tenga. ===== */
(function(){
 const D=window.DinoAndroid,hz=()=>{try{return D&&D.hzSoportados?String(D.hzSoportados()).split(",").map(Number).filter(x=>x>0):[]}catch(e){return[]}};
 const tope=()=>D.pedirHzMax?Math.max(0,...hz()):Math.max(60,...hz().filter(x=>x===90||x===120));
 /* Hz que se alcanzan en esta pantalla; en un navegador, los medidos (0 = aún no se sabe) */
 window.drHzMax=()=>D&&D.pedirHz?tope():window.drHz?window.drHz.raw:0;
 const pide=()=>{try{if(!D||!D.pedirHz)return;if(window.drFpsLibre&&D.pedirHzMax)D.pedirHzMax();else D.pedirHz(window.drFpsLibre?tope():60)}catch(e){}};
 window.drFpsLibrePon=on=>{window.drFpsLibre=!!on;window.drFpsCap=on?Infinity:60;try{localStorage.setItem("drFpsLibre",on?"1":"0")}catch(e){}pide()};
 pide();
})();
(function(){
 const E=window.drExt;
 const natCargado=(window.drExtOn&&E.nat)?1:0;/* el lienzo nativo se decide al cargar: si cambia, se reinicia */
 window.drExtAplicar=function(l){const on=l==="extremo";window.drExtOn=on;if(((on&&E.nat)?1:0)!==natCargado){try{location.reload()}catch(e){}return}};
 const t=setInterval(()=>{if(!window.drQualName)return;clearInterval(t);if(window.drQualName==="extremo")window.drExtAplicar("extremo")},400);
})();
