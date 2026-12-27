/* ===== VIDA DE LA APP (23-dic) — dentro del módulo del juego: salir, volver, apagarse, sonido =====
   1) El motor de sonido solo funciona cuando hace falta: descansa en pausa, con el sonido apagado y fuera de la app (gastaba batería).
   2) Lo recogido en una carrera a medias se anota cada 3 s y al pausar o salir. Si el teléfono se apaga o Android cierra la app,
      al volver a abrir se suma una sola vez. endRun (que ya lo suma) borra la nota. */
(()=>{
 const quiere=()=>SND.on&&!document.hidden&&!window.drCuentoOn&&!(state==="play"&&paused&&!window.drReviveTimer);
 window.drSonU=()=>{if(!ac)return;if(quiere()){if(ac.state!=="running")ac.resume()}else if(ac.state==="running")ac.suspend()};
 window.drSonOK=quiere;setInterval(window.drSonU,250);

 const K="drCarreraPend",CL=()=>window.DR_SAVE_KEY||"dr2save";
 const borra=()=>{try{localStorage.removeItem(K)}catch(e){}};
 const anota=window.drAnotaCarrera=()=>{if(ended||inMenu||!(state==="play"||state==="catch"||state==="over"))return;
  if(!(eggsN||coinsN||runGold||runFos))return;
  try{localStorage.setItem(K,JSON.stringify({k:CL(),e:eggsN,c:coinsN,g:runGold,f:runFos,s:score()}))}catch(e){}};
 try{const p=JSON.parse(localStorage.getItem(K)||"null");borra();
  if(p&&p.k===CL()){const n=x=>Math.max(0,Math.min(1e6,Math.floor(Number(x)||0)));SV.eggs+=n(p.e);SV.coins+=n(p.c);SV.gold+=n(p.g);SV.fos+=n(p.f);SV.best=Math.max(SV.best||0,n(p.s));save();
   const t=setInterval(()=>{if(!document.body.classList.contains("drHomeOn")||document.getElementById("drBoot"))return;clearInterval(t);toast("Recuperamos lo que juntaste en tu última carrera: +"+n(p.c)+" monedas y +"+n(p.e)+" huevos",4)},700)}
  else if(p)localStorage.setItem(K,JSON.stringify(p))}catch(e){console.warn(e)}
 setInterval(()=>{if(!paused&&!document.hidden)anota()},3000);
 const _er=endRun;endRun=function(){const r=_er.apply(this,arguments);borra();return r};
})();
