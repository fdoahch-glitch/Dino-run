
/* ===== MEJORAS DEL INFORME (interfaz): 🏆 Progreso (mejoras, retos semanales, logros, colecciones),
   preguntas del libro, filtros del ranking y acceso a las mascotas que faltaban en la pantalla pintada ===== */
(function(){
const SV=()=>window.drSV||{};
const EC=()=>(window.DR_CFG&&window.DR_CFG.economia)||{};
const fmt=n=>(+n||0).toLocaleString("es-CL");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}};
const WN=i=>{const a=window.drWN||["Bosque de Aysén","Quebrada del Tolar","Valle del Toqui","Humedal de Hornitos","Llanura de Magallanes"];return String(a[i]||("Mundo "+(i+1))).replace(/\s*·\s*Mundo\s*\d+/,"")};
const DIFN={easy:"Fácil",medium:"Medio",hard:"Difícil",extreme:"Extremo"};

/* ---------- avisos ---------- */
const av=document.createElement("div");av.id="drAviso";document.body.appendChild(av);
window.drAviso=function(list){list=[].concat(list||[]);list.forEach((t,i)=>setTimeout(()=>{const d=document.createElement("div");d.className="drAv";d.innerHTML=t;av.appendChild(d);requestAnimationFrame(()=>d.classList.add("on"));setTimeout(()=>{d.classList.remove("on");setTimeout(()=>d.remove(),400)},4200)},i*700))};

/* ---------- retos semanales ---------- */
const week=()=>Math.floor((Date.now()/864e5-4)/7);
function rng(seed){let x=seed*9301+49297;return()=>{x=(x*9301+49297)%233280;return x/233280}}
const TPL=[
 {t:"dist",f:w=>[900,1100,1300,1500,1700][w],tx:(v,w)=>"Recorre "+fmt(v)+" m en una carrera en "+WN(w),ok:(R,v)=>R.m>=v},
 {t:"eggs",f:w=>40+10*w,tx:(v,w)=>"Recoge "+v+" huevos en una carrera en "+WN(w),ok:(R,v)=>R.h>=v},
 {t:"nohit",f:w=>500+100*w,tx:(v,w)=>"Llega a "+fmt(v)+" m sin perder ninguna vida en "+WN(w),ok:(R,v)=>R.m>=v&&R.hits===0},
 {t:"esc",f:w=>2,tx:(v,w)=>"Escapa "+v+" veces del depredador en una carrera en "+WN(w),ok:(R,v)=>R.esc>=v},
 {t:"jefe",f:w=>1,tx:(v,w)=>"Vence al jefe de "+WN(w),ok:R=>!!R.jefe}];
window.drRetos=function(){const S=SV(),wk=week(),r=rng(wk),pick=[],used={};while(pick.length<3){const i=Math.floor(r()*TPL.length);if(used[i])continue;used[i]=1;pick.push(i)}
 const top=Math.max(0,Math.min(4,(S.story|0)-1));
 if(!S.sem||S.sem.wk!==wk){S.sem={wk,done:[],bono:0}}
 return pick.map((ti,j)=>{const T=TPL[ti],w=Math.min(top,Math.floor(r()*5)),v=T.f(w);return{j,w,v,t:T.t,tx:T.tx(v,w),done:S.sem.done.includes(j),T}})};
window.drRetosCheck=function(R){const S=SV(),P=EC().retos||{},out=[];const L=window.drRetos();
 L.forEach(x=>{if(x.done||R.w!==x.w||!x.T.ok(R,x.v))return;S.sem.done.push(x.j);S.coins=(S.coins|0)+(+P.monedas||0);S.gold=(S.gold|0)+(+P.oro||0);out.push("📅 <b>¡Reto semanal cumplido!</b><br>"+esc(x.tx)+"<br>+"+fmt(P.monedas)+" 🪙 · +"+(P.oro|0)+" 🌟")});
 if(S.sem.done.length>=3&&!S.sem.bono){S.sem.bono=1;S.gold=(S.gold|0)+(+P.bonoOro||0);out.push("🎁 <b>¡Completaste los 3 retos de la semana!</b> +"+(P.bonoOro|0)+" 🌟")}
 return out};

/* ---------- logros ---------- */
const tot=()=>SV().tot||{};
const LOG=[
 ["m1","Primeros pasos","Corre 10.000 m en total",()=>tot().m>=1e4,3,""],
 ["m2","Explorador incansable","Corre 50.000 m en total",()=>tot().m>=5e4,8,"Explorador incansable"],
 ["m3","Leyenda de Chile","Corre 200.000 m en total",()=>tot().m>=2e5,20,"Leyenda de Chile"],
 ["mx","Maratón","Corre 3.000 m en una sola carrera",()=>tot().maxm>=3e3,5,""],
 ["r1","Constancia","Juega 50 carreras",()=>tot().runs>=50,5,""],
 ["e1","Escurridizo","Escapa 10 veces del depredador",()=>tot().esc>=10,3,""],
 ["e2","Imposible de atrapar","Escapa 100 veces del depredador",()=>tot().esc>=100,10,"Imposible de atrapar"],
 ["h1","Cuidador de nidos","Recoge 1.000 huevos en total",()=>tot().h>=1e3,5,""],
 ["j1","Domador de jefes","Vence al guardián de cada mundo",()=>Object.keys(SV().jefes||{}).length>=5,15,"Domador de jefes"],
 ["x1","Desafío extremo","Vence a un jefe en Extremo",()=>Object.keys(SV().medX||{}).length>=1,5,""],
 ["x5","Leyenda extrema","Vence a todos los guardianes en Extremo",()=>Object.keys(SV().medX||{}).length>=5,40,"Leyenda extrema"],
 ["d1","Rescatista","Rescata a los 5 dinosaurios chilenos",()=>Object.keys(SV().dinos||{}).length>=5,20,"Rescatista"],
 ["u1","Bien equipado","Lleva una mejora al nivel máximo",()=>["iman","x2","salto","suerte","escudo"].some(k=>window.drUpgCost&&window.drUpgCost(k)==null),5,""],
 ["c1","Paleontólogo","Completa la bitácora de fósiles",()=>!!(SV().premios||{}).bitacora,5,"Paleontólogo"],
 ["c2","Coleccionista","Completa la colección de piezas especiales",()=>!!(SV().premios||{}).piezas,5,"Coleccionista"],
 ["c3","Amigo de los dinosaurios chilenos","Desbloquea todas las fichas",()=>!!(SV().premios||{}).fichas,5,"Amigo de los dinosaurios chilenos"],
 ["q1","Lector del libro","Responde bien 5 preguntas del libro",()=>((SV().quiz||{}).ok|0)>=5,5,"Lector del libro"]];
window.drLogrosCheck=function(){const S=SV(),out=[];S.logros=S.logros||{};LOG.forEach(l=>{if(S.logros[l[0]])return;let ok=false;try{ok=l[3]()}catch(e){}if(!ok)return;S.logros[l[0]]=Date.now();S.gold=(S.gold|0)+l[4];out.push("🏅 <b>Logro: "+esc(l[1])+"</b><br>+"+l[4]+" 🌟"+(l[5]?" · Nuevo título: «"+esc(l[5])+"»":""))});return out};
window.drTituloNow=()=>{const S=SV();return S.titulo||""};
setInterval(()=>{if(!window.drSV)return;const m=window.drLogrosCheck();if(m.length){save();window.drAviso(m)}},5000);

/* ---------- preguntas del libro ---------- */
const QZ=[
 ["Chilesaurus","¿Quién encontró los primeros fósiles de Chilesaurus en Aysén?",["Diego Suárez, un niño de 7 años","Un pescador de Chiloé","Un astronauta"]],
 ["Chilesaurus","¿Qué comía el Chilesaurus, aunque era pariente de dinosaurios carnívoros?",["Plantas","Peces","Otros dinosaurios"]],
 ["Stegouros","¿Qué tenía de especial la cola del Stegouros?",["Era plana y con púas, como un arma","Era muy larga y sin huesos","Tenía plumas de colores"]],
 ["Stegouros","¿En qué región de Chile se encontró el Stegouros?",["Magallanes","Arica y Parinacota","Valparaíso"]],
 ["Arackar","¿Dónde vivió el Arackar licanantay?",["En lo que hoy es el Desierto de Atacama","En la Antártica","En Isla de Pascua"]],
 ["Atacamatitan","¿Qué tipo de dinosaurio era el Atacamatitan?",["Un titanosaurio de cuello largo","Un pterosaurio volador","Un reptil marino"]],
 ["Gonkoken","¿A qué grupo de dinosaurios pertenecía el Gonkoken?",["A los de pico de pato","A los acorazados con cola de mazo","A los voladores"]],
 ["Fósiles","¿Qué es un fósil?",["Restos o huellas de seres vivos muy antiguos conservados en las rocas","Una piedra preciosa","Un tipo de volcán"]],
 ["Libro","¿Quién escribió «Huellas: Dinosaurios chilenos»?",["Marité Villablanca","Gabriela Mistral","Pablo Neruda"]]];
const qb=document.createElement("div");qb.id="drQuiz";document.body.appendChild(qb);
function quiz(){const S=SV();S.quiz=S.quiz||{n:0,ok:0,i:0};const q=QZ[(S.quiz.i|0)%QZ.length];S.quiz.i=(S.quiz.i|0)+1;
 const ord=[0,1,2].sort(()=>Math.random()-.5),pr=+EC().preguntaMonedas||100;
 qb.innerHTML=`<div class="qc"><h3>📖 Pregunta del libro</h3><p class="qs">${esc(q[0])}</p><p class="qq">${esc(q[1])}</p>${ord.map(i=>`<button data-i="${i}">${esc(q[2][i])}</button>`).join("")}<p class="qr"></p><button class="qx">Cerrar</button></div>`;qb.classList.add("on");let done=false;
 qb.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{if(done)return;done=true;const ok=b.dataset.i==="0";b.classList.add(ok?"ok":"no");if(!ok)qb.querySelector('[data-i="0"]').classList.add("ok");
  qb.querySelector(".qr").textContent=ok?"¡Correcto! +"+pr+" monedas":"Casi. La respuesta correcta está en verde.";if(ok){S.coins=(S.coins|0)+pr;S.quiz.ok=(S.quiz.ok|0)+1}save()});
 qb.querySelector(".qx").onclick=()=>qb.classList.remove("on")}
window.drQuiz=quiz;
/* la trivia ya no aparece sola: solo se abre desde 🏆 Progreso → Preguntas del libro */

/* ---------- filtros del ranking ---------- */
window.drRkChips=function(body){const cur=window.drRkDif||(window.drDifNow?window.drDifNow():"easy");const d=document.createElement("div");d.className="drRkF";
 d.innerHTML=["todas","easy","medium","hard","extreme"].map(k=>`<button data-rf="${k}" class="${k===cur?"on":""}">${k==="todas"?"Todas":DIFN[k]}</button>`).join("");body.insertBefore(d,body.firstChild);
 const r=document.createElement("button");r.className="drRkP";r.type="button";r.textContent="🏅 Retos, logros y colecciones";r.onclick=e=>{e.stopPropagation();window.drProgreso(["ret","log","col"],"🏅 Retos y logros")};body.insertBefore(r,d)};
/* Tienda: botón de mejoras permanentes */
/* el botón ⚡ Mejoras ahora es la primera pestaña de la tienda (shop_iframe.js) */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-rf]");if(!b)return;e.stopPropagation();window.drRkDif=b.dataset.rf;window.drRkDraw&&window.drRkDraw()},true);

/* ---------- mascotas que no estaban en la pantalla pintada ---------- */
/* botón "ver 3 mascotas más" quitado: esas mascotas salieron de la tienda */

/* ---------- panel 🏆 Progreso ---------- */
const UPG=[["iman","🧲","Imán","Dura más tiempo"],["x2","✨","Todo ×2","Dura más tiempo"],["salto","🦘","Doble salto","Dura más tiempo"],["escudo","🛡️","Escudo","Aguanta un golpe más por nivel"],["suerte","🍀","Suerte","Salen más poderes"],["alas","🪽","Alas de pterodáctilo","Vuela más tiempo",()=>window.drPoderTiene&&window.drPoderTiene(1)],["poder","🔥","Poderes de los guardianes","Duran más tiempo",()=>window.drPoderTiene&&[0,2,3,4].some(window.drPoderTiene)]];
const btn=document.createElement("button");btn.id="drMejBtn";btn.type="button";btn.title="Progreso: mejoras, retos y logros";btn.setAttribute("aria-label","Progreso: mejoras, retos y logros");btn.textContent="🏆";document.body.appendChild(btn);
const P=document.createElement("div");P.id="drMej";P.innerHTML=`<div class="mc"><header><b>🏆 Progreso</b><span class="wal"></span><button class="x" aria-label="Cerrar">✕</button></header><nav></nav><main></main></div>`;document.body.appendChild(P);
let tab="mej";const ALLT=[["mej","⚡ Mejoras"],["ret","📅 Retos"],["log","🏅 Logros"],["col","📚 Colecciones"]];let TABS=ALLT;
/* ya no hay botón 🏆 aparte: Mejoras se abre desde la Tienda; Retos, Logros y Colecciones desde el Ranking */
window.drProgreso=function(keys,title){TABS=ALLT.filter(t=>keys.indexOf(t[0])>=0);tab=TABS[0][0];P.querySelector("header b").textContent=title;document.body.appendChild(P);P.classList.add("on");draw()};
const nav=P.querySelector("nav"),main=P.querySelector("main");
function wal(){const S=SV();P.querySelector(".wal").innerHTML=`🪙 ${fmt(S.coins)} · 🌟 ${fmt(S.gold)}`}
function draw(){nav.style.display=TABS.length>1?"":"none";nav.innerHTML=TABS.map(t=>`<button data-t="${t[0]}" class="${t[0]===tab?"on":""}">${t[1]}</button>`).join("");wal();const S=SV();
 if(tab==="mej"){const pa=(EC().mejoras||{}).pasos||{};main.innerHTML=`<p class="h">Mejoras permanentes. Se compran con monedas y duran para siempre.</p>`+UPG.filter(u=>!u[4]||u[4]()).map(u=>{const lv=window.drUpgLv?window.drUpgLv(u[0]):0,c=window.drUpgCost?window.drUpgCost(u[0]):null,mx=((EC().mejoras||{}).max||{})[u[0]]||((EC().mejoras||{}).costos||[1,1,1,1,1]).length;
  const ef=u[0]==="escudo"?(lv?"+"+lv+" golpes":"normal"):"+"+Math.round((+pa[u[0]]||.2)*lv*100)+"\u00a0%";
  return `<div class="row"><div class="ic">${u[1]}</div><div class="n"><b>${u[2]}</b><small>${u[3]} · ahora ${ef}</small><div class="lv">${Array.from({length:mx},(_,i)=>`<i class="${i<lv?"on":""}"></i>`).join("")}</div></div>${c==null?`<span class="ok">Máximo</span>`:`<button data-u="${u[0]}" ${(S.coins|0)<c?"class=\"off\"":""}>${fmt(c)} 🪙</button>`}</div>`}).join("")+`<p class="msg"></p>`;
  main.querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>{const r=window.drUpgBuy(b.dataset.u);const m=main.querySelector(".msg");if(r==="ok"){draw();main.querySelector(".msg").textContent="✓ ¡Mejora comprada!";const l=window.drLogrosCheck();if(l.length)window.drAviso(l)}else m.textContent=r==="falta"?"Te faltan monedas.":"Ya está al máximo."})}
 else if(tab==="ret"){const L=window.drRetos(),P2=EC().retos||{},d=new Date(),dl=7-((Math.floor(Date.now()/864e5-4))%7);
  main.innerHTML=`<p class="h">Tres retos nuevos cada semana. Cada uno da ${fmt(P2.monedas)} 🪙 y ${P2.oro|0} 🌟, y los tres juntos ${P2.bonoOro|0} 🌟 más. Quedan ${dl} día${dl===1?"":"s"}.</p>`+L.map(x=>`<div class="row ${x.done?"dn":""}"><div class="ic">${x.done?"✅":"📅"}</div><div class="n"><b>${esc(x.tx)}</b><small>${esc(WN(x.w))}</small></div>${x.done?`<span class="ok">Cumplido</span>`:""}</div>`).join("")+
  `<h4>Jefes de cada mundo</h4><p class="h">En el Modo Historia, al llegar lejos aparece el guardián del mundo. Al vencerlo ganas un gran premio y su poder.</p>`+[0,1,2,3,4].filter(w=>w<(S.story|0)).map(w=>{const n=((S.jefes||{})[w])|0,J=n?(window.drJefes||[])[w]||"":"guardián por descubrir";/* sin adelantar mundos ni jefes */return `<div class="row ${n?"dn":""}"><div class="ic">${n?"🏆":"⚠️"}</div><div class="n"><b>${esc(J.charAt(0).toUpperCase()+J.slice(1))}</b><small>${esc(WN(w))} · a los ${fmt(((EC().jefeMetros||[])[w])||0)} m</small></div><span class="ok">${n?"Vencido ×"+n:""}</span></div>`}).join("")}
 else if(tab==="log"){S.logros=S.logros||{};const tits=LOG.filter(l=>l[5]&&S.logros[l[0]]).map(l=>l[5]);
  main.innerHTML=`<div class="row"><div class="n"><b>Tu título</b><small>Se muestra en el ranking</small></div><select class="tit"><option value="">Sin título</option>${tits.map(t=>`<option ${S.titulo===t?"selected":""}>${esc(t)}</option>`).join("")}</select></div>`+
  LOG.map(l=>{const ok=!!S.logros[l[0]];return `<div class="row ${ok?"dn":""}"><div class="ic">${ok?"🏅":"🔒"}</div><div class="n"><b>${esc(l[1])}</b><small>${esc(l[2])}${l[5]?" · Título «"+esc(l[5])+"»":""}</small></div><span class="ok">+${l[4]} 🌟</span></div>`}).join("")+
  `<p class="h">Total: ${fmt(tot().m)} m · ${fmt(tot().runs)} carreras · ${fmt(tot().esc)} escapes</p>`;
  main.querySelector(".tit").onchange=e=>{S.titulo=e.target.value;save()}}
 else{const Pm=EC().premios||{},pr=S.premios||{};const it=(k,n,d)=>{const p=Pm[k]||{};return `<div class="row ${pr[k]?"dn":""}"><div class="ic">${pr[k]?"✅":"📦"}</div><div class="n"><b>${n}</b><small>${d} · premio ${fmt(p.monedas)} 🪙 y ${p.oro|0} 🌟 y un título</small></div><span class="ok">${pr[k]?"Recibido":""}</span></div>`};
  let fic=0;try{fic=window.drFichaCount()|0}catch(e){}const own=(S.shopOwn||[]).filter(x=>/^z\d+$/.test(x)).length;
  main.innerHTML=`<p class="h">Completa cada colección para ganar su premio. Las piedras especiales también aparecen en la pista.</p>`+it("bitacora","Bitácora de fósiles","Descubre los 10 fósiles")+it("piezas","Piezas especiales",own+" de 10")+it("fichas","Fichas de dinosaurios chilenos",fic+" de 15")+
  `<div class="row"><div class="ic">📖</div><div class="n"><b>Preguntas del libro</b><small>Responde y gana monedas. Respuestas correctas: ${((S.quiz||{}).ok|0)}</small></div><button class="qb">Responder una</button></div>`;
  main.querySelector(".qb").onclick=()=>quiz()}}
nav.addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(b){tab=b.dataset.t;draw()}});
btn.addEventListener("click",()=>{P.classList.add("on");draw()});
P.querySelector(".x").onclick=()=>P.classList.remove("on");
P.addEventListener("click",e=>{if(e.target===P)P.classList.remove("on")});
/* posición: en la columna de botones redondos de la portada */
btn.style.display="none";if(0)setInterval(()=>{const home=document.body.classList.contains("drHomeOn")&&!document.querySelector(".aScr.on");const ref=[document.getElementById("drTestBtn"),document.getElementById("dr2Gear")].find(e=>e&&e.getClientRects().length&&getComputedStyle(e).display!=="none");
 if(!home||!ref){btn.style.display="none";return}btn.style.display="flex";const r=ref.getBoundingClientRect();btn.style.left=r.left+"px";btn.style.top=(r.bottom+8)+"px";btn.style.width=btn.style.height=r.width+"px"},400);
const css=document.createElement("style");css.textContent=`
.drRkP{display:block;width:100%;margin:0 0 8px;border:2px solid #2f5e0a;border-radius:12px;background:linear-gradient(#9be03a,#4f9a14);color:#fff;font:900 15px Trebuchet MS,sans-serif;padding:9px;text-shadow:0 1px 0 #2f5e0a;cursor:pointer}
.drShMej{position:absolute;z-index:3;left:8px;top:calc(env(safe-area-inset-top,0px) + 64px);display:flex;flex-direction:column;align-items:center;border:3px solid #6b3410;border-radius:14px;background:linear-gradient(#ffd84b,#e99b16);color:#54230d;font:900 14px Trebuchet MS,sans-serif;padding:6px 10px;box-shadow:0 3px 0 #6b3410,0 5px 10px #0007;cursor:pointer}.drShMej small{font-size:10px;font-weight:800}
#drMejBtn{position:fixed;z-index:60;display:none;align-items:center;justify-content:center;border-radius:50%;border:2px solid #f1c15a;background:radial-gradient(circle at 35% 30%,#7a4417,#3d1e07);color:#fff;font-size:20px;line-height:1;padding:0;cursor:pointer;box-shadow:0 2px 6px #0008;min-width:36px;min-height:36px}
#drMej,#drQuiz{position:fixed;inset:0;z-index:2147483200;display:none;align-items:center;justify-content:center;background:#0b1a10d9;padding:10px}
#drMej.on,#drQuiz.on{display:flex}
#drMej .mc,#drQuiz .qc{width:min(560px,100%);max-height:min(92dvh,820px);display:flex;flex-direction:column;background:linear-gradient(#fbecc8,#ecd29a);border:4px solid #6b3410;border-radius:18px;box-shadow:0 10px 40px #000a;overflow:hidden;font:600 15px/1.35 'Trebuchet MS',system-ui,sans-serif;color:#3b1d06}
#drMej header{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(#8a4a1e,#54230d);color:#ffe9a8}
#drMej header b{font-size:19px;flex:1;text-shadow:0 2px 0 #2a0f02}
#drMej .wal{font-weight:900;font-size:14px;background:#0004;border-radius:12px;padding:4px 9px}
#drMej .x,#drQuiz .qx{border:0;border-radius:50%;width:36px;height:36px;background:#ffd84b;color:#54230d;font-weight:900;font-size:16px;cursor:pointer}
#drQuiz .qx{width:auto;border-radius:12px;padding:8px 16px;margin-top:6px}
#drMej.on{z-index:2147483647!important}
#drMej nav{display:flex;gap:6px;padding:8px;overflow-x:auto;background:#e7cf9c;flex:none}
#drMej nav button{flex:none;border:2px solid #8a4a1e;background:#fff3d6;border-radius:12px;padding:8px 11px;font:800 14px 'Trebuchet MS',sans-serif;color:#54230d;cursor:pointer;min-height:40px}
#drMej nav button.on{background:linear-gradient(#9be03a,#4f9a14);color:#fff;border-color:#2f5e0a;text-shadow:0 1px 0 #2f5e0a}
#drMej main{overflow-y:auto;padding:8px 10px 14px;-webkit-overflow-scrolling:touch}
#drMej .h{margin:4px 2px 8px;font-size:13.5px;color:#6b3410}
#drMej h4{margin:14px 2px 2px;font-size:16px}
#drMej .row{display:flex;align-items:center;gap:10px;background:#fff8e6;border:2px solid #d7b16e;border-radius:12px;padding:8px 10px;margin-bottom:7px;min-height:52px}
#drMej .row.dn{background:#eaf7d8;border-color:#8cc04a}
#drMej .ic{font-size:26px;width:36px;text-align:center;flex:none}
#drMej .n{flex:1;min-width:0}
#drMej .n b{display:block;font-size:15px}
#drMej .n small{display:block;font-size:12.5px;color:#7a4a1e;font-weight:600}
#drMej .lv{display:flex;gap:4px;margin-top:4px}
#drMej .lv i{width:16px;height:8px;border-radius:4px;background:#d7b16e}
#drMej .lv i.on{background:#4f9a14}
#drMej .row button,#drMej select{flex:none;border:2px solid #2f5e0a;background:linear-gradient(#9be03a,#4f9a14);color:#fff;border-radius:12px;padding:8px 12px;font:900 14px 'Trebuchet MS',sans-serif;min-height:42px;cursor:pointer;text-shadow:0 1px 0 #2f5e0a}
#drMej select{background:#fff;color:#3b1d06;text-shadow:none;border-color:#8a4a1e;max-width:48%}
#drMej .row button.off{filter:grayscale(.7);opacity:.75}
#drMej .ok{flex:none;font-weight:900;color:#2f5e0a;font-size:13px}
#drMej .msg{min-height:20px;font-weight:900;color:#2f5e0a;margin:6px 2px}
#drQuiz .qc{padding:16px;gap:8px;text-align:center}
#drQuiz h3{margin:0;font-size:20px}#drQuiz .qs{margin:0;font-weight:900;color:#8a4a1e}#drQuiz .qq{margin:4px 0 8px;font-size:17px;font-weight:800}
#drQuiz [data-i]{display:block;width:100%;margin:0 0 8px;border:2px solid #8a4a1e;background:#fff8e6;border-radius:12px;padding:11px;font:800 15px 'Trebuchet MS',sans-serif;color:#3b1d06;cursor:pointer;min-height:46px}
#drQuiz [data-i].ok{background:#9be03a;border-color:#2f5e0a}#drQuiz [data-i].no{background:#f6a38f;border-color:#8a1e0a}
#drQuiz .qr{min-height:22px;margin:4px 0;font-weight:900}
#drAviso{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483250;display:flex;flex-direction:column;gap:8px;pointer-events:none;width:min(440px,92vw)}
#drAviso .drAv{background:linear-gradient(#8a4a1e,#54230d);color:#ffe9a8;border:3px solid #f1c15a;border-radius:14px;padding:10px 14px;font:700 14.5px/1.35 'Trebuchet MS',sans-serif;text-align:center;box-shadow:0 6px 20px #0009;opacity:0;transform:translateY(-12px);transition:opacity .35s,transform .35s}
#drAviso .drAv.on{opacity:1;transform:none}#drAviso b{color:#fff}
.drRkF{display:flex;flex-wrap:wrap;gap:calc(var(--u,1px)*8);justify-content:center;padding:calc(var(--u,1px)*6) 0 calc(var(--u,1px)*12)}
.drRkF button{border:calc(var(--u,1px)*3) solid #f2a93a;background:#3a1401;color:#ffe3a6;border-radius:calc(var(--u,1px)*30);padding:calc(var(--u,1px)*8) calc(var(--u,1px)*18);font:900 calc(var(--u,1px)*24) 'Trebuchet MS',sans-serif;cursor:pointer;min-height:30px}
.drRkF button.on{background:linear-gradient(#ffd84b,#e99b16);color:#3a1401}
.drMasMas{position:absolute;left:8%;right:8%;bottom:1.2%;z-index:5;border:2px solid #2f5e0a;border-radius:14px;background:linear-gradient(#9be03a,#4f9a14);color:#fff;font:900 clamp(11px,3.3vw,16px)/1.2 'Trebuchet MS',sans-serif;padding:8px 10px;text-shadow:0 1px 0 #2f5e0a;box-shadow:0 3px 0 #2f5e0a;cursor:pointer;min-height:40px}
`;document.head.appendChild(css);
})();
