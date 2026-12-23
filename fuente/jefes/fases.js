/* ===== FASES DE LOS JEFES (22-dic, propuesta aprobada, etapa 3) =====
   Los 5 jefes guardianes tienen ahora 3 fases según su vida: 1) normal · 2) a 2/3 de vida se enfurecen (lo que antes pasaba a la mitad)
   · 3) a 1/3 de vida un ataque nuevo en cadena, siempre con un carril libre y con aviso (sombra, brillo o grieta) antes del golpe.
   Cada jefe llama aquí al cambiar de fase y al caer. Efectos: pausa dramática, sacudida, destello, rugido, cartel "FASE n" y vibración.
   Los sonidos se generan con código (drSfx, de sensacion_inmodule.js); cuando haya archivos de sonido se cambian aquí. */
(function(){
 const S=()=>window.drSfx||{},N=()=>window.drSen||{};
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 const css=document.createElement("style");css.textContent="#drFaseBan{position:fixed;left:0;right:0;top:46%;z-index:58;pointer-events:none;text-align:center;font:900 46px 'Trebuchet MS',sans-serif;color:#fff3c4;text-shadow:0 4px 0 #6b1a04,0 0 18px #ff6a1a,0 0 6px #000;opacity:0;letter-spacing:2px}"+
  "#drFaseBan small{display:block;font:800 15px 'Trebuchet MS',sans-serif;color:#fff;letter-spacing:0;margin:4px auto 0;max-width:80%;text-shadow:0 2px 3px #000}#drFaseBan.f3{color:#ffd0c0;text-shadow:0 4px 0 #4a0808,0 0 22px #ff2a1a,0 0 6px #000}"+
  "#drFaseBan.on{animation:drFaseBan 2.8s ease-out forwards}@keyframes drFaseBan{0%{opacity:0;transform:scale(2.4)}10%{opacity:1;transform:scale(1)}16%{transform:scale(1.08)}22%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(.97)}}";
 document.head.appendChild(css);
 const ban=document.createElement("div");ban.id="drFaseBan";document.body.appendChild(ban);
 window.drFases={
  /* golpe del jugador al jefe: usa el efecto común (drSen.impacto) cuando exista */
  golpe(g,alto,color,final){try{const n=N();n.impacto&&n.impacto(g.position.x,g.position.y+alto,g.position.z-1.5,color,final?2:1)}catch(e){}},
  cambio(nombre,fase,txt){try{ban.className="";ban.innerHTML="FASE "+fase+"<small>"+nombre+": "+txt+"</small>";void ban.offsetWidth;ban.className="on"+(fase===3?" f3":"");
   const s=S(),n=N();s.golpe&&s.golpe(90,28,.7,.26,"sine");s.aire&&s.aire(120,1100,1.0,.12,.8);if(fase===3){[0,3,7,10].forEach((k,i)=>s.nota&&s.nota(196*Math.pow(2,k/12),.35,.07,"sawtooth",.15+i*.09))}
   n.destello&&n.destello();n.sacude&&n.sacude(fase===3?.95:.7);n.pausa&&n.pausa(.3,.04);vib(fase===3?[80,40,80,40,200]:[70,40,140])}catch(e){}},
  final(){try{const s=S(),n=N();n.pausa&&n.pausa(1.5,.3);n.sacude&&n.sacude(.8);n.destello&&n.destello();s.golpe&&s.golpe(70,24,1.2,.3,"sine");s.aire&&s.aire(2400,120,1.3,.14,.7);vib([50,30,50,30,50,30,260])}catch(e){}}
 };
})();
