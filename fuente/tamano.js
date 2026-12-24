/* ===== TAMAÑOS Y EXPORTAR AJUSTES (24-dic, pedido del usuario) =====
   Configuración > "Ajustar tamaños" mide a cada corredor en la pista y en el inicio; "Exportar ajustes" crea un archivo SOLO con lo visual:
   nunca lleva avance, monedas, nombre ni récords. Ese archivo se guarda en fuente/ajustes_visuales.json y pasa a ser el punto de partida
   para todos (window.DR_VIS_DEF, ver cfg.js). Lo que cada uno cambia en su teléfono queda en localStorage "drVisual".
   Claves: alan · chile, atacama, arackar, stego, gonkoken (Alan montado) · d1…d5 (dinosaurio sin Alan). c = en la carrera, i = en el inicio, en %. */
(function(){
const MIN=40,MAX=160,$=id=>document.getElementById(id),M=()=>window.DR_MONTAS||{};
const DEF=window.DR_VIS_DEF||{},num=v=>{v=Math.round(+v);return v>0?Math.max(MIN,Math.min(MAX,v)):0};
let U={c:{},i:{}};try{const j=JSON.parse(localStorage.getItem("drVisual")||"{}")||{};U={c:j.c||{},i:j.i||{}}}catch(e){}
const claves=()=>["alan",...Object.keys(M()),...Object.values(M()).map(m=>"d"+m.sp)];
const val=(q,k)=>num(U[q][k])||num(((DEF.tamanos||{})[q==="c"?"carrera":"inicio"]||{})[k])||100;
const guarda=()=>{try{localStorage.setItem("drVisual",JSON.stringify(U))}catch(e){}};
/* el control único de antes (un tamaño para todos) pasa a cada corredor */
try{const v=num(localStorage.getItem("drDinoSizeUser"));if(v&&v!==100){for(const k of claves())if(!U.c[k])U.c[k]=v;guarda()}localStorage.removeItem("drDinoSizeUser")}catch(e){}
const clave=(d,i)=>{const m=/^M_(.+)/.exec(d&&d.chi||"");return m?m[1]:i?"d"+i:"alan"};
window.drTam=(d,i)=>val("c",clave(d,i))/100;
window.drTamIni=k=>val("i",k)/100;

/* ---------- exportar ---------- */
function datos(){const g={};for(const[k,id]of[["light","dr2Light"],["fog","dr2Fog"],["tone","dr2Tone"],["aniso","dr2Aniso"],["shadows","dr2Shadows"],["shake","dr2Shake"]]){const e=$(id);if(e)g[k]=e.type==="checkbox"?e.checked:+e.value}
 const car={},ini={};for(const k of claves()){car[k]=val("c",k);if(k==="alan"||M()[k])ini[k]=val("i",k)}
 return{tipo:"dinorun-ajustes-visuales",version:1,fecha:new Date().toISOString(),nota:"Solo aspecto visual, sin avance del juego. Tamaños en % del tamaño original.",
  tamanos:{carrera:car,inicio:ini},camara:localStorage.getItem("dr2cam")==="0"?"clasica":"alta",calidad:localStorage.getItem("drQual")||"alto",grafica:g,
  pantalla:{ancho:innerWidth,alto:innerHeight,dpr:devicePixelRatio}}}
window.drVisualDatos=datos;
function exportar(){let txt;try{txt=JSON.stringify(datos(),null,1)}catch(e){return aviso("No se pudo crear el archivo",e.message,"")}
 const d=new Date(),p=n=>String(n).padStart(2,"0"),fn="dinorun-ajustes-"+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+"-"+p(d.getHours())+p(d.getMinutes())+".txt";
 let r="";const A=window.DinoAndroid;
 if(A&&A.guardarArchivo){try{r=String(A.guardarArchivo(fn,txt,"text/plain"))}catch(e){r="No se pudo guardar: "+e.message}}
 else try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/plain"}));a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);r="Descargado: "+fn}catch(e){r="No se pudo guardar: "+e.message}
 const mal=/^No se pudo/.test(r);aviso(mal?"No se guardó el archivo":"¡Ajustes exportados!",r+(mal?". Toca Copiar y pega el texto en el chat del proyecto.":". Adjunta ese archivo en el chat del proyecto, o toca Copiar y pégalo ahí."),txt)}
window.drExportarAjustes=exportar;

/* ---------- pantallas ---------- */
const css=document.createElement("style");css.textContent=`
#drTmP,#drTmA{position:fixed;z-index:2147483200;font-family:DRBaloo,system-ui,sans-serif;color:#3a1c06}
#drTmP{inset:0;display:none;flex-direction:column;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 8px) 8px calc(env(safe-area-inset-bottom,0px) + 8px);pointer-events:none}#drTmP.on{display:flex}#drTmP .drTmC{width:100%}#drTmA{z-index:2147483210!important}
.drTmC{pointer-events:auto;max-width:460px;margin:0 auto;box-sizing:border-box;background:#f6e6bd;border:3px solid #7a4a1e;border-radius:18px;padding:10px;box-shadow:0 6px 18px #0008;display:flex;flex-direction:column;gap:8px}
.drTmC h3{margin:0;font:400 19px/1.1 DRLilita,sans-serif;color:#9a3f06}
.drTmC button{border:0;border-radius:12px;min-height:44px;padding:6px 10px;font:400 15px/1.1 DRLilita,sans-serif;color:#fff;background:#4f8f1c;box-shadow:0 3px 0 #2f5e0a;cursor:pointer}
.drTmC button.m{background:#8a5a2e;box-shadow:0 3px 0 #54331a}.drTmC button.n{background:#e6cf96;color:#5a2a06;box-shadow:0 3px 0 #b8965a}.drTmC button.n.on{background:#4f8f1c;color:#fff;box-shadow:0 3px 0 #2f5e0a}
.drTmR{display:flex;gap:7px;align-items:center}.drTmR>button{flex:1}.drTmR>button.f{flex:0 0 52px;font-size:22px}
.drTmL{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 6px;-webkit-overflow-scrolling:touch;touch-action:pan-x}
.drTmL button{flex:0 0 78px;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;font-size:12px}.drTmL img{height:44px;max-width:70px;object-fit:contain}
.drTmV{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;font-weight:700;line-height:1.1}.drTmV b{font:400 24px/1 DRLilita,sans-serif;color:#9a3f06}
.drTmC input[type=range]{flex:1;min-width:0;height:44px;accent-color:#4f8f1c;margin:0}
#drTmA{inset:0;display:none;align-items:center;justify-content:center;background:#0b1a10c0;padding:16px}#drTmA.on{display:flex}#drTmA .drTmC{width:100%}#drTmA p{margin:0;font-size:15px;line-height:1.35;overflow-wrap:anywhere}
#drTmA textarea{width:100%;box-sizing:border-box;height:110px;font:12px monospace;border:2px solid #c9a46a;border-radius:10px;background:#fffaf0;color:#3a1c06}
#drTmG button{width:100%}#drTmG .dr2Sub{display:block;margin-top:4px}`;document.head.appendChild(css);
const div=(id,h)=>{const d=document.createElement("div");d.id=id;d.innerHTML=h;for(const e of["pointerdown","pointerup","pointermove","touchstart","touchend","click"])d.addEventListener(e,x=>x.stopPropagation());document.body.appendChild(d);return d};
const A=div("drTmA",'<div class="drTmC" role="dialog" aria-modal="true"><h3></h3><p></p><textarea readonly aria-label="Ajustes en texto"></textarea><div class="drTmR"><button data-a="cp">📋 Copiar</button><button class="m" data-a="x">Cerrar</button></div></div>');
function aviso(t,p,txt){A.querySelector("h3").textContent=t;A.querySelector("p").textContent=p;const a=A.querySelector("textarea");a.value=txt;a.style.display=txt?"":"none";const c=A.querySelector('[data-a="cp"]');c.style.display=txt?"":"none";c.textContent="📋 Copiar";A.classList.add("on")}
A.querySelector('[data-a="x"]').onclick=()=>A.classList.remove("on");
A.querySelector('[data-a="cp"]').onclick=e=>{const b=e.currentTarget,a=A.querySelector("textarea"),ok=()=>b.textContent="✓ Copiado",viejo=()=>{a.select();let k=false;try{k=document.execCommand("copy")}catch(_){}if(k)ok();else b.textContent="Mantén pulsado el texto"};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(a.value).then(ok,viejo);else viejo()};

const P=div("drTmP",'<div class="drTmC"><div class="drTmR"><button class="n" data-q="c">En la carrera</button><button class="n" data-q="i">En el inicio</button></div><div class="drTmL"></div></div><div class="drTmC"><div class="drTmV"><span></span><b></b></div>'+
 '<div class="drTmR"><button class="m f" data-s="-5" aria-label="Achicar">−</button><input type="range" min="'+MIN+'" max="'+MAX+'" step="1" aria-label="Tamaño"><button class="m f" data-s="5" aria-label="Agrandar">+</button></div>'+
 '<div class="drTmR"><button class="n" data-a="o">Original</button><button class="n" data-a="t">Igual a todos</button><button class="n" data-a="cam"></button></div>'+
 '<div class="drTmR"><button data-a="g">💾 Guardar</button><button data-a="e">⬇ Exportar ajustes</button></div></div>');
const Q=s=>P.querySelector(s),R=Q("input"),L=Q(".drTmL");let q="c",k="alan",antes=null;
const nombre=x=>{if(x==="alan")return"Alan a pie";const m=M()[x];if(m)return"Alan y el "+m.n;const n=Object.values(M()).find(m=>"d"+m.sp===x);return(n?n.n:x)+" solo"};
const foto=x=>{if(x[0]==="d"&&x.length===2){const i=[4,3,2,1,5].indexOf(+x[1]);return(window.DR_TH7||[])[i]||""}return(window.DR_MONTA_IMG||{})[x]||""};
function pinta(){for(const b of P.querySelectorAll("[data-q]"))b.classList.toggle("on",b.dataset.q===q);for(const b of L.children){b.classList.toggle("on",b.dataset.k===k);b.style.display=q==="i"&&!(b.dataset.k==="alan"||M()[b.dataset.k])?"none":""}
 const v=val(q,k);R.value=v;Q(".drTmV span").textContent=nombre(k);Q(".drTmV b").textContent=v+" %";
 const c=Q('[data-a="cam"]');c.style.display=q==="c"?"":"none";c.textContent="Cámara: "+(localStorage.getItem("dr2cam")==="0"?"clásica":"alta")}
const pon=v=>{U[q][k]=Math.max(MIN,Math.min(MAX,Math.round(v)));guarda();pinta()};
function corredor(x){k=x;if(x[0]==="d"&&x.length===2)window.drSetSp(+x[1]);else window.drCorrerCon(x);pinta()}
function modo(x){q=x;const h=$("drHome");if(q==="i"){window.drMedir(false);h.style.display="flex";if(k!=="alan"&&!M()[k])k="alan"}else{h.style.display="none";window.drMedir(true)}corredor(k);const b=[...L.children].find(b=>b.dataset.k===k);if(b)L.scrollLeft=b.offsetLeft-L.offsetLeft-90}
function abre(){const G=window.drGet&&window.drGet();if(!G)return;if(G.state==="play"||G.state==="catch"||!document.body.classList.contains("drHomeOn"))return aviso("Vuelve al inicio","Los tamaños se ajustan desde la pantalla de inicio, sin una carrera en curso.","");
 const s=$("dr2Close");if(s)s.click();antes={sp:G.spI,h:localStorage.getItem("drHomeHero")||"alan"};k=G.spI?"d"+G.spI:window.drMonta()||"alan";
 if(!L.children.length)for(const x of claves()){const b=document.createElement("button"),f=foto(x);b.className="n";b.dataset.k=x;b.innerHTML=(f?'<img alt="" src="'+f+'">':"")+"<span></span>";b.lastChild.textContent=x==="alan"?"Alan":M()[x]?M()[x].n:nombre(x);b.onclick=()=>corredor(x);L.appendChild(b)}
 P.classList.add("on");modo("c")}
/* al salir vuelve el corredor que estaba elegido: aquí solo se miden tamaños */
function cierra(){if(!P.classList.contains("on"))return false;P.classList.remove("on");window.drMedir(false);$("drHome").style.display="flex";if(antes){window.drCorrerCon(antes.h);if(antes.sp)window.drSetSp(antes.sp);antes=null}return true}
window.drMedirAbre=abre;
/* botón Atrás del teléfono */
window.drTamAtras=()=>{if(A.classList.contains("on")){A.classList.remove("on");return true}return cierra()};
R.oninput=()=>pon(+R.value);
P.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.q)modo(b.dataset.q);else if(b.dataset.s)pon(val(q,k)+ +b.dataset.s);
 else if(b.dataset.a==="o")pon(100);else if(b.dataset.a==="t"){const v=val(q,k);for(const x of claves())U[q][x]=v;guarda();b.textContent="✓ Listo";setTimeout(()=>b.textContent="Igual a todos",1200)}
 else if(b.dataset.a==="cam"){const c=$("cb2");if(c)c.click();pinta()}else if(b.dataset.a==="g"){guarda();cierra();aviso("Tamaños guardados","Ya se ven así en tu teléfono. Cuando todo te guste, toca Exportar ajustes en Configuración.","")}else if(b.dataset.a==="e")exportar()});
/* Configuración: primer grupo, siempre a la vista */
const t=setInterval(()=>{const g=$("drTmG");if(!g)return;clearInterval(t);$("drTmB").onclick=abre;$("drTmE").onclick=exportar},300);
})();
