/* ===== METAS PARA LLEGAR AL GUARDIÁN (24-dic, pedido del dueño) — dentro del módulo del juego =====
   Antes bastaba con llegar a unos metros. Ahora, para que empiecen los atacantes en oleada, los 3 mini jefes y el jefe máximo, en la MISMA carrera hay que:
     correr metros · juntar huevos · saltar obstáculos · esquivar obstáculos y atacantes.
   Números por mundo en cfg.js (economia.metasJefe). Son iguales en todas las dificultades: Difícil y Extremo ya exigen más por velocidad, obstáculos y golpes.
   Qué cuenta:
     huevos: los del marcador (un huevo dorado son 3 y el poder ×2 los duplica).
     saltos: pasar POR ENCIMA de un obstáculo del propio carril (saltar en la pista vacía no suma).
     esquives: cada fila de obstáculos que se pasa sin golpe agachándose o por otro carril, y cada atacante esquivado.
   Al revivir se conservan; al empezar otra carrera parten en 0. Nada de esto da vidas ni premios.
   Si ya están los metros y falta otra cosa, la pista ofrece más seguido lo que falta (ayuda): nadie queda corriendo sin poder terminar.
   Solo en carreras de un jugador en que puede salir el guardián; los duelos siguen por metros (economia.jefeMetros).
   Pruebas: drMetaJ.estado(), drMetaJ.pon({h:..,s:..,e:..}). */
(()=>{const E=()=>window.DR_CFG.economia,POS=()=>window.drPos|0;
 const K=[["m","🏃","metros"],["h","🥚","huevos"],["s","⤴️","saltos"],["e","💨","esquives"]];
 const c={h:0,s:0,e:0},ya={};let hv=0,vL=0,zF=-99,avis=0;
 const pide=p=>{const q=E().metasJefe||{},o={};if(p==null)p=POS();for(const[k]of K){const a=q[k]||[];o[k]=+(a[p]!=null?a[p]:a[a.length-1])||0}return o};
 const hay=()=>{try{return window.drCarreraSolo()&&(!window.drJefeSale||window.drJefeSale(POS()))}catch(e){return false}};
 const pend=()=>hay()&&!window.drBossState().bossDone;
 const v=k=>k==="m"?Math.floor(dist):c[k];
 const falta=()=>{const q=pide(),o={};for(const[k]of K)o[k]=Math.max(0,q[k]-v(k));return o};
 const num=n=>Math.floor(n).toLocaleString("es-CL"),UNO={huevos:"huevo",saltos:"salto",esquives:"esquive",metros:"metro"};
 const texto=()=>{const f=falta(),L=K.filter(x=>f[x[0]]>0).map(([k,,n])=>num(f[k])+" "+(f[k]===1?UNO[n]:n));return L.length>1?L.slice(0,-1).join(", ")+" y "+L[L.length-1]:L[0]||""};
 const M=window.drMetaJ={activa:hay,pide,texto,
  lista:()=>{const f=falta();return K.every(([k])=>!f[k])},
  casi:()=>{const f=falta();return !f.h&&!f.s&&!f.e&&f.m<140},
  pct:()=>{const q=pide();return K.reduce((a,[k])=>a+(q[k]?Math.min(1,v(k)/q[k]):1),0)/K.length},
  pideTxt:p=>{const q=pide(p);return num(q.m)+" m, "+q.h+" huevos, "+q.s+" saltos y "+q.e+" esquives"},
  estado:()=>({m:v("m"),...c,falta:falta(),lista:M.lista()}),pon:o=>Object.assign(c,o)};
 window.drMetaEsq=()=>{if(state!=="play")return;if(pend())c.e++;window.drM100&&window.drM100("e")};
 /* ---------- marcador: lo dibuja carrera.js (diseño jurásico) mientras body tenga drMjOn ---------- */
 const tuto=()=>document.body.classList.contains("drTutOn");
 const pinta=()=>document.body.classList.toggle("drMjOn",state==="play"&&!tuto()&&pend()&&!document.body.classList.contains("drHomeOn"));
 setInterval(()=>{try{pinta()}catch(e){}},120);
 /* ---------- conteo, en cada cuadro ---------- */
 const cero=()=>{c.h=c.s=c.e=0;hv=eggsN;vL=lives;zF=-99;avis=0;for(const[k]of K)ya[k]=false};
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){try{if(state==="play"&&!paused){
   if(tuto()||!window.drCarreraSolo()){hv=eggsN;vL=lives}
   else{/* se cuenta siempre: para el guardián solo mientras falta (c) y para el 100 % del mundo toda la carrera (drM100) */
    const ve=pend(),M1=window.drM100||(()=>{});if(eggsN>hv){if(ve)c.h+=eggsN-hv;M1("h",eggsN-hv)}hv=eggsN;
    if(lives<vL)zF=dist+3;vL=lives;/* la fila en que se golpeó no cuenta */
    const paso=speed*dt*(window.drTS||1);let fila=false,salto=false,gol=false;
    for(const o of all){if(!o.on||!(o.y1>0)||o.z>0||o.z+paso<=0)continue;fila=true;if(o.gol)gol=true;else if(py>.3&&!(o.y0>0)&&Math.abs(o.x-px)<1.3)salto=true}
    if(fila&&!gol&&dist>zF){zF=dist+4;const k=salto?"s":"e";if(ve)c[k]++;M1(k);window.drReac&&window.drReac.pasa(k)}
    if(ve){const f=falta();for(const[k,i,n]of K)if(!f[k]&&!ya[k]&&pide()[k]){ya[k]=true;if(!M.lista())toast(i+" ¡"+n[0].toUpperCase()+n.slice(1)+" completos! Te faltan "+texto(),2.4);beep(1200,.12)}
    /* recordatorio: ya están los metros y falta otra cosa */
    if(!f.m&&!M.lista()&&dist>avis){if(avis)toast("⚔️ Para enfrentar al guardián te faltan "+texto(),2.6);avis=dist+700}}}}
  }catch(e){if(!window._drMjErr){window._drMjErr=1;console.warn("metas",e)}}return _ft&&_ft.apply(this,arguments)};
 /* ayuda: con los metros listos, una de cada tres filas es de lo que falta. Los saltos dejan siempre un carril libre */
 const _sr=spawnRow;spawnRow=function(z){try{if(!tuto()&&pend()&&!falta().m&&Math.random()<.34){const f=falta(),l=Math.floor(Math.random()*3);if(f.h){drSpawnLine("egg",l,z,6,1);return}if(f.s){put("log",l,z);put("log",(l+1)%3,z);drSpawnLine("coin",l,z-1,2,2.4);return}}}catch(e){}return _sr(z)};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();cero()};
})();
