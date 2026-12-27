/* ===== NIVEL EXTREMO (21-dic) =====
   Bajo/Medio/Alto: siempre 60 FPS y resolución interna 1,5× (solo cambian MSAA y detalles). Calidad nunca baja de eso.
   Extremo: opcional (no es el nivel por defecto), para teléfonos potentes. Opciones guardadas en localStorage "drExt":
     fps 60/90/120 (la app Android pide ese modo de pantalla), resolución 1,5/1,75/2,0×, suavizado MSAA ×4/×8,
     sombras reales (experimental) y nitidez nativa (lienzo a la resolución real, tope 2×).
   Se elige en Ajustes (jurasico/pantallas2.js). ===== */
(function(){
 const E=window.drExt;
 const esApp=()=>{try{return !!(window.DinoAndroid&&DinoAndroid.pedirHz)}catch(e){return false}};
 const natCargado=(window.drExtOn&&E.nat)?1:0;/* el lienzo nativo se decide al cargar: si cambia, se reinicia */
 window.drExtAplicar=function(l){const on=l==="extremo";window.drExtOn=on;if(((on&&E.nat)?1:0)!==natCargado){try{location.reload()}catch(e){}return}window.drFpsCap=on?E.fps:60;
  try{if(esApp())DinoAndroid.pedirHz(on?E.fps:60)}catch(e){}};
 const t=setInterval(()=>{if(!window.drQualName)return;clearInterval(t);if(window.drQualName==="extremo")window.drExtAplicar("extremo")},400);
})();
