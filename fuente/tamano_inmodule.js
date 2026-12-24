/* ===== MEDIR TAMAÑOS (24-dic) — dentro del módulo del juego; el panel está en tamano.js =====
   drMedir(true): muestra la pista de verdad, con la cámara de la carrera, el corredor trotando y obstáculos a los lados para comparar.
   No es una carrera: el estado sigue en "ready", no hay choques, puntos, monedas ni jefes. */
(()=>{let t=0,z=0;const limpia=()=>{for(const o of all){o.on=false;o.m.visible=false}};
const fila=q=>{z=1-z;put(z?"vine":"log",0,q);put(z?"log":"vine",2,q)};
window.drMedir=on=>{if(state==="play"||state==="catch")return false;clearInterval(t);t=0;limpia();
 if(on){state="ready";paused=false;lane=1;py=vy=duckT=0;window.drMide=1;fila(16);fila(34);fila(52);t=setInterval(()=>{if(!document.hidden)fila(52)},3000)}else window.drMide=0;
 return true}})();
