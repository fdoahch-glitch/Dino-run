/* ===== VIDA DE LA APP (23-dic): botón Atrás de Android y pantalla encendida ===== */
(function(){
/* Atrás en carrera = pausa. Los menús los maneja jurasico/puente.js; solo desde el inicio sale de la app. */
const antes=window.drAtras;
window.drAtras=function(){try{if(antes&&antes())return true;const g=window.drGameState&&window.drGameState();if(g&&g.state==="play"&&!g.inMenu&&window.drPausaYa){window.drPausaYa();return true}}catch(e){console.warn(e)}return false};
/* La app mantenía la pantalla encendida SIEMPRE, también en menús y en pausa. Ahora solo corriendo, cargando una carrera o en una sala de red. */
const A=window.DinoAndroid;if(!A||typeof A.mantenerPantalla!=="function")return;let ult=null;
setInterval(()=>{let q=true;try{const l=document.getElementById("drLoading"),n=window.drLanEstado&&window.drLanEstado(),b=document.getElementById("drBoot");
 q=!!(b||window.drCuentoOn||(window.drRunning&&window.drRunning())||(l&&!l.hidden)||window.drReviveTimer||(n&&(n.con||n.rol==="host"))||window.drUpdOcupado)}catch(e){}
 if(q!==ult){ult=q;try{A.mantenerPantalla(q)}catch(e){}}},1000);
})();
