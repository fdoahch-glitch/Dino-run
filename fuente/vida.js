/* ===== VIDA DE LA APP (23-dic): botón Atrás de Android y pantalla encendida ===== */
(function(){
/* Atrás: en carrera pausa; en un menú abierto toca su propio botón de volver; solo desde el inicio sale de la app. Antes sacaba de la app desde cualquier menú. */
const antes=window.drAtras,LBL=/^[\s‹←⬅✕×]*(volver|cerrar|cancelar|atrás)/i;
function arriba(e){const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return!!h&&(h===e||e.contains(h))}
window.drAtras=function(){try{if(antes&&antes())return true;
 const g=window.drGameState&&window.drGameState();if(g&&g.state==="play"&&!g.inMenu&&window.drPausaYa){window.drPausaYa();return true}
 const sh=document.getElementById("drShop");if(sh&&sh.style.display==="block"&&window.drCloseShop){window.drCloseShop();return true}
 for(const b of document.querySelectorAll(".kBack,.l2back,button,[role=button]")){if((b.matches(".kBack,.l2back")||LBL.test(b.getAttribute("aria-label")||b.textContent||""))&&!b.disabled&&arriba(b)){b.click();return true}}
 }catch(e){console.warn(e)}return false};
/* La app mantenía la pantalla encendida SIEMPRE, también en menús y en pausa. Ahora solo corriendo, cargando una carrera o en una sala de red. */
const A=window.DinoAndroid;if(!A||typeof A.mantenerPantalla!=="function")return;let ult=null;
setInterval(()=>{let q=true;try{const l=document.getElementById("drLoading"),n=window.drLanEstado&&window.drLanEstado(),b=document.getElementById("drBoot");
 q=!!(b||window.drCuentoOn||(window.drRunning&&window.drRunning())||(l&&!l.hidden)||window.drReviveTimer||(n&&(n.con||n.rol==="host"))||window.drUpdOcupado)}catch(e){}
 if(q!==ult){ult=q;try{A.mantenerPantalla(q)}catch(e){}}},1000);
})();
