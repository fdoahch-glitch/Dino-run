
/* ===== AVISOS, LOGROS Y PREGUNTAS DEL LIBRO: datos y reglas. Se ven en jurasico/ (Perfil, Misiones y la pregunta tras la carrera) ===== */
(function(){
const SV=()=>window.drSV||{};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}};
/* ---------- avisos ---------- */
const av=document.createElement("div");av.id="drAviso";document.body.appendChild(av);
window.drAviso=function(list){if(document.getElementById("drBoot"))return setTimeout(window.drAviso,400,list);   /* la pantalla del logo va sola */
 list=[].concat(list||[]);list.forEach((t,i)=>setTimeout(()=>{const d=document.createElement("div");d.className="drAv";d.innerHTML=t;av.appendChild(d);requestAnimationFrame(()=>d.classList.add("on"));setTimeout(()=>{d.classList.remove("on");setTimeout(()=>d.remove(),400)},4200)},i*700))};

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
 ["s1","Una semana seguida","Llega a 7 días de racha",()=>((SV().dly||{}).max|0)>=7,5,""],
 ["s2","Un mes seguido","Llega a 30 días de racha",()=>((SV().dly||{}).max|0)>=30,20,"Infatigable"],
 ["s3","Cien días","Llega a 100 días de racha",()=>((SV().dly||{}).max|0)>=100,50,"Eterno explorador"],
 ["o1","Primer cofre","Abre tu primer cofre",()=>{const c=SV().cof;return!!c&&(c.n[1]|0)+(c.n[2]|0)+(c.n[3]|0)>c.p.length},2,""],
 ["o2","Diario de campo","Escribe 5 páginas en tu libreta",()=>(SV().lib||[]).filter(p=>p.x.trim().length>=20).length>=5,5,"Escritor de campo"],
 ["o3","Equipo completo","Reúne los 16 objetos de explorador",()=>Object.keys(SV().obj||{}).length>=16,20,"Explorador equipado"],
 ["c1","Paleontólogo","Completa la bitácora de fósiles",()=>!!(SV().premios||{}).bitacora,5,"Paleontólogo"],
 ["c2","Coleccionista","Completa la colección de piezas especiales",()=>!!(SV().premios||{}).piezas,5,"Coleccionista"],
 ["c3","Amigo de los dinosaurios chilenos","Desbloquea todas las fichas",()=>!!(SV().premios||{}).fichas,5,"Amigo de los dinosaurios chilenos"],
 ["q1","Lector del libro","Responde bien 5 preguntas del libro",()=>((SV().quiz||{}).ok|0)>=5,5,"Lector del libro"]];
window.DR_LOG=LOG;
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
window.DR_QZ=QZ;
const css=document.createElement("style");css.textContent=`
#drAviso{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483250;display:flex;flex-direction:column;gap:8px;pointer-events:none;width:min(440px,92vw)}
#drAviso .drAv{background:linear-gradient(#8a4a1e,#54230d);color:#ffe9a8;border:3px solid #f1c15a;border-radius:14px;padding:10px 14px;font:700 14.5px/1.35 'Trebuchet MS',sans-serif;text-align:center;box-shadow:0 6px 20px #0009;opacity:0;transform:translateY(-12px);transition:opacity .35s,transform .35s}
#drAviso .drAv.on{opacity:1;transform:none}#drAviso b{color:#fff}
`;document.head.appendChild(css);
})();
