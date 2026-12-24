
/* ===== 42: LAN automática (misma Wi-Fi) en la app Android =====
   El anfitrión toca "Crear sala": la app anuncia la sala en la Wi-Fi (NSD + faro UDP) y espera.
   El otro toca "Unirse a sala": ve la lista de salas, toca una y entra (conexión directa por socket).
   El anfitrión elige mundo y dificultad; cada jugador elige su dinosaurio entre los que tiene desbloqueados.
   Fuera de la app (navegador) no se activa y queda el sistema antiguo. */
(function(){
const A=window.DinoAndroid;
/* carrera en línea: igual que en LAN, no salen "¡Nuevo Récord!" ni la derrota encima del resultado de los dos (el récord igual se guarda) */
setInterval(()=>{const x=window.drNetX,D=x&&x.DRN;if(!D||!D.active||D.mode!=="online")return;for(const i of["drRecord","drDefeat"]){const e=document.getElementById(i);if(e&&!e.hidden)e.hidden=true}
 document.querySelectorAll("#aRecord.on,#aDefeat.on").forEach(e=>e.classList.remove("on"))},100);
/* las pantallas antiguas de código QR ya no existen */
{const q=document.createElement("style");q.textContent="#drHost,#drGuestScan,#drGuestCode{display:none!important}";document.head.appendChild(q)}
if(!A||typeof A.lanCrear!=="function"){
 window.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("#drRed [data-r]");if(!b)return;const r=b.dataset.r;if(r!=="crear"&&r!=="unir")return;e.preventDefault();e.stopImmediatePropagation();
  const m=A?"Para jugar en red local instala la app nueva de Dino Run (versión 109 o más). El botón ⟳ Actualización no basta esta vez.":"Jugar en red local funciona en la app de Dino Run para Android.";
  const x=window.drNetX;try{if(x&&x.dialog)x.dialog(r==="crear"?"Crear sala":"Unirse a sala",m,"📶");else if(x)x.toast(m,4)}catch(_){}},true);
 return}
const X=()=>window.drNetX;
/* si el juego se recarga (actualización) la app podía seguir anunciando la sala anterior */
try{A.lanCerrar()}catch(e){}
const DIFS=[["easy","Fácil"],["medium","Normal"],["hard","Difícil"],["extreme","Extrema"]];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const S={rol:"",con:false,salas:new Map,world:0,diff:"medium",riv:null,enSala:false,busT:0,dc:null,corriendo:false,sala:null,rid:"",rec:null,mal:""};
function miNombre(){let n="";try{n=localStorage.getItem("drPlayerName")||""}catch(e){}return(n||"Jugador").slice(0,14)}
function guardaNombre(n){n=(String(n||"").trim()||"Jugador").slice(0,14);try{localStorage.setItem("drPlayerName",n)}catch(e){}const x=X();if(x)x.DRN.localName=n;return n}
function misDinos(){const x=X();const l=x?x.dinos().filter(d=>d.ok):[];return l.length?l:[{i:0,n:"Alan",ok:true}]}
function misMundos(){const x=X();const l=x?x.worlds().filter(w=>w.ok):[];return l.length?l:[{i:0,n:"Mundo 1",ok:true}]}
function miSp(){const x=X(),d=misDinos();const s=x?x.spI():0;return d.some(o=>o.i===s)?s:d[0].i}
function nomDino(i){const x=X();const d=x?x.dinos()[i]:null;return d?d.n:"Alan"}
function nomMundo(i){const x=X();const w=x?x.worlds()[i]:null;return w?w.n:"Mundo "+(i+1)}
function nomDif(k){const d=DIFS.find(a=>a[0]===k);return d?d[1]:"Normal"}

/* ---------- pantalla ---------- */
const st=document.createElement("style");st.textContent=`
#drLanN{position:fixed;inset:0;z-index:45;display:none;flex-direction:column;overflow:hidden;color:#54230d;font:700 15px/1.25 "Trebuchet MS",system-ui,sans-serif;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);box-sizing:border-box;touch-action:manipulation;-webkit-user-select:none;user-select:none;background:#152107}
#drLanN *{box-sizing:border-box}
#drLanN .lnP{overflow:auto}
#drLanN .lnSt{margin:0;text-align:center;font-size:clamp(13px,3.6vw,16px);color:#fff;min-height:1.3em;text-shadow:0 2px 0 #102a12,0 0 6px #000c}
#drLanN .lnSt.ok{color:#c8ff8a}#drLanN .lnSt.err{color:#ffc2b0}
#drLanN .lnLista{display:flex;flex-direction:column;gap:10px;flex:1;min-height:0;overflow:auto;padding:2px}
#drLanN .lnSala{display:grid;grid-template-columns:auto 1fr;column-gap:12px;align-items:center;text-align:left;padding:10px 14px;font:inherit;color:#fff;border-radius:18px;border:4px solid #2f5e0a;background:linear-gradient(#9be03a,#4f9a14);box-shadow:0 5px 0 #2f5e0a;text-shadow:0 2px 0 #2f5e0a;cursor:pointer}
#drLanN .lnSala i{grid-row:1/3;font-style:normal;font-size:34px}#drLanN .lnSala b{font-size:clamp(16px,4.6vw,22px);font-weight:900}#drLanN .lnSala small{font-size:clamp(11px,3vw,14px);opacity:.95}
#drLanN .lnSala:active{transform:translateY(3px);box-shadow:0 2px 0 #2f5e0a}
#drLanN .lnVacio{margin:auto;text-align:center;color:#fff;text-shadow:0 2px 0 #102a12,0 0 6px #000c;font-size:clamp(13px,3.6vw,16px)}
#drLanN .lnVacio .lnRad{font-size:46px;display:block;animation:lnPul 1.4s ease-in-out infinite}
@keyframes lnPul{0%,100%{transform:scale(.85);opacity:.6}50%{transform:scale(1.1);opacity:1}}
#drLanN .lnCfg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#drLanN .lnCfg .l2b[disabled]{opacity:.85;filter:saturate(.6)}
#drLanN .lnCfg label{display:block;font-size:12px;color:#fff;margin:0 0 3px 4px;text-shadow:0 1px 0 #102a12,0 0 5px #000c}
#drLanN .l2c .lnQ{grid-column:1/-1;font-size:clamp(13px,3.6vw,16px);color:#fff3c8}
#drLanN .l2go[disabled]{filter:grayscale(.8);opacity:.7}
#drLanN .lnFoot{margin:0;text-align:center;font-size:clamp(11px,3vw,13px);color:#fff;opacity:.9;text-shadow:0 1px 0 #102a12,0 0 5px #000c}
#drCompResult .lnVolver{flex:1}
`;document.head.appendChild(st);
/* misma piel de piedra/madera que "Competir local": se copian sus reglas cambiando #drL2Lobby por #drLanN */
function copiarPiel(){const add=[];for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}if(!rs)continue;
 for(const r of rs){const t=r.cssText||"";if(t.indexOf("#drL2Lobby")<0)continue;add.push(t.replace(/#drL2Lobby/g,"#drLanN"))}}
 if(!add.length)return false;const s2=document.createElement("style");s2.id="drLanPiel";s2.textContent=add.join("\n");document.head.appendChild(s2);return true}
st.textContent+=`body.drLanOn #drLockBox,body.drLanOn #drTestBadge,body.drLanOn #drTestBtn,body.drLanOn #drMejBtn,body.drLanOn #drEdBtn,body.drLanOn #drAnBtn{display:none!important}`;
const el=document.createElement("section");el.id="drLanN";document.body.appendChild(el);
let piel=false;
for(const ev of["pointerdown","pointerup","pointermove","touchstart","touchend"])el.addEventListener(ev,e=>e.stopPropagation());
function fondo(){const b=document.querySelector("#drL2Lobby .l2bg,#drL2Menu .l2bg");return b?b.outerHTML:""}
function marco(titulo,cuerpo){return fondo()+'<header class="l2h"><button class="l2back" data-a="salir" aria-label="Volver">‹</button><h1 class="l2t">'+titulo+'</h1><span></span></header><main class="l2m"><div class="l2p lnP">'+cuerpo+'</div></main>'}
let pantalla="";
function mostrar(){if(!piel)piel=copiarPiel();document.body.classList.add("drLanOn");el.style.display="flex";const x=X();if(x){try{x.drRed.style.display="none";x.drComp.style.display="none"}catch(e){}}}
function ocultar(){el.style.display="none";pantalla="";document.body.classList.remove("drLanOn")}

/* ---------- buscar ---------- */
function pintarBuscar(){pantalla="buscar";
 const l=[...S.salas.values()].filter(r=>Date.now()-r.t<6000);
 const lista=l.length?l.map(r=>{const inf=r.i||{};const sub=(inf.w!=null?nomMundo(inf.w):"")+(inf.d?" · "+nomDif(inf.d):"")+(inf.c?" · en carrera, espera a que termine":"");return'<button class="lnSala" data-id="'+esc(r.id)+'"><i>🏕️</i><b>'+esc(r.n)+'</b><small>'+esc(sub||"Toca para entrar")+'</small></button>'}).join("")
  :'<div class="lnVacio"><span class="lnRad">📶</span>Buscando salas en tu Wi-Fi…<br><small>'+(Date.now()-S.busT>9000?"¿No aparece? Revisa que los dos estén en la <b>misma Wi-Fi</b> y que el otro ya tocó <b>Crear sala</b>.":"El otro jugador debe tocar <b>Crear sala</b>.")+'</small></div>';
 el.innerHTML=marco("Buscar partida",'<p class="l2sub">Salas en tu red Wi-Fi</p><div class="lnLista">'+lista+'</div><p class="lnSt" id="lnSt"></p><p class="lnFoot">No necesitas Internet: basta con estar en la misma Wi-Fi.</p>');mostrar()}
function abrirBuscar(){cerrarTodo();S.rol="buscar";S.salas.clear();S.busT=Date.now();try{A.lanBuscar()}catch(e){}pintarBuscar()}
setInterval(()=>{if(pantalla==="buscar")pintarBuscar()},1500);

/* ---------- sala (anfitrión e invitado) ---------- */
function pintarSala(msg,cls){pantalla="sala";const host=S.rol==="host",x=X();
 const yo=miNombre(),sp=miSp(),r=S.riv;
 const cfg='<div class="lnCfg"><div><label>🌎 Mundo</label><button class="l2b" data-a="mundo"'+(host?"":" disabled")+'>'+esc(nomMundo(S.world))+(host?" ▸":"")+'</button></div><div><label>⚡ Dificultad</label><button class="l2b" data-a="dif"'+(host?"":" disabled")+'>'+esc(nomDif(S.diff))+(host?" ▸":"")+'</button></div></div>';
 const c1='<div class="l2c p1"><h2 class="l2t">'+(host?"🏕️ Tú (anfitrión)":"Tú")+'</h2><input id="lnNom" maxlength="14" value="'+esc(yo)+'" aria-label="Tu nombre"><button class="l2b" data-a="dino">🦖 '+esc(nomDino(sp))+' ▸</button><small>'+(misDinos().length>1?"Toca para cambiar de dinosaurio":"Desbloquea más dinosaurios avanzando en el juego")+'</small></div>';
 const c2=r?'<div class="l2c p2"><h2 class="l2t">'+(host?"Rival":"🏕️ Anfitrión")+'</h2><div class="lnQ">'+esc(r.name)+'</div><div class="lnQ">🦖 '+esc(nomDino(r.sp))+'</div><small>'+(r.enSala?"✓ En la sala":"Terminando su carrera…")+'</small></div>'
  :'<div class="l2c p2"><h2 class="l2t">Rival</h2><div class="lnQ">⏳ Esperando jugador…</div><small>El otro jugador toca <b>Unirse a sala</b> en su teléfono.</small></div>';
 const listo=host&&S.con&&r&&r.enSala&&!S.mal;
 const pie=host?'<button class="l2go" data-a="go"'+(listo?"":" disabled")+'>¡A correr!</button>':'<p class="lnSt ok" style="font-size:clamp(14px,4vw,18px)">'+(S.con?"⏳ El anfitrión elige mundo y dificultad e inicia la carrera.":"")+'</p>';
 el.innerHTML=marco(host?"Tu sala":"Sala de "+esc(r?r.name:"…"),cfg+'<div class="l2cards">'+c1+c2+'</div><div class="l2bot"><p class="lnSt '+(cls||"")+'" id="lnSt">'+esc(msg||"")+'</p>'+pie+'</div>');mostrar();
 const inp=el.querySelector("#lnNom");if(inp)inp.addEventListener("change",()=>{inp.value=guardaNombre(inp.value);enviarYo()})}
let ultMsg=["",""];function sala(msg,cls){if(msg!==undefined)ultMsg=[msg,cls||""];pintarSala(ultMsg[0],ultMsg[1])}
function nombreSala(){return"Sala de "+miNombre()}
function infoSala(){return JSON.stringify({w:S.world,d:S.diff,h:miNombre(),c:S.corriendo?1:0})}
function anuncia(){if(S.rol==="host")try{A.lanActualizar(nombreSala(),infoSala())}catch(e){}}
function abrirCrear(){cerrarTodo();S.rol="host";S.con=false;S.riv=null;const ws=misMundos();if(!ws.some(w=>w.i===S.world))S.world=ws[ws.length-1].i;const x=X();S.diff=(x&&x.diff())||"medium";guardaNombre(miNombre());
 try{A.lanCrear(nombreSala(),infoSala())}catch(e){}sala("Tu sala ya se ve en la Wi-Fi como «"+nombreSala()+"».","ok")}
function unirse(id){const r=S.salas.get(id);if(!r)return;S.rol="guest";S.con=false;S.sala=r;S.rid="";S.riv={name:(r.i&&r.i.h)||r.n.replace(/^Sala de /,""),sp:0,enSala:true};if(r.i){if(r.i.w!=null)S.world=r.i.w;if(r.i.d)S.diff=r.i.d}
 try{A.lanUnirse(r.ip,String(r.p))}catch(e){}sala("Conectando con "+r.n+"…")}

/* ---------- conexión con el juego: canal "falso" con la forma de un canal WebRTC ---------- */
function enviar(o){if(!S.con)return;try{A.lanEnviar(JSON.stringify(o))}catch(e){}}
function enviarYo(){const v=window.drVer();enviar({type:"lan-yo",name:miNombre(),sp:miSp(),enSala:pantalla==="sala",v:v.v,b:v.b})}
function enlazar(){const x=X();if(!x)return;const D=x.DRN;
 const dc={readyState:"open",send:s=>{try{A.lanEnviar(String(s))}catch(e){}},close:()=>{}};S.dc=dc;
 D.mode="lan";D.role=S.rol==="host"?"host":"guest";D.authed=true;D.pc={close(){}};D.localName=miNombre();D.partnerName=S.riv?S.riv.name:"Rival";D.room=nombreSala();
 try{x.lanChannel(dc)}catch(e){}D.dc=dc;try{dc.onopen&&dc.onopen()}catch(e){}D.lanConnected=true}
function soltar(){const x=X();if(!x)return;const D=x.DRN;if(S.dc){S.dc.readyState="closed";try{S.dc.onclose&&S.dc.onclose()}catch(e){}}S.dc=null;D.lanConnected=false;D.dc=null;D.pc=null}
function cerrarTodo(){try{A.lanCerrar()}catch(e){}if(S.con)soltar();S.con=false;S.riv=null;S.rol="";S.rid="";S.mal="";finRec()}

function correr(world,seed,diff){const x=X();if(!x)return;S.corriendo=true;ocultar();anuncia();
 try{x.setSp(miSp())}catch(e){}try{x.setDiff(diff)}catch(e){}x.DRN.world=world;x.DRN.localName=miNombre();
 x.launch(world,seed)}
function empezar(){if(S.rol!=="host"||!S.con||!S.riv||!S.riv.enSala||S.mal)return;S.rid=Math.random().toString(36).slice(2);const seed=(Math.random()*2147483646|0)+1;
 enviar({type:"avatar",sp:miSp(),name:miNombre()});enviar({type:"lan-go",world:S.world,seed,difficulty:S.diff,sp:miSp(),name:miNombre(),rid:S.rid});
 S.riv.enSala=false;correr(S.world,seed,S.diff)}

/* ---------- se cortó la red en plena carrera: 20 s para volver a la MISMA carrera (23-dic) ----------
   Cada teléfono sigue corriendo su pista. El invitado vuelve a llamar a la sala y muestra el número de la carrera (rid);
   el anfitrión lo reconoce, y cada uno repite su resultado si ya terminó. Pasado el plazo, el rival se da por desconectado. */
const PLAZO=20000;
function finRec(){if(!S.rec)return;S.rec=null;try{window.drNetRecon(false)}catch(e){}}
function puedeVolver(){const x=X(),D=x&&x.DRN,o=D&&D.opp||{};return!!(S.corriendo&&S.rid&&D&&D.active&&!o.fuera&&!(o.done&&D.finished))}
function reanudada(){S.con=true;enlazar();finRec();enviarYo();try{window.drNetReenvia()}catch(e){}const x=X();if(x&&S.corriendo)x.toast("¡Conexión recuperada!",2)}
function echar(){enviar({type:"lan-llena"});if(typeof A.lanSoltar==="function"){S.con=false;setTimeout(()=>{try{A.lanSoltar()}catch(e){}},150)}}
setInterval(()=>{const r=S.rec;if(!r)return;const n=Date.now(),x=X();
 if(n>r.fin){finRec();if(S.rol==="guest"){try{A.lanCerrar()}catch(e){}S.con=false}S.riv=null;if(x)try{x.rivalFuera()}catch(e){}return}
 if(S.rol==="guest"&&!S.con&&n>r.prox&&S.sala){r.prox=n+7500;try{A.lanUnirse(S.sala.ip,String(S.sala.p))}catch(e){}}},400);

/* sin conexión con el anfitrión: de vuelta a la lista de salas para reintentar */
function volverABuscar(){setTimeout(()=>{if(S.rol==="guest"&&!S.con&&pantalla==="sala")abrirBuscar()},2500)}
/* salir del duelo desde la pausa */
window.drLanSalir=function(){if(!S.rol)return;cerrarTodo();S.corriendo=false;ocultar()};

/* ---------- eventos que manda la app ---------- */
window.drLanEv=function(js){let e;try{e=JSON.parse(js)}catch(_){return}
 if(e.t==="sala"){if(S.rol!=="buscar")return;let i=null;try{i=e.i?JSON.parse(e.i):null}catch(_){}const o=S.salas.get(e.id)||{};S.salas.set(e.id,{id:e.id,n:e.n||o.n||"Sala",ip:e.ip,p:e.p,i:i||o.i||null,t:Date.now()});if(pantalla==="buscar")pintarBuscar()}
 else if(e.t==="perdida"){for(const [k,r] of S.salas)if(r.n===e.n&&!r.i)S.salas.delete(k);if(pantalla==="buscar")pintarBuscar()}
 else if(e.t==="conectado"){S.con=true;S.mal="";
  if(S.rec){if(S.rol==="guest")enviar({type:"lan-vuelvo",rid:S.rid});return}
  enlazar();if(S.rol==="host"){S.riv={name:"Jugador",sp:0,enSala:false};if(!S.corriendo)sala("¡Un jugador entró a tu sala!","ok")}else{sala("¡Conectado! Elige tu dinosaurio.","ok")}
  enviarYo();if(S.rol==="host")enviar({type:"lan-cfg",world:S.world,difficulty:S.diff,name:miNombre(),sp:miSp()})}
 else if(e.t==="cerrado"){const era=S.con;S.con=false;if(S.rec){S.rec.prox=Date.now()+1000;return}soltar();if(!era)return;
  const x=X();if(puedeVolver()){S.rec={fin:Date.now()+PLAZO,prox:Date.now()+600};try{window.drNetRecon(true);x.toast("Se cortó la conexión. Intentando volver con tu rival…",3)}catch(_){}return}
  if(S.corriendo&&x)try{x.rivalFuera()}catch(_){}
  const llena=S.llena;S.llena=false;
  if(S.rol==="host"){S.riv=null;if(pantalla)sala("El otro jugador salió. Tu sala sigue visible.","err")}
  else{S.riv=null;if(pantalla)sala(llena?"Esa sala ya está llena.":"Se perdió la conexión con el anfitrión.","err");volverABuscar()}}
 else if(e.t==="error"){if(S.rec){S.rec.prox=Date.now()+1000;return}const m=e.m||"Error de red";if(pantalla==="buscar"){const s=el.querySelector("#lnSt");if(s){s.textContent=m;s.className="lnSt err"}}else if(pantalla){sala(m,"err");if(S.rol==="guest"&&!S.con)volverABuscar()}}
 else if(e.t==="msg"){let m;try{m=JSON.parse(e.d)}catch(_){return}recibir(m)}};
function recibir(m){if(!m||typeof m!=="object")return;
 if(m.type==="lan-vuelvo"){if(S.rol!=="host")return;if(S.rid&&m.rid===S.rid)reanudada();else enviar({type:"lan-no"});return}
 if(m.type==="lan-no"){if(S.rec)S.rec.fin=0;return}
 if(S.rec&&S.rol==="guest"&&m.type!=="lan-llena")reanudada();/* el anfitrión contestó: me reconoció */
 if(S.rec&&S.rol==="host"){if(m.type==="lan-yo"){if(typeof A.lanSoltar==="function"){echar();return}S.rec.fin=0;}else return}
 if(m.type==="lan-yo"){const mal=window.drVerMal(m.v,m.b);if(mal){S.mal=mal;ultMsg=[mal,"err"]}S.riv=Object.assign(S.riv||{},{name:String(m.name||"Rival").slice(0,14),sp:Number(m.sp)||0,enSala:!!m.enSala});const x=X();if(x)x.DRN.partnerName=S.riv.name;if(pantalla==="sala")sala();return}
 if(m.type==="lan-cfg"){if(S.rol==="guest"){if(Number.isInteger(m.world))S.world=m.world;if(m.difficulty)S.diff=m.difficulty;S.riv=Object.assign(S.riv||{},{name:String(m.name||S.riv&&S.riv.name||"Anfitrión").slice(0,14),sp:Number(m.sp)||0});if(pantalla==="sala")sala()}return}
 if(m.type==="lan-go"){if(S.rol==="guest"){if(S.mal){enviar({type:"bye"});return}S.rid=String(m.rid||"");S.world=m.world|0;S.diff=m.difficulty||"medium";correr(S.world,Number(m.seed)||1,S.diff)}return}
 if(m.type==="lan-llena"){if(!S.rec)S.llena=true;return}
 if(m.type==="race-start")return;/* la carrera LAN la inicia "lan-go" */
 /* ya volví a la sala: el rival terminó después. El resultado se dice en la sala (antes una ventana la tapaba y no dejaba jugar la revancha) */
 if(!S.corriendo){if(m.type==="finish"){const x=X();if(!x)return;const os=Math.max(0,Number(m.score)||0),mi=Math.max(0,Number(x.DRN.mine)||0),nm=String(m.name||"Rival").slice(0,16);
   x.DRN.opp=Object.assign({},x.DRN.opp||{},{score:os,done:true,name:nm});try{x.log()}catch(e){}if(pantalla==="sala")sala(nm+" terminó con "+os+" puntos y tú con "+mi+(mi===os?": ¡empate!":mi>os?": ¡ganaste!":". ¡Pide la revancha!"),"ok")}
  if(m.type!=="avatar")return}
 if(m.type==="finish"){const x=X();if(x&&x.DRN.active&&!x.DRN.finished){/* yo sigo corriendo: solo aviso, el resultado sale cuando yo termine */
  const sc=Math.max(0,Number(m.score)||0),nm=String(m.name||"Rival").slice(0,16);x.DRN.opp=Object.assign({},x.DRN.opp||{},{score:sc,done:true,name:nm});try{x.toast("🏁 "+nm+" terminó con "+sc+" puntos. ¡Sigue corriendo!",2.6)}catch(e){}return}}
 const x=X();if(x)x.msg(m)}

/* ---------- entradas: pantalla "Jugar en red local" (Crear sala / Unirse a sala) ---------- */
window.addEventListener("click",e=>{const x=X();if(!x)return;const b=e.target.closest&&e.target.closest("#drRed [data-r]");if(!b)return;const r=b.dataset.r;
 if(r==="crear"||r==="unir"){e.preventDefault();e.stopImmediatePropagation();if(r==="crear")abrirCrear();else abrirBuscar()}},true);
el.addEventListener("click",e=>{const b=e.target.closest("[data-a],[data-id]");if(!b)return;
 if(b.dataset.id){unirse(b.dataset.id);return}
 const a=b.dataset.a;
 if(a==="salir"){cerrarTodo();ocultar();const x=X();if(x)x.drRed.style.display="flex"}
 else if(a==="mundo"&&S.rol==="host"){const ws=misMundos(),k=ws.findIndex(w=>w.i===S.world);S.world=ws[(k+1)%ws.length].i;try{A.lanActualizar(nombreSala(),infoSala())}catch(_){}enviar({type:"lan-cfg",world:S.world,difficulty:S.diff,name:miNombre(),sp:miSp()});sala()}
 else if(a==="dif"&&S.rol==="host"){const k=DIFS.findIndex(d=>d[0]===S.diff);S.diff=DIFS[(k+1)%DIFS.length][0];try{A.lanActualizar(nombreSala(),infoSala())}catch(_){}enviar({type:"lan-cfg",world:S.world,difficulty:S.diff,name:miNombre(),sp:miSp()});sala()}
 else if(a==="dino"){const d=misDinos(),k=d.findIndex(o=>o.i===miSp());const n=d[(k+1)%d.length].i;const x=X();try{x&&x.setSp(n)}catch(_){}enviarYo();sala()}
 else if(a==="go")empezar()});

/* ---------- después de la carrera: volver a la sala para otra ---------- */
function volverSala(){const x=X();S.corriendo=false;finRec();anuncia();if(x){try{x.backHome()}catch(e){}try{x.DRN.active=false}catch(e){}}if(S.con){sala(S.rol==="host"?"Elige mundo y dificultad para la revancha.":"¡Listo para la revancha!","ok");enviarYo()}else if(S.rol==="host"){sala("Tu sala sigue visible en la Wi-Fi.","ok")}else{cerrarTodo();abrirBuscar()}}
function botonResultado(){const x=X();if(!x||!x.result||!x.result.classList.contains("on")||!S.rol||S.rol==="buscar")return;const row=x.result.querySelector(".drnRow");if(!row||row.querySelector(".lnVolver"))return;
 const b=document.createElement("button");b.className="lnVolver";b.textContent="🏕️ Volver a la sala";b.onclick=e=>{e.preventDefault();e.stopPropagation();volverSala()};row.insertBefore(b,row.firstChild);
 const h=row.querySelector("#drnResultHome");if(h)h.onclick=ev=>{ev.preventDefault();cerrarTodo();S.corriendo=false;try{x.backHome()}catch(_){}}}
setInterval(()=>{if(S.corriendo)botonResultado()},400);
/* en carrera LAN no salen las pantallas de "¡Nuevo récord!" / derrota: el resultado es el de los dos jugadores (el récord igual se guarda) */
setInterval(()=>{if(!S.corriendo)return;const rc=document.getElementById("drRecord");if(rc&&!rc.hidden)rc.hidden=true;const dd=document.getElementById("drDefeat");if(dd&&!dd.hidden)dd.hidden=true;
 document.querySelectorAll("#aRecord.on,#aDefeat.on").forEach(e=>e.classList.remove("on"))},100);
window.drLanEstado=()=>({rol:S.rol,con:S.con,riv:S.riv,world:S.world,diff:S.diff,pantalla,salas:[...S.salas.values()]});
})();
