/* ===== DUELO JUSTO (23-dic) — dentro del módulo de red (DRN): misma pista, misma salida, misma versión =====
   1) Pista: la semilla de la carrera decide filas, separación, meteoritos, clima, persecución y tiradas de los jefes (drAzar, en prelude.js).
      Lo único que cambia entre los dos teléfonos es lo que apunta al jugador (un jefe ataca el carril de cada uno).
   2) Salida: la pista queda quieta hasta que los DOS teléfonos ya dibujan bien; el anfitrión mide la demora de la red y los dos ven el mismo 3-2-1.
   3) Versión: DR_RED_V es la huella del juego; con huellas distintas la pista no sería la misma, así que no se empieza. */
{
 window.drEnDuelo=drEnDuelo;
 const YO=()=>performance.now(),CUENTA=3000,MAX=30000;
 /* ---------- separación entre filas: depende de los metros de pista, no de los cuadros de cada teléfono ---------- */
 let D=0;const V0={easy:9,medium:BASE,hard:32,extreme:38};
 window.drHueco=x=>{if(!drEnDuelo())return x;const v=Math.min(drDifficultyMax,Math.sqrt(Math.pow(V0[drDifficulty]||BASE,2)+2*ACC*drDifficultyAccel*D)),g=Math.max(15,v*.85)+6*window.drAzar("hueco");D+=g*drDifficultySpacing;return g};
 /* ---------- versión ---------- */
 window.drVer=()=>{let b=0;try{b=+((/juego (\d+)/.exec(window.DinoAndroid.version())||[])[1]||0)}catch(e){}return{v:window.DR_RED_V||"",b}};
 window.drVerMal=(v,b)=>{const y=window.drVer();if(v===y.v)return"";b=Number(b)||0;
  if(!v||(b&&y.b&&b<y.b))return"El otro teléfono tiene una versión anterior del juego. Debe tocar ⟳ Actualización para poder correr juntos.";
  if(b&&y.b&&b>y.b)return"Tu juego está atrasado. Toca ⟳ Actualización para poder correr juntos.";
  return"Los dos teléfonos tienen versiones distintas del juego. Toquen ⟳ Actualización en los dos."};
 /* ---------- salida sincronizada ---------- */
 let E=null;const el=document.createElement("div");el.id="drDueloIni";
 el.style.cssText="position:fixed;left:6%;right:6%;top:36%;z-index:70;display:none;pointer-events:none;text-align:center;color:#fff3c4;font-family:'Trebuchet MS',sans-serif;font-weight:900;text-shadow:0 4px 0 #3a1c04,0 0 14px #000";document.body.appendChild(el);
 let ult="";const pinta=(t,g)=>{if(t===ult)return;ult=t;el.style.display=t?"block":"none";el.style.fontSize=g?"96px":"24px";el.textContent=t};
 const suelta=()=>{E=null;window.drEspera=false;pinta("")};
 const rival=()=>(DRN.opp&&DRN.opp.name)||DRN.partnerName||"tu rival";
 const cuenta=ms=>{if(E&&!E.ya){E.ya=true;E.q=Math.max(0,ms)}};
 const manda=()=>{const m=E.rtt||0;drNetSend({type:"ya",en:CUENTA-m/2});cuenta(CUENTA)};
 window.drDueloInicia=()=>{D=0;if(!drEnDuelo()){suelta();return}E={t0:YO(),t:YO(),fr:0,yo:0,el:false,eco:0,rtt:0,ya:false,q:0};window.drEspera=true;pinta("Esperando a "+rival()+"…");
  /* listo de verdad = 8 cuadros seguidos sin tirones (los primeros compilan materiales) */
  const e=E;let a=0;const f=t=>{if(E!==e||e.yo)return;e.fr=a&&t-a<100?e.fr+1:0;a=t;requestAnimationFrame(f)};requestAnimationFrame(f)};
 setInterval(()=>{if(!E)return;const n=YO(),dt=Math.min(250,n-E.t);E.t=n;
  if(!drEnDuelo()||state!=="play"){suelta();return}
  if(paused||document.hidden)return;
  if(E.ya){E.q-=dt;if(E.q<=0){suelta();beep(1200,.25);return}const k=String(Math.max(1,Math.ceil(E.q/1000)));if(k!==ult)beep(700,.1);pinta(k,true);return}
  if(DRN.opp&&DRN.opp.fuera){cuenta(CUENTA);return}
  if((E.fr>=8||n-E.t0>6000)&&(!E.yo||n-E.yo>2000)){E.yo=n;drNetSend({type:"listo"})}
  if(DRN.role==="host"){if(E.yo&&E.el&&!E.eco){E.eco=n;drNetSend({type:"eco"})}else if(E.eco&&n-E.eco>1500)manda()}
  if(n-E.t0>MAX+(DRN.role==="host"?0:4000)){if(DRN.role==="host")manda();else cuenta(CUENTA)}
 },40);
 const _m=drNetMessage;drNetMessage=function(m,via){const t=m&&m.type;
  if(t==="listo"){if(DRN.role==="host"&&DRN.active&&(!E||E.ya))drNetSend({type:"ya",en:E?E.q:0});else if(E)E.el=true;return}
  if(t==="eco"){drNetSend({type:"eco2"});return}
  if(t==="eco2"){if(E&&E.eco&&!E.ya){E.rtt=Math.min(1500,YO()-E.eco);manda()}return}
  if(t==="ya"){cuenta(Math.min(CUENTA,Number(m.en)||0));return}
  return _m(m,via)};
 /* ---------- corte de la red: se vuelve a la misma carrera (lan.js hace la reconexión) ---------- */
 window.drNetRec=false;
 window.drNetRecon=v=>{window.drNetRec=!!v;if(!DRN.active)return;if(DRN.finished&&!(DRN.opp&&DRN.opp.done))showNetResult();updateRemoteModel()};
 window.drNetReenvia=()=>{if(E&&!E.ya)E.yo=0;if(DRN.active&&DRN.finished&&DRN.mine!=null)drNetSend({type:"finish",score:DRN.mine,name:drPlayerName()})};
}
